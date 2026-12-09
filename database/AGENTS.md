# Base de datos (database/) · Contexto para agentes de IA

Lee primero el `AGENTS.md` de la raíz.

## Reglas
- `database/schema.sql` es la **fuente de verdad**. Todo cambio en Supabase debe
  reflejarse ahí, en el orden correcto, para poder recrear la base desde cero.
- Los cambios se ejecutan a mano en el **SQL Editor de Supabase**.
- Toda tabla nueva lleva `enable row level security` desde su creación.
- RLS sigue la **denegación por defecto**: no crees políticas que no hagan falta.
- **No crees políticas de UPDATE** en `perfiles`, `posts` ni `comentarios`: RLS no limita
  columnas y permitiría cambiar el rol, el baneo, el contenido o el autor. Las acciones
  privilegiadas se hacen con funciones `security definer`.
- Toda función `security definer` lleva `set search_path = ''` y nombres completos
  (`public.tabla`).
- Las comprobaciones de rol usan `coalesce(public.rol_actual(), 'USUARIO')`, porque sin
  sesión `rol_actual()` devuelve `null` y `null not in (...)` no es verdadero.
- Las decisiones nuevas se documentan en `docs/base-de-datos.md` (formato en `docs/README.md`).

## Esquema actual
- Enum `rol`: `USUARIO`, `MODERADOR`, `ADMIN`.
- `perfiles`: amplía `auth.users`. Lo crea el trigger `al_registrarse` → `crear_perfil()`,
  que copia `nombre` de `raw_user_meta_data`. El rol siempre empieza en `USUARIO`.
  Sin `nombre` válido, el alta en Auth se cancela.
- `posts`, `comentarios`: con `oculto` para la moderación (oculta el contenido ajeno, nunca
  lo borra). Solo el autor puede borrar lo suyo; un post se borra con sus comentarios y me gusta.
- `me_gusta`: `unique (post_id, usuario_id)`.
- `rutas`: datos calculados de un GPX (`distancia_m`, `desnivel_m`, `duracion_s`,
  `fecha_inicio`) y `puntos` en `jsonb` como `[[lat, lon, ele], ...]`. `archivo` (único) es
  la ruta en Storage: `"<usuario_id>/<nombre>.gpx"`.
- `rutas.vista_previa` (`jsonb`, admite `null`): unos 100 puntos de la ruta con el mismo
  formato que `puntos`, para las miniaturas de la lista. La calcula el cliente al subir la
  ruta (`simplificarPuntos` en `gpx.js`); la lista la lee en vez de `puntos`.
- `rutas.territorio` (`MultiPolygon`, SRID 4326) y `rutas.area_m2`: las calcula el trigger
  `al_guardar_ruta` → `calcular_territorio()` al insertar. Cualquier valor enviado por el
  cliente se sobrescribe. Solo hay territorio si la ruta está **cerrada**: el final está a
  50 m o menos del inicio (y tiene al menos 4 puntos); si no, ambas columnas quedan a
  `null`. Las autointersecciones se reparan con `ST_MakeValid` y el área se mide con
  `geography` (m² reales). Requiere la extensión PostGIS, instalada en el esquema
  `extensions`.
- Ids: `uuid` en `perfiles` (el de Auth); `bigint generated always as identity` en el resto.
- `usuario_id` tiene `default auth.uid()`.

## Políticas RLS
| Tabla | SELECT | INSERT | DELETE |
|---|---|---|---|
| `perfiles` | autenticados | — (trigger) | — |
| `posts` | no ocultos y los propios; MODERADOR/ADMIN ven todos | propio y no baneado | solo el autor |
| `comentarios` | no ocultos y los propios; MODERADOR/ADMIN ven todos | propio y no baneado | solo el autor |
| `me_gusta` | autenticados | propio y no baneado | propio y no baneado |
| `rutas` | solo las propias | propia y con `archivo` en tu carpeta | solo las propias |

En `rutas` el baneo no se comprueba: son datos personales, no contenido de la comunidad.

## Storage
- Bucket **privado** `gpx` (máximo 5 MB por archivo), con una carpeta por usuario
  (`<usuario_id>/`).
- Políticas en `storage.objects`: cada usuario solo sube, lee y borra archivos de su propia
  carpeta (`(storage.foldername(name))[1] = auth.uid()::text`).

## Funciones
- Auxiliares: `rol_actual()`, `esta_baneado()` (sin sesión devuelve `true`).
- Moderación (MODERADOR, ADMIN): `cambiar_visibilidad_post`, `cambiar_visibilidad_comentario`.
- `cambiar_baneo`: MODERADOR (solo sobre usuarios con rol `USUARIO`) y ADMIN (sobre
  cualquiera menos sí mismo).
- `cambiar_rol`: solo ADMIN, nunca sobre sí mismo.

## Primer administrador
Tras registrarse desde la web, se ejecuta en el SQL Editor (que no está sujeto a RLS):
```sql
update public.perfiles set rol = 'ADMIN' where nombre = 'NOMBRE_DEL_USUARIO';
```
No se pueden crear usuarios desde Authentication → Add user: el trigger falla por
falta de `nombre`, y es el comportamiento esperado.