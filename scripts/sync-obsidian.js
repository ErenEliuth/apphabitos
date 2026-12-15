/**
 * Script de sincronizacion: Obsidian (/brain) -> Supabase (tabla consejos).
 *
 * Fuentes (en este orden):
 *  1. brain/consejos-nube-flotante.md  -> tabla Markdown de consejos
 *  2. brain/consejos/*.md              -> una nota por consejo con frontmatter
 *
 * Ejecutado por GitHub Actions (push a main/master) con service_role.
 * La app nunca lee Obsidian en runtime: lee Supabase.
 */

const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const { createClient } = require('@supabase/supabase-js');

const BRAIN_DIR = path.resolve(__dirname, '../brain');
const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '')
  .trim()
  .replace(/\/(rest|auth)\/v1\/?$/, '')
  .replace(/\/+$/, '');
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

function normalizarDisparador(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
}

function quitarComillas(texto) {
  const t = String(texto ?? '').trim();
  return t.startsWith('"') && t.endsWith('"') && t.length >= 2 ? t.slice(1, -1) : t;
}

/** Extrae los consejos de la tabla Markdown de consejos-nube-flotante.md */
function parseTablaConsejos(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const filas = [];
  for (const linea of fs.readFileSync(filePath, 'utf-8').split(/\r?\n/)) {
    if (!linea.trim().startsWith('|')) continue;
    const celdas = linea.split('|').map((c) => c.trim());
    // ['', id, texto, categoria, disparador, fuente, libro, capitulo, es_cita, activo, '']
    if (celdas.length < 10) continue;
    const id = celdas[1];
    if (!id || id === 'id' || id.startsWith('---')) continue;
    filas.push({
      id,
      texto: quitarComillas(celdas[2]),
      categoria: celdas[3] || 'general',
      disparador: normalizarDisparador(celdas[4] || 'aleatorio'),
      fuente: celdas[5] === 'libro' ? 'libro' : 'original',
      libro: celdas[6] || null,
      capitulo_dia: celdas[7] || null,
      es_cita_textual: celdas[8] === 'true',
      activo: celdas[9] !== 'false',
    });
  }
  return filas;
}

/** Extrae consejos de notas individuales con frontmatter en brain/consejos/ */
function parseNotasFrontmatter(dir) {
  if (!fs.existsSync(dir)) return [];
  const filas = [];
  for (const nombre of fs.readdirSync(dir)) {
    if (!nombre.endsWith('.md')) continue;
    const { data } = matter(fs.readFileSync(path.join(dir, nombre), 'utf-8'));
    if (!data.id || !data.texto) continue;
    filas.push({
      id: String(data.id),
      texto: String(data.texto),
      categoria: String(data.categoria ?? 'general'),
      disparador: normalizarDisparador(data.disparador ?? 'aleatorio'),
      fuente: data.fuente === 'libro' ? 'libro' : 'original',
      libro: data.libro ?? null,
      capitulo_dia: data.capitulo_dia ?? null,
      es_cita_textual: Boolean(data.es_cita_textual),
      activo: data.activo !== false,
    });
  }
  return filas;
}

/** Validacion de texto plano: bloquea fallas tipicas de inyeccion/HTML. */
function validarTextoSeguro(text) {
  const patrones = [
    /<script[^>]*>.*<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /eval\(/i,
    /expression\(/i,
  ];
  for (const patron of patrones) {
    if (patron.test(text)) return false;
  }
  return text.length >= 1 && text.length <= 500;
}

async function main() {
  console.log('Sincronizando consejos desde /brain hacia Supabase...');

  const desdeTabla = parseTablaConsejos(path.join(BRAIN_DIR, 'consejos-nube-flotante.md'));
  const desdeNotas = parseNotasFrontmatter(path.join(BRAIN_DIR, 'consejos'));
  const porId = new Map();
  for (const c of [...desdeTabla, ...desdeNotas]) porId.set(c.id, c);
  const consejos = [...porId.values()];

  console.log(`Consejos encontrados: ${consejos.length} (tabla: ${desdeTabla.length}, notas: ${desdeNotas.length})`);

  let exitosos = 0;
  let conErrores = 0;

  for (const consejo of consejos) {
    if (!validarTextoSeguro(consejo.texto)) {
      console.warn(`Descartado ${consejo.id}: texto vacio, muy largo o con contenido bloqueado`);
      conErrores += 1;
      continue;
    }

    const { error } = await supabase.from('consejos').upsert(consejo, { onConflict: 'id' });
    if (error) {
      console.error(`Error en ${consejo.id}:`, error.message);
      conErrores += 1;
    } else {
      exitosos += 1;
    }
  }

  console.log(`Resumen: ${exitosos} sincronizados, ${conErrores} con error, ${consejos.length} en total`);
  process.exit(conErrores > 0 ? 1 : 0);
}

main();
