# Consejos Nube Flotante

## Tabla de consejos originales (14 consejos)

| id | texto | categoria | disparador | fuente | libro | capitulo_dia | es_cita_textual | activo |
|----|-------|-----------|------------|--------|-------|--------------|-----------------|--------|
| 01 | "Empieza con algo pequeño y aumenta poco a poco" | mañana | inicio_día | original | | | false | true |
| 02 | "La consistencia supera a la intensidad" | mañana | inicio_día | original | | | false | true |
| 03 | "Los pequeños pasos todos los días superan a los grandes a la semana" | mañana | inicio_día | original | | | false | true |
| 04 | "La disciplina es hacer lo necesario incluso cuando no quieres" | tarde | baja_motivación | original | | | false | true |
| 05 | "Cada día que completas un hábito, estás construyendo tu carácter" | tarde | racha en_progress | original | | | false | true |
| 06 | "No te castigues si fallas; vuelve a intentarlo mañana" | tarde | racha rota | original | | | false | true |
| 07 | "Un día fallado no es un fracaso, es parte del proceso" | noche | revisión_semanal | original | | | false | true |
| 08 | "Acomódate al cambio, no luches contra él" | noche | hueco_libre | original | | | false | true |
| 09 | "Celebra los pequeños logros; son el combustible de la motivación" | cualquier | avance | original | | | false | true |
| 10 | "Tu futuro yo te agradecerá la versión de ti mismo que estás construyendo hoy" | cualquier | avance | original | | | false | true |
| 11 | "La autodisciplina no es privación, es libertad" | cualquier | aleatorio | libro | La autodisciplina en diez días | Día 1 | false | true |
| 12 | "Los hábitos son la arquitectura de tu vida" | cualquier | aleatorio | libro | La autodisciplina en diez días | Día 2 | false | true |
| 13 | "No necesitas ser perfecto, solo constante" | cualquier | aleatorio | libro | La autodisciplina en diez días | Día 3 | false | true |
| 14 | "Empieza hoy. No mañana, no el próximo lunes. Empieza ahora mismo" | cualquier | nuevo_hábito | original | | | false | true |

## Reglas de funcionamiento

### Frecuencia
- **Máximo 3 consejos por día** (configurable en preferencias de usuario)
- **Nunca durante bloques de estudio/trabajo** (respeto a horarios ocupados)
- **Nunca fuera de horas activas** (entre hora_despertar y hora_dormir)
- **Sin repetir el mismo consejo en menos de 14 días** por usuario

### Disparadores (cuándo mostrar cada uno)
1. **inicio_día**: Al abrir la app por primera vez el día
2. **baja_motivación**: Cuando hay un hábito pendiente cerca de su hora programada
3. **racha_rota**: Cuando el usuario tiene dos días fallados seguidos
4. **hueco_libre**: Cuando el planificador detecta un hueco libre disponible
5. **nuevo_hábito**: Cuando el usuario crea un nuevo hábito
6. **avance**: Cuando el usuario completa un hábito del día
7. **revisión_semanal**: Al llegar al domingo revisar el progreso semanal
8. **aleatorio**: Selección aleatoria cuando no hay otros disparadores activos

### Acciones de la burbuja (al tocar)
- **"Útil"**: Guardar como útil, no volver a mostrar este consejo
- **"Otro consejo"**: Mostrar un consejo diferente aleatorio (respeta reglas de frecuencia)
- **"Ahora no"**: Cerrar sin acciones adicionales (el consejo permanece en el pool)
- **"No mostrar más este"**: Marcar este consejo como inactivo para el usuario

### Tono y estilo
- **Cercano, sin culpa ni regaños**
- Texto corto y directo (máximo 20 palabras)
- Sin referencias negativas a "pereza" o "fallas"
- Enfocado en acción y progreso

### Integración con libro "La autodisciplina en diez días"
- Consejos 11, 12, 13 se atribuyen al libro con campo `libro: "La autodisciplina en diez días"` y `capitulo_día: Día 1/2/3`
- Campo `es_cita_textual: false` para todos los consejos (ni se copian ni parafrasean textos cercanos)
- En la nube se muestra "Basado en La autodisciplina en diez días, Día X" solo en consejos 11, 12, 13
- Los consejos originales (1-10) no tienen atribución al libro
- Fuente: "original" para consejos 1-10, "libro" para consejos 11-13

### Campo fuente detalle
- `original`: Consejos creados propiamente por el usuario, basados en principios generales de autodisciplina
- `libro`: Consejos inspirados/enfoque del libro, pero reescritos en propias palabras con fuente explicitada
- `es_cita_textual: false` garantiza que nunca se copian frases literal

### Configuración por usuario (en tabla consejos_usuario)
- `user_id`: quién vio el consejo
- `consejo_id`: cuál fue mostrado
- `ultima_vez_mostrado`: fecha/hora del últimoshow
- `util`: boolean si el usuario encontró útil el consejo
- `ocultar`: boolean para ocultar un consejo específico para ese usuario
