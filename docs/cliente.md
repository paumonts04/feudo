# Cliente web (React + Vite)

### React + Vite en `client/`
**Qué:** la web se hace con React y se crea y ejecuta con Vite, en la carpeta `client/`.
Se partió de la plantilla oficial, sin los recursos de ejemplo.

**Por qué:** React es el estándar de componentes que conoce el equipo; Vite arranca al
instante y recarga en caliente. La carpeta propia deja sitio para la app móvil de la v2.

**Descartado:** Create React App (abandonado); Next.js (orientado a servidor, innecesario
sin backend); Angular/Vue (menos experiencia del equipo).

### ESLint
**Qué:** linter con la configuración por defecto de Vite.

**Por qué:** avisa de errores y malas prácticas (como un mal uso de los hooks) antes de ejecutar.

**Descartado:** OxLint (más reciente y con menos reglas; la velocidad no importa a este tamaño).

### Conexión con `supabase-js`
**Qué:** librería oficial `@supabase/supabase-js`. El cliente se crea una sola vez en
`src/lib/supabaseClient.js` y se importa desde toda la app.

**Por qué:** gestiona consultas, sesión, token y llamadas `rpc`. Una única instancia
evita sesiones duplicadas.

### Variables de entorno
**Qué:** `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` van en `client/.env.local`,
que no se sube. `client/.env.example` tiene los nombres sin valores.

**Por qué:** Vite solo expone al cliente las variables con prefijo `VITE_`. Solo se usa la
clave pública: los datos los protege RLS. La clave `service_role` nunca se usa en el cliente.

### Navegación con React Router
**Qué:** `react-router-dom` gestiona las pantallas (login, registro, foro, administración).

**Por qué:** cada pantalla tiene su URL: se puede recargar, compartir y usar el botón atrás.

**Descartado:** cambiar pantallas con `useState` (sin URLs); TanStack Router (menos extendido).

### Sesión compartida con un contexto de React
**Qué:** `src/context/` (`AuthContext.js`, `AuthProvider.jsx` y `useAuth.js`) escucha `supabase.auth.onAuthStateChange` y comparte
la sesión con toda la app mediante el hook `useAuth()`. También carga el perfil del usuario
(nombre, rol y baneo) de la tabla `perfiles`.

**Por qué:** cualquier componente sabe si hay usuario sin llamar a Supabase, y la interfaz
reacciona sola al iniciar o cerrar sesión. El estado `cargando` evita mandar al login a
alguien con sesión mientras Supabase la recupera. Se separa en tres archivos porque la
recarga en caliente de Vite exige que los `.jsx` exporten solo componentes.

**Descartado:** consultar la sesión en cada componente (código repetido); Redux o Zustand
(dependencia innecesaria para un único estado global).

### Rutas protegidas
**Qué:** `RutaProtegida` redirige a `/login` si no hay sesión y `RutaInvitado` redirige a `/`
si ya la hay (login y registro). Las rutas usan layouts con `<Outlet />`.

**Por qué:** mejora la experiencia de usuario. No es una medida de seguridad: aunque se
salte la redirección, sin sesión las políticas RLS no devuelven datos.

**Descartado:** comprobar la sesión dentro de cada página (código repetido).

### Registro
**Qué:** formulario que llama a `supabase.auth.signUp` enviando el `nombre` en los metadatos;
el perfil lo crea el trigger `crear_perfil()`.

**Por qué:** el alta y el perfil se crean en una sola operación en la base de datos. La
validación del formulario solo da feedback rápido; la regla real (nombre único de 3 a 30
caracteres) está en la base de datos.

**Descartado:** insertar el perfil desde React tras el registro (dos operaciones que pueden
quedar a medias).

### Confirmación por email desactivada
**Qué:** en Supabase Auth está desactivada la opción "Confirm email": el usuario inicia
sesión nada más registrarse.

**Por qué:** el servidor de correo incluido en Supabase solo permite enviar unos pocos
emails por hora, insuficiente para desarrollar y probar. El formulario ya contempla el caso
de confirmación activada, por lo que se puede activar más adelante sin cambiar código.

**Descartado:** configurar un proveedor de correo propio (SMTP), innecesario en la v1.

### Inicio y cierre de sesión
**Qué:** el login usa `supabase.auth.signInWithPassword` y el cierre de sesión
`supabase.auth.signOut`. Ninguno navega manualmente: el contexto detecta el cambio de
sesión y las rutas redirigen solas.

**Por qué:** un único sitio decide a dónde ir según haya sesión o no, y se evitan
redirecciones duplicadas o contradictorias.

### Rol leído de la tabla perfiles
**Qué:** el rol y el estado de baneo se leen de `public.perfiles`, no de los metadatos del
usuario.

**Por qué:** los metadatos (`user_metadata`) los puede modificar el propio usuario con
`updateUser`, así que no son fiables. Además, el rol en el cliente solo decide qué se
muestra: los permisos reales los comprueba la base de datos con RLS y funciones SQL.

**Descartado:** leer el rol de `user_metadata` o del JWT.

### Layout común y rutas por rol
**Qué:** las pantallas con sesión comparten un `Layout` con la barra de navegación (enlaces,
usuario, cierre de sesión y aviso de baneo). La ruta `/admin` usa `RutaAdmin`, que solo deja
pasar al rol `ADMIN`.

**Por qué:** la navegación y el cierre de sesión se definen una sola vez. Ocultar el panel de
admin es solo experiencia de usuario: las funciones SQL de administración comprueban el rol
por su cuenta.

