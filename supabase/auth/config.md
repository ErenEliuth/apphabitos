# Configuración de Autenticación Supabase

## Providers Activados

### 1. Google OAuth
- Ir a: Supabase > Authentication > Providers
- Habilitar: Google
- Configurar:
  - Client ID: Desde Google Cloud Console
  - Client Secret: Desde Google Cloud Console
  - Authorized redirect URLs: 
    - `https://TU-DOMINIO.vercel.app/auth/callback`
    - `http://localhost:3000/auth/callback`

### 2. Apple OAuth
- Requiere cuenta Apple Developer ($99/año)
- Ir a: Supabase > Authentication > Providers
- Habilitar: Apple
- Configurar:
  - Team ID: ID de tu equipo Apple
  - Key ID: ID de la clave Auth
  - Private Key: Clave privada desde Apple Developer
  - Authorized redirect URLs:
    - `https://TU-DOMINIO.vercel.app/auth/callback`
    - `http://localhost:3000/auth/callback`

### 3. Correo Electrónico
- Ir a: Supabase > Authentication > Settings
- Activar: "Email signups" y "Email login"
- Configurar:
  - Site URL: URL de tu despliegue
  - Confirmation redirect URL: `https://TU-DOMINIO.vercel.app/onboarding`
  - Login redirect URL: `https://TU-DOMINIO.vercel.app/onboarding`
  
- **Importante**: Activar "Confirm email" en settings para requerir verificación antes de acceso completo.

## Configuración Adicional

### URL Configuration
En Supabase > Authentication > URL Configuration:
- **Site URL**: `https://TU-DOMINIO.vercel.app` (o dominio personalizado)
- **Additional redirect URLs**: 
  - `http://localhost:3000` (desarrollo)
  - `https://TU-DOMINIO.vercel.app/auth/callback`
  - `http://localhost:3000/auth/callback`

### Profundidad de Dominio
- Si usas subdominios (app.tudominio.com), agregar en "Additional origin URLs"

### Verificación de Email
```sql
-- Verificar usuarios sin confirmar
SELECT id, email, email_confirmed_at 
FROM auth.users 
WHERE email_confirmed_at IS NULL;
```

### TOTP (Two-Factor Optional)
- En Supabase > Authentication > TOTP
- Activar si se quiere agregar capa extra de seguridad
- El usuario puede opt-in en su perfil

## Flujos Esperados

### Onboarding Flow
1. Usuario entra con Google/Apple/Email
2. Si es nuevo → Pantalla de bienvenida + selección de hábitos
3. Si es existente → Ir directo a dashboard
4. En ambos casos: Definir horarios (despertar/dormir)

### Sesión Management
- Tokens gestionados por Supabase client
- `supabase.auth.getSession()` en componentes
- `supabase.auth.signOut()` cierra sesión y limpia localStorage
- Renuevo de tokens automático con `autoRefreshToken: true`

### Seguridad Adicional
- `RLS` activado en todas tablas (ver schema.sql)
- `user_id` tiene default `auth.uid()` en tablas
- Nunca exponer `service_role_key` en cliente
- Verificar `email_confirmed_at` antes de dar acceso full

## Testing Authentication

Crear dos test users:
1. User A: Google + perfil completado
2. User B: Apple + perfil básico

Probar:
- [ ] User A puede leer sus propios datos
- [ ] User B puede leer sus propios datos  
- [ ] User A NO puede leer datos de User B
- [ ] RLS policies funcionando correctamente
