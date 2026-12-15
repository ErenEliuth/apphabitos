# Decisiones de Seguridad Inicial

## Contexto
Aplicación PWA de seguimiento de hábitos construida con Next.js + Supabase.
Uso personal al inicio, con cuentas de usuario desde el primer día.

## Decisiones adoptadas

### 1. RLS (Row Level Security)
- **Decisión**: Activar RLS en todas las tablas del esquema `public` desde el día 1.
- **Justificación**: Sin RLS, la clave anon expuesta en el cliente daría acceso a todo el datos de todos los usuarios.
- **Implementación**: Cada tabla tiene políticas `using user_id = auth.uid()` y `with check user_id`.
- **Responsable**: Desarrollador
- **Fecha**: 2026-12-09
- **Referencia**: Ver documento de seguridad sección 4

### 2. Gestión de secretos
- **Decisión**: Nunca almacenar claves secretas en el código, commits ni repositorio.
- **Detalles**:
  - `.env.local` para desarrollo (ignorado por Git)
  - `.env.example` con nombres de variables solo, sin valores
  - En Vercel: solo `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - En GitHub Actions: `SUPABASE_SERVICE_ROLE_KEY` como repository secret
- **Protocolo ante fuga**: Rotar clave inmediatamente, actualizar secretos, revisar historial de Git

### 3. Autenticación
- **Decisión**: Proveedores Google, Apple y correo desde el inicio.
- **Preferencias**:
  - OAuth preferido sobre correo
  - Correo requiere mínimo 12 caracteres y verificación de email
  - Verificación de correo activada antes de dar acceso completo
- **Configuración Supabase**: URL Configuration permite solo redirecciones necesarias (Vercel + localhost)

### 4. CSP (Content Security Policy)
- **Decisión**: Implementar CSP estricta en next.config.js desde el inicio.
- **Estrategia**: Comenzar con `'unsafe-inline'` para scripts, migrar a nonces con el tiempo.
- **Headers incluidos**: X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, HSTS, Content-Security-Policy.

### 5. Estructura de datos
- **Decisión**: Todas las tablas tienen columna `user_id` con default `authuid()`.
- **Justificación**: El cliente nunca puede hacerse pasar por otro usuario; la base de datos asigna automáticamente.

### 6. Prueba de RLS (obligatoria)
- **Decisión**: Antes de cualquier lanzamiento, crear dos usuarios de prueba A y B.
- **Probar**: Con A crear un hábito; con B intentar leer/editar/borrar ese hábito y insertar registros apuntando al hábito de A. Todas deben fallar o devolver vacío.

### 7. PWA Security
- **Decisión**: Service worker que solo cachea recursos estáticos, nunca datos personales.
- **Cierre de sesión**: Limpiar cachés y almacenamiento local.
- **Notificaciones**: Pedir permiso solo cuando tenga sentido, permitir desactivar.

### 8. Cadena de suministro
- **Decisión**: Repositorio privado al inicio.
- **Activar**: Dependabot alerts, secret scanning, push protection.
- **2FA obligatorio**: GitHub, Vercel, Supabase.
- **CI en cada PR**: npm ci, lint, typecheck, pruebas, npm audit --audit-level=high.

### 9. Privacidad y minimización
- **Decisión**: Pedir solo lo necesario. No pedir fecha de nacimiento, teléfono ni ubicación si no se usan.
- **Derechos del usuario**: Exportar y eliminar cuenta (eliminación en cascada en esquema).
- **Visibilidad**: Política de privacidad y términos visibles antes del registro.

### 10. Lista de comprobación antes lanzar
- [ ] RLS activado en todas las tablas y probado con dos usuarios
- [ ] service_role solo en secretos de GitHub Actions
- [ ] Redirecciones de Auth limitadas a dominios propios
- [ ] Verificación de correo activada
- [ ] Cabeceras de seguridad y CSP configuradas
- [ ] Sin .env ni claves en repositorio ni historial
- [ ] Dependabot, secret scanning y push protection activos
- [ ] main protegida y CI en verde
- [ ] npm audit sin vulnerabilidades altas o críticas
- [ ] Service worker sin caché de datos personales
- [ ] Limpieza de caché al cerrar sesión
- [ ] Lighthouse PWA y accesibilidad revisados
- [ ] 2FA en GitHub, Vercel y Supabase
- [ ] Copias de seguridad probadas
- [ ] Política de privacidad y términos publicados
- [ ] Exportar y eliminar cuenta funcionando

## Próximas decisiones por tomar
- Confirmar proveedores de auth a activar primero (Google/Apple/correo)
- Definir frecuencia máxima de consejos flotantes (propuesto: máximo 3 al día)
- Definir margen configurable entre bloques (propuesto: por defecto 10 min)
- Definir horarios de despertar/dormir por defecto para modo desarrollo