### Consultas del foro en forumManager.js
**Qué:** las consultas del foro están en `src/services/forumManager.js` (clase ForumManager
del diagrama). Los posts se obtienen junto con el nombre del autor en una sola consulta,
usando la relación `posts` → `perfiles`.

**Por qué:** separa el acceso a datos de los componentes y evita una consulta por cada post.
El autor no se envía al publicar: lo asigna la base de datos con `auth.uid()`, y RLS impide
publicar a usuarios baneados.

**Descartado:** consultar el autor de cada post por separado (una petición por post).

### Me gusta y comentarios
**Qué:** la consulta de posts incluye los `usuario_id` de sus me gusta y el número de
comentarios; los comentarios se cargan al abrirlos.

**Por qué:** contador y estado del me gusta salen de una sola consulta, y no se descargan los
comentarios de todos los posts. Quitar un me gusta solo borra el propio porque lo restringe
RLS, y la base de datos impide duplicados con `unique (post_id, usuario_id)`.

**Descartado:** cargar todos los comentarios con los posts (datos innecesarios).

### Moderación desde la interfaz
**Qué:** moderadores y administradores ocultan o muestran posts y comentarios con un botón
que llama a las funciones SQL `cambiar_visibilidad_post` y `cambiar_visibilidad_comentario`
mediante `supabase.rpc()`.

**Por qué:** no existe política de UPDATE en esas tablas (RLS no limita columnas), así que la
función es la única vía para cambiar `oculto`. Mostrar el botón solo a moderadores es
experiencia de usuario: la función comprueba el rol por su cuenta.

**Descartado:** update directo desde el cliente.

### Panel de administración
**Qué:** moderadores y administradores acceden al panel de usuarios (`/admin`, protegida con
`RutaAdmin`). El moderador solo puede banear y desbanear a usuarios con rol `USUARIO`; el
administrador puede banear a cualquiera menos a sí mismo y es el único que cambia roles. Se
usan las funciones SQL `cambiar_baneo` y `cambiar_rol` (`src/services/userManager.js`,
clase UserManager del diagrama).

**Por qué:** `perfiles` no tiene política de UPDATE, así que las funciones son la única vía
para cambiar rol y baneo, y son ellas las que aplican todas estas reglas: quién llama, sobre
qué rol y que nadie se modifique a sí mismo. Que la interfaz oculte o desactive controles
solo lo hace evidente.

### Mapa y lectura de GPX
**Qué:** el mapa usa Leaflet (`react-leaflet`) con teselas de OpenStreetMap. El GPX se lee en
el navegador con `DOMParser` (`src/services/gpx.js`), que extrae los puntos y calcula la
distancia (fórmula de Haversine), el desnivel positivo y la duración. El territorio de una
ruta guardada se muestra como polígono relleno, y su área viene de la base de datos.

**Por qué:** Leaflet y OpenStreetMap son gratuitos y no necesitan clave de API. Un GPX es un
XML, así que el navegador puede leerlo sin dependencias adicionales.

**Descartado:** Google Maps y Mapbox (requieren clave de API y cuenta de facturación);
librerías de parseo de GPX (innecesarias para extraer puntos de un XML).

### Guardar rutas
**Qué:** al guardar, el GPX se sube a Storage con un nombre aleatorio en la carpeta del
usuario y después se inserta la fila en `rutas` con los datos calculados y los puntos
(`src/services/rutaManager.js`). La lista de rutas no incluye los puntos, que se cargan al
abrir una ruta.

**Por qué:** Storage y la tabla no comparten transacción, así que si la fila falla se borra
el archivo subido para no dejar archivos huérfanos. No descargar los puntos en la lista evita
transferir miles de coordenadas innecesarias.

**Descartado:** guardar la ruta sin el archivo original (se perdería el GPX para recalcularlo
en la v2).

### Estilos con CSS propio
**Qué:** los estilos están en `src/index.css`, con variables CSS para colores, espacios y
bordes, y clases reutilizables para botones, formularios, tarjetas, avisos y tablas.

**Por qué:** la aplicación es pequeña y CSS propio no añade dependencias; las variables
permiten cambiar la identidad visual desde un único sitio.

**Descartado:** Tailwind CSS y Bootstrap (dependencias y configuración innecesarias para el
tamaño de la v1).

### Menú de acciones en posts y comentarios
**Qué:** cada post y comentario tiene un menú "⋯" con las acciones permitidas al usuario
actual: borrar lo propio, ocultar o mostrar (moderador y admin) y banear al autor
directamente desde el foro.

**Por qué:** agiliza la moderación sin ir al panel de usuarios. El menú solo decide qué se
muestra: borrar lo limita RLS y banear lo comprueba la función `cambiar_baneo`.

### Lista de actividades con miniaturas
**Qué:** la página de actividades muestra cada ruta en una tarjeta con un mapa en miniatura,
que lleva a una página de detalle con el mapa grande. Las miniaturas usan `vista_previa`, una
versión de la ruta con unos 100 puntos guardada al subirla; el detalle carga todos los puntos.

**Por qué:** una ruta puede tener miles de puntos; descargarlos todos para la lista sería
lento. La versión simplificada basta para una miniatura.

**Descartado:** cargar todos los puntos en la lista; generar imágenes estáticas del mapa
(necesitaría un servicio externo).

### Despliegue en Vercel
**Qué:** `client/vercel.json` redirige todas las rutas a `index.html`.

**Por qué:** la web es una SPA; sin esta regla, recargar o abrir directamente una URL como
`/actividades/123` daría 404 en Vercel, porque ese archivo no existe. Así React Router
decide qué pantalla mostrar.
