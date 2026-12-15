---
name: Run Tests
description: Ejecutar las pruebas y verificaciones del proyecto AppHabitos (unitarias del planificador y de estadísticas, typecheck, lint y build). Usar cuando pidan correr tests, verificar cambios, validar que no se rompio nada, o antes de entregar un cambio.
---

# Ejecutar pruebas — AppHabitos

Verifica el cambio con comandos reales y reporta resultados por comando. No declare exito sin haber corrido el comando.

## 1. Que existe hoy

- **Runner:** Vitest (`npm test` → `vitest run`), config en `vitest.config.ts`.
- **Suites:** `tests/planner.test.ts` (huecos libres y propuestas del planificador, incluidas regresiones de solapamiento y de fecha por dia de semana) y `tests/stats.test.ts` (rachas, porcentajes, frecuencias).
- **Lint:** ESLint flat (`eslint.config.mjs`, `eslint .`). Ya no uses `next lint` (no existe en Next 16).
- TypeScript fijado en 5.9.x a proposito: `eslint-config-next@16.5.1` exige `<6.1` como peer.

## 2. Ejecutar (en este orden)

```powershell
npm test            # unitarias (Vitest)
npm run typecheck   # tsc --noEmit
npm run lint        # eslint .
npm run build       # build de produccion (webpack; sin la bandera falla por type: commonjs)
```

Notas especificas de este repo:

- Shell es PowerShell en Windows: no encadenes con `&&` ni `||`; usa comandos separados. Si el puerto 3000 esta ocupado por un `next dev` previo, el build no se ve afectado (no lo mates sin avisar).
- Si se modifico `supabase/schema.sql` o una migracion, valida la sintaxis SQL con el parser real de PostgreSQL cuando este disponible:
  `python -c "import pglast; sql=open('supabase/schema.sql',encoding='utf-8').read(); print(len(pglast.parse_sql(sql)), 'sentencias OK')"`.
- La advertencia de Vite sobre `configLoader: 'native'` en `vitest.config.ts` es benigna (proyecto CommonJS).

## 3. Reportar

Entrega un resumen por comando, en este formato:

- **Tests unitarios**: N/N pasaron, X fallaron.
- **Typecheck**: OK / errores (primeras lineas relevantes, con archivo y numero de linea).
- **Lint**: OK / errores.
- **Build**: OK (incluye rutas generadas) / error exacto.

Si algo falla, incluye el primer mensaje de error literal y el archivo:linea. Nunca resumas un fallo como "problemas menores" ni declares OK un comando que no corriste.
