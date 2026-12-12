# Feudo

Plataforma de running con conquista de territorio. Al completar una ruta cerrada,
el usuario conquista el área que queda dentro; si otro corre después por esa zona,
se la arrebata. Ranking por área conquistada.

Proyecto final de 2º de DAM.

## Funcionalidades de la v1
- Registro e inicio de sesión con email y contraseña.
- Roles `USUARIO`, `MODERADOR` y `ADMIN`.
- Foro con posts, comentarios y me gusta.
- Borrado del contenido propio (posts y comentarios).
- Moderación: ocultar y volver a mostrar posts y comentarios, y banear o desbanear a su
  autor directamente desde el foro.
- Panel de usuarios: los moderadores banean a usuarios; los administradores banean a
  cualquiera y cambian roles.
- Actividades: subida de archivos GPX, recorrido en el mapa y cálculo de distancia,
  desnivel y duración.
- Cálculo del territorio (área encerrada) de las rutas cerradas con PostGIS.

## Tecnologías
- React + Vite
- React Router
- Supabase: PostgreSQL, Auth, RLS (Row Level Security), Storage y PostGIS
- Leaflet + OpenStreetMap

No hay backend propio: el cliente habla directamente con Supabase y toda la seguridad está
en la base de datos (políticas RLS y funciones SQL).

## Cómo ejecutarlo

### Requisitos
- Node.js 20 o superior.
- Una cuenta de [Supabase](https://supabase.com).

### 1. Base de datos
1. Crea un proyecto nuevo en Supabase.
2. En el **SQL Editor**, ejecuta el contenido completo de
   [`database/schema.sql`](database/schema.sql). Crea las tablas, las políticas RLS, las
   funciones, el bucket de Storage y la extensión PostGIS.
3. En **Authentication → Sign In / Providers → Email**, desactiva **Confirm email**.

### 2. Cliente
1. Copia `client/.env.example` a `client/.env.local` y rellena la URL del proyecto y la
   clave pública (publishable). Las dos están en **Project Settings → API Keys** de Supabase.
   No uses nunca la clave secreta (`service_role`).
   ```
   VITE_SUPABASE_URL=https://<tu-proyecto>.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=<clave pública>
   ```
2. Instala las dependencias y arranca el servidor de desarrollo:
   ```bash
   cd client
   npm install
   npm run dev
   ```
3. Abre la dirección que muestra Vite (por defecto, http://localhost:5173).

### 3. Primer administrador
Regístrate desde la web y asígnate el rol `ADMIN` en el SQL Editor, como se explica en
[`database/AGENTS.md`](database/AGENTS.md#primer-administrador).

## Documentación
Las decisiones técnicas y su justificación están en [`docs/README.md`](docs/README.md).

## Entregas
- **v1 (diciembre 2026):** web con registro e inicio de sesión, roles, foro con
  moderación, panel de usuarios y actividades con subida de GPX, mapa y cálculo del
  territorio de las rutas cerradas.
- **v2 (enero – junio 2027):** app móvil con GPS, robo de territorio entre usuarios y
  ranking por área conquistada.

## Equipo
- Santiago Vivero
- Samuel Izquierdo
- Pau Montes

## Licencia
Este proyecto se distribuye bajo la licencia MIT. Ver [LICENSE](LICENSE).
