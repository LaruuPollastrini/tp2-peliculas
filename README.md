# Películas y Funciones

**TP Final de Metodologías y Desarrollos Web, UAI 2026.**

Aplicación full stack de un cine: un **catálogo de películas** y una **cartelera de funciones** con mapa de asientos. Cualquier persona puede recorrer el catálogo y ver qué funciones hay y cuántos asientos quedan; los administradores cargan películas y funciones, suben los pósters, marcan asientos vendidos y gestionan usuarios, roles y sesiones. Hay login con email y contraseña, GitHub y Google, y un asistente con IA que responde sobre el catálogo y la cartelera.

## Integrantes

El proyecto lo hicimos **entre los dos**: diseñamos, programamos y probamos juntos todas las partes de la app.

| Integrante | GitHub | Modelo (como pide la consigna) |
|---|---|---|
| **Lara Pollastrini** | [@LaruuPollastrini](https://github.com/LaruuPollastrini) | Película (`Movie`) |
| **Nacho Abranchuk** | [@nachoabranchuk](https://github.com/nachoabranchuk) | Función (`Screening`) |

## Historial del repositorio

El TP Final continúa el TP2 de la materia (con autorización del docente). Los commits anteriores al **PR #1** son de esa etapa, cuando todavía no se trabajaba con Pull Requests. Desde el PR #1, `main` está protegida y **todo cambio entró por Pull Request** con su descripción.

## Links

| | URL |
|---|---|
| **Frontend** (Render Static Site) | https://tp2-peliculas-a2h2.onrender.com |
| **Backend** (Render Web Service) | https://tp2-peliculas-api-8x4h.onrender.com |
| Repositorio | https://github.com/LaruuPollastrini/tp2-peliculas |

> Render plan free: si nadie usa la app por 15 minutos, el backend se duerme y el primer pedido tarda unos 50 segundos.

## Usuarios de prueba

| Rol | Email | Contraseña |
|---|---|---|
| admin | `admin@peliculas.com` | `Admin12345` |
| user | `user@peliculas.com` | `User12345` |

También se puede crear una cuenta nueva (queda con rol `user`) o entrar con GitHub o Google: el login con Google está publicado, así que funciona con cualquier cuenta.

## Stack

| Capa | Tecnologías |
|---|---|
| Backend | Node 22, Express 5, TypeScript, Mongoose 9, Zod 4 |
| Base de datos | MongoDB Atlas (películas, funciones, y usuarios y sesiones de Better Auth) |
| Autenticación | Better Auth: email y contraseña, GitHub y Google; plugin `admin` para roles, sesiones y bloqueo |
| Frontend | React 19, Vite 8, TypeScript, Tailwind CSS 4, React Router (data router) |
| Estado y datos | Redux Toolkit + RTK Query (caché e invalidación por *tags*), cliente axios |
| Formularios | React Hook Form + Zod (los mismos criterios que valida el backend) |
| Imágenes | Supabase Storage con la API de S3 (`@aws-sdk/client-s3`) y `multer` |
| IA | LangChain + Groq (`openai/gpt-oss-20b`), respuestas por SSE |
| Documentación | Swagger 2.0 en `/api/docs` |
| Deploy | Render (Web Service para el backend, Static Site para el frontend) |

## Arquitectura

```
Navegador ──► Render Static Site (React)
                 │  /api/*  (rewrite: mismo origen, la cookie de sesión viaja sin CORS)
                 ▼
              Render Web Service (Express)
                 ├─ /api/auth/*  ─► Better Auth ──────────────► MongoDB Atlas (user, session, account)
                 ├─ /api/movies, /api/screenings
                 │     routes ─► middlewares ─► controllers ─► services ─► models ─► MongoDB Atlas
                 │               (authMiddleware, requireRole, validateBody/validateQuery con Zod)
                 ├─ /api/uploads ─► multer (memoria) ─► Supabase Storage  (en Mongo solo queda la URL)
                 ├─ /api/agent   ─► LangChain + Groq ─► tools ─► los MISMOS services
                 └─ /api/docs    ─► Swagger UI + swagger.json
```

**Backend en capas.** Cada modelo tiene su ruta, controller, service, schema de Zod y modelo de Mongoose:

- **routes**: arman el endpoint y encadenan middlewares. Las de lectura son públicas; las de escritura llevan `authMiddleware` + `requireRole("admin")`.
- **middlewares**: `authMiddleware` lee la sesión de Better Auth (401 si no hay), `requireRole` controla el rol (403) y `validateBody` / `validateQuery` validan con Zod (400 con el error de cada campo).
- **controllers**: traducen HTTP (params, códigos 200/201/204/404). No tienen lógica de negocio.
- **services**: la lógica y el acceso a datos (filtros, paginación, bajas lógica y física, validación de asientos). Los usan la API REST y las *tools* del agente.
- **models**: esquemas de Mongoose.

**Frontend.** El router separa rutas públicas, privadas (`ProtectedRoute`: sin sesión va al login) y por rol (un `user` va a "Sin permisos"). Los datos se piden con RTK Query, que cachea cada listado y lo invalida después de cada alta, cambio o baja, así el panel y la vista pública se actualizan solos. La sesión se lee con `useSession()` de Better Auth y se mantiene al recargar.

## Modelo Película (`Movie`)

| Campo | Tipo | Detalle |
|---|---|---|
| `title` | texto | obligatorio, máx. 120 caracteres |
| `director` | texto | obligatorio, máx. 80 caracteres |
| `genre` | texto (enum) | acción, aventura, animación, comedia, drama, terror, ciencia ficción, suspenso, romance o documental |
| `synopsis` | texto | opcional, máx. 1000 caracteres |
| `durationMin` | número | entero de 1 a 600 |
| `rating` | número | de 0 a 10 |
| `releaseDate` | fecha | fecha de estreno |
| `watched` | booleano | si ya fue vista |
| `posterUrl` | texto (URL) | opcional: URL pública del póster en el almacenamiento externo (la imagen no se guarda en MongoDB) |
| `active` | booleano | baja lógica: `false` = dada de baja (no se ve en la vista pública) |
| `owner` / `ownerName` | texto | usuario que la cargó (lo completa el backend) |

## Modelo Función (`Screening`)

Una función es la proyección de una película en una sala, en una fecha y hora, con su mapa de asientos.

| Campo | Tipo | Detalle |
|---|---|---|
| `movie` | referencia | película que se proyecta (`Movie`) |
| `room` | texto | sala, máx. 40 caracteres (ej. "Sala 2") |
| `startsAt` | fecha | fecha y hora de la función |
| `price` | número | precio de la entrada |
| `format` | texto (enum) | `2D`, `3D` o `IMAX` |
| `subtitled` | booleano | si es subtitulada |
| `rows` / `seatsPerRow` | número | tamaño de la sala: hasta 20 filas (A a T) y 30 asientos por fila |
| `occupiedSeats` | lista de texto | asientos ocupados, ej. `["A3", "C7"]` |
| `active` | booleano | baja lógica |
| `availableSeats` | número (calculado) | `rows × seatsPerRow − ocupados` |

## Roles y permisos

- **Sin sesión**: ve el catálogo, la cartelera y el detalle de películas y funciones. Las rutas privadas lo mandan al login.
- **user** (rol por defecto de todo el que se registra): además usa el asistente y la página **Mi cuenta**. Si intenta crear, editar o eliminar en la API recibe **403**, y si entra a `/admin` lo manda a "Sin permisos".
- **admin**: ABM de películas y funciones (con bajas lógica y física), pósters, usuarios, roles, sesiones y bloqueo de usuarios.

Las rutas de escritura de `/api/movies`, `/api/screenings` y `/api/uploads` están protegidas con `authMiddleware` + `requireRole("admin")`; las tools de escritura del agente chequean el rol adentro de la tool.

## Endpoints de la API

> **Documentación interactiva (Swagger 2.0):** [`/api/docs`](https://tp2-peliculas-api-8x4h.onrender.com/api/docs), con la especificación en [`/api/docs/swagger.json`](https://tp2-peliculas-api-8x4h.onrender.com/api/docs/swagger.json). Documenta todos los endpoints: Películas, Funciones, Imágenes, Asistente, Autenticación y Administración de usuarios. En local: http://localhost:3000/api/docs. Si iniciaste sesión como admin en el mismo navegador, "Try it out" también funciona en los endpoints protegidos.

### Películas

| Método | Ruta | Rol requerido | Respuestas |
|---|---|---|---|
| GET | `/api/movies` | público | 200, 400 (query inválida) |
| GET | `/api/movies/:id` | público | 200, 400 (id inválido), 404 |
| POST | `/api/movies` | admin | 201, 400 (Zod), 401, 403 |
| PUT | `/api/movies/:id` | admin | 200, 400 (Zod), 401, 403, 404 |
| PATCH | `/api/movies/:id` | admin | 200, 400 (Zod), 401, 403, 404. Con `{ "active": true }` reactiva una película dada de baja |
| DELETE | `/api/movies/:id` | admin | **baja lógica**: 200 con la película desactivada; 400, 401, 403, 404 |
| DELETE | `/api/movies/:id?hard=true` | admin | **baja física**: 204 (se borra de la base); 400, 401, 403, 404 |

`GET /api/movies` acepta paginación, búsqueda, filtros y orden:
`?page=1&limit=12&search=nolan&genre=drama&watched=true&sortBy=rating&sortOrder=desc`
(`sortBy`: `createdAt`, `title`, `releaseDate`, `rating` o `durationMin`).

Respuesta paginada (igual en `/api/screenings`):

```json
{ "data": [ ... ], "meta": { "total": 10, "page": 1, "limit": 12, "totalPages": 1, "hasPrevPage": false, "hasNextPage": false } }
```

La vista pública solo devuelve películas activas. Un admin puede agregar `status=inactive` o `status=all` para ver también las dadas de baja.

### Funciones

| Método | Ruta | Rol requerido | Respuestas |
|---|---|---|---|
| GET | `/api/screenings` | público | 200, 400 (query inválida) |
| GET | `/api/screenings/:id` | público | 200, 400 (id inválido), 404 |
| POST | `/api/screenings` | admin | 201, 400 (Zod, película inexistente, asientos fuera de la sala), 401, 403 |
| PUT | `/api/screenings/:id` | admin | 200, 400, 401, 403, 404 |
| PATCH | `/api/screenings/:id` | admin | 200, 400, 401, 403, 404. Con `{ "occupiedSeats": [...] }` actualiza el mapa de asientos; con `{ "active": true }` reactiva |
| DELETE | `/api/screenings/:id` | admin | **baja lógica**: 200; 400, 401, 403, 404 |
| DELETE | `/api/screenings/:id?hard=true` | admin | **baja física**: 204; 400, 401, 403, 404 |

`GET /api/screenings` acepta paginación y filtros: `?page=1&limit=12&movie=<id>&format=3D&from=2026-12-01&sortOrder=asc`. La vista pública solo muestra funciones activas de películas activas y, si no se indica `from`, solo las que todavía no empezaron (por eso una función nueva tiene que ser en una fecha futura: el alta en el pasado responde 400); un admin ve también las pasadas y puede agregar `status=inactive` o `status=all`.

### Imágenes — pósters en almacenamiento externo

| Método | Ruta | Rol requerido | Detalle |
|---|---|---|---|
| POST | `/api/uploads/poster` | admin | `multipart/form-data` con el campo `poster` (JPG, PNG o WebP, hasta 2 MB) → 201 `{ url }`; 400, 401, 403, 502, 503 |

La imagen se sube a **Supabase Storage** (compatible con S3: con las mismas variables sirve Amazon S3 o Cloudflare R2) y en MongoDB se guarda **solo la URL**, en `posterUrl` de la película. Al cambiar o quitar el póster, o con la baja física de la película, la imagen anterior se borra del bucket.

### Asistente — agente con LangChain

| Método | Ruta | Rol requerido | Detalle |
|---|---|---|---|
| POST | `/api/agent/chat` | user o admin | `{ message, history }` → respuesta por SSE (`tool`, `token`, `done`, `error`) |

### Autenticación — Better Auth

| Método | Ruta | Rol requerido | Detalle |
|---|---|---|---|
| POST | `/api/auth/sign-up/email` | público | registro (rol `user`) |
| POST | `/api/auth/sign-in/email` | público | login con email y contraseña |
| POST | `/api/auth/sign-in/social` | público | login con GitHub o Google |
| GET | `/api/auth/callback/:provider` | público | callback de OAuth |
| GET | `/api/auth/get-session` | público | sesión actual (`useSession`) |
| POST | `/api/auth/sign-out` | logueado | logout |
| GET | `/api/auth/admin/list-users` | admin | listar usuarios |
| POST | `/api/auth/admin/create-user` | admin | crear usuario |
| POST | `/api/auth/admin/set-role` | admin | cambiar rol (`authClient.admin.setRole`) |
| POST | `/api/auth/admin/list-user-sessions` | admin | sesiones de un usuario |
| POST | `/api/auth/admin/revoke-user-session` | admin | cerrar una sesión |
| POST | `/api/auth/admin/revoke-user-sessions` | admin | cerrar todas las sesiones de un usuario |
| POST | `/api/auth/admin/ban-user` / `unban-user` | admin | bloquear / desbloquear un usuario |
| GET | `/api/auth/list-accounts` | logueado | mis métodos de inicio de sesión (email, Google, GitHub) |
| POST | `/api/auth/link-social` / `unlink-account` | logueado | vincular / desvincular Google o GitHub |
| GET | `/api/auth/list-sessions` | logueado | mis sesiones (página Mi cuenta) |
| POST | `/api/auth/revoke-session` / `revoke-other-sessions` | logueado | cerrar una de mis sesiones / todas menos la actual |
| GET | `/health` | público | estado del servidor |

## Funcionalidades

**Requisitos mínimos**
- Backend: Express + TypeScript + MongoDB (Mongoose), validación con Zod (errores 400 por campo) y códigos 201 / 400 / 401 / 403 / 404.
- Better Auth con email/contraseña, GitHub y Google; usuarios y sesiones guardados en MongoDB.
- Bajas lógica ("Dar de baja", se puede reactivar) y física ("Eliminar definitivamente") en los dos modelos, con ventana modal de confirmación.
- Frontend: React + Vite + TypeScript, listado y detalle, login (email, GitHub y Google), registro y logout (vuelve al inicio).
- Panel admin (`/admin`) con el ABM, protegido por rol: un usuario común es redirigido a "Sin permisos".
- Formularios con React Hook Form + Zod, mostrando los errores de validación.
- Sesión con `useSession()`: se mantiene al recargar (F5).

**Funciones**
- Cartelera pública (`/funciones`) con filtros por película y formato en la URL y paginación (`?page=&limit=`).
- Detalle de función (`/funciones/:id`) con el mapa de la sala: asientos libres y ocupados (solo lectura).
- En el detalle de cada película se listan sus próximas funciones.
- Panel admin (`/admin/funciones`): alta y edición con React Hook Form + Zod, editor de asientos (click para marcar libre u ocupado), baja lógica con reactivación y baja física, las dos con modal de confirmación.

**Opcionales**
- Pósters en almacenamiento externo: en el formulario de películas, "Subir póster" valida el archivo (JPG, PNG o WebP, hasta 2 MB), lo sube a Supabase Storage con `POST /api/uploads/poster` y guarda solo la URL en `posterUrl`. El póster se ve en el catálogo, el detalle de la película, la cartelera y el panel admin; si una película no tiene póster (o la imagen no carga) se muestra un recuadro con el título.
- Paginación de Películas en backend y frontend: `GET /api/movies?page=&limit=` (límite máximo 50) responde `{ data, meta }`, con `total`, `totalPages`, `hasPrevPage` y `hasNextPage`. En el catálogo y el panel admin hay números de página (con "…" si son muchas), Anterior / Siguiente y un selector de "Mostrar 6, 12, 24 o 48 por página". La página y la cantidad quedan en la URL (`?page=2&limit=24`), así F5 o un link compartido muestran lo mismo; una página que no existe lleva a la última válida.
- Búsqueda y filtros (género, vista/sin ver, orden) en el catálogo y el panel admin.
- Login con Google en producción, publicado para cualquier cuenta (ver "Login con Google en producción" más abajo):
  - siempre muestra el selector de cuentas de Google (`prompt: "select_account"`);
  - si el email ya estaba registrado con contraseña, vincula las cuentas (`accountLinking`);
  - los errores del proveedor (cancelar, sesión expirada, etc.) vuelven a `/login?error=<código>` con un mensaje entendible;
  - los botones se deshabilitan mientras redirigen (evita dos flujos OAuth a la vez);
  - la foto de perfil de Google o GitHub se muestra en el encabezado y en el panel de usuarios.
  - en **Mi cuenta**, un usuario creado con email y contraseña puede **vincular** su cuenta de Google o GitHub (aunque tenga otro email: `allowDifferentEmails`) y después entrar con cualquiera; también **desvincularla**, siempre que le quede al menos un método.
- Panel de usuarios, roles y sesiones (`/admin/usuarios`), con el plugin admin de Better Auth:
  - crear usuarios (`authClient.admin.createUser`) y cambiar roles (`authClient.admin.setRole`);
  - ver las sesiones activas de cada usuario: dispositivo, IP, inicio y vencimiento (`authClient.admin.listUserSessions`);
  - cerrar una sesión puntual o todas las de un usuario (`revokeUserSession` / `revokeUserSessions`), con modal de confirmación. El admin no puede cerrar su propia sesión actual desde el panel.
  - bloquear y desbloquear usuarios (`authClient.admin.banUser` / `unbanUser`), con motivo opcional: un usuario bloqueado no puede iniciar sesión (el login muestra "Tu cuenta está bloqueada") y se le cierran todas las sesiones.
- Página **Mi cuenta** (`/cuenta`, cualquier usuario logueado, desde el nombre en el encabezado): sus datos y en qué dispositivos tiene la sesión abierta, con "Cerrar sesión" en cada uno y "Cerrar todas las demás sesiones" (`listSessions`, `revokeSession`, `revokeOtherSessions`).

**Opcional: agente con LangChain** (`/asistente`)
- Agente con Groq que consulta el catálogo con *tools* que usan el mismo service que la API REST.
- También consulta la **cartelera** (modelo Funciones): `list_screenings` (funciones por película, día o formato, con horarios en hora de Argentina) y `get_screening_seats` (asientos libres por fila, para preguntas como "¿quedan 2 juntos?"). Un **admin** además puede pedirle `set_screening_active` (dar de baja o reactivar una función) y `update_screening_seats` (marcar asientos vendidos o devueltos, ej. "ocupá C7 y C8 de Interstellar del sábado a las 20"); las dos chequean el rol adentro de la tool. Crear o editar una función completa sigue siendo desde el panel.
- El agente recibe la fecha de hoy en cada mensaje, así entiende "hoy", "mañana" o "el viernes".
- Las tools de escritura (cargar y eliminar) verifican el rol **adentro de la tool**: un `user` recibe "Permiso denegado" aunque se lo pida al modelo.
- La respuesta se ve a medida que se genera (SSE), recuerda los últimos mensajes de la conversación y avisa si se alcanza el límite gratuito de Groq.

## Correr en local

### Requisitos previos

- **Node 22** y npm.
- Una base en **MongoDB Atlas** (usuario con permiso de lectura y escritura).
- Apps de OAuth de **GitHub** y **Google** para desarrollo (callback en `http://localhost:5173/api/auth/callback/<proveedor>`).
- Opcionales: una clave de **Groq** (asistente) y un bucket público de **Supabase Storage** con claves S3 (pósters). Sin ellas la app funciona igual, sin esas dos funciones.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env   # completar las variables (ver tabla abajo)
npm run dev            # http://localhost:3000
```

Crear los usuarios de prueba (el primer admin no se puede crear desde la app):

```bash
npm run create-user -- admin@peliculas.com Admin12345 "Admin" admin
npm run create-user -- user@peliculas.com User12345 "Usuario" user
```

Cargar los datos de ejemplo (10 películas y una función por semana de cada una durante las próximas 8 semanas):

```bash
npm run seed
```

No borra nada: crea solo las películas que no existen (por título) y las funciones que falten. Cada película tiene siempre el mismo día y horario, así que se puede correr varias veces, en días distintos, sin duplicar.

Verificar las tools y los permisos del agente sin gastar Groq:

```bash
npm run agent:check
```

### 2. Frontend (en otra terminal)

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173
```

Vite redirige `/api` al backend (proxy en `vite.config.ts`), así que el front y la API comparten origen y la cookie de sesión funciona sin CORS.

### Variables de entorno (`backend/.env`)

| Variable | Descripción |
|---|---|
| `PORT` | puerto del backend (local: `3000`; en Render no se define) |
| `NODE_ENV` | `development` o `production` |
| `MONGODB_URI` | URI de MongoDB Atlas, con el nombre de la base (`/peliculas`) |
| `BETTER_AUTH_SECRET` | secreto de Better Auth (generar uno distinto por entorno) |
| `BETTER_AUTH_URL` | URL pública del **frontend** (local: `http://localhost:5173`) |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | OAuth App de GitHub |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | cliente OAuth de Google |
| `GROQ_API_KEY` | API key de Groq para el asistente |
| `GROQ_MODEL` | modelo de Groq con tool calling (por defecto `openai/gpt-oss-20b`) |
| `S3_ENDPOINT` / `S3_REGION` | endpoint S3 del almacenamiento de imágenes (Supabase Storage → S3 Connection) |
| `S3_BUCKET` / `S3_PUBLIC_URL` | bucket **público** de los pósters y su URL pública |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | claves de acceso S3 (Supabase → S3 Access Keys) |

Generar el secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Callbacks de OAuth (apuntan al **frontend**, que reenvía `/api` al backend):

| Proveedor | Local | Producción |
|---|---|---|
| GitHub | `http://localhost:5173/api/auth/callback/github` | `https://tp2-peliculas-a2h2.onrender.com/api/auth/callback/github` |
| Google | `http://localhost:5173/api/auth/callback/google` | `https://tp2-peliculas-a2h2.onrender.com/api/auth/callback/google` |

### Login con Google en producción

1. **Google Cloud Console → APIs y servicios → Credenciales → ID de cliente de OAuth** (tipo "Aplicación web"):
   - Orígenes autorizados de JavaScript: `https://tp2-peliculas-a2h2.onrender.com`
   - URI de redireccionamiento autorizados: `https://tp2-peliculas-a2h2.onrender.com/api/auth/callback/google`
2. **Pantalla de consentimiento de OAuth**: estado de publicación **"En producción"** (si queda en "Prueba", solo pueden entrar los usuarios de prueba cargados a mano).
3. En **Render → tp2-peliculas-api → Environment**: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y `BETTER_AUTH_URL=https://tp2-peliculas-a2h2.onrender.com` (la URL del **frontend**: el callback llega por el rewrite `/api/*`).

En local se usa otro cliente de OAuth, con `http://localhost:5173` en los mismos campos.

## Deploy en Render

**Backend — Web Service**

| Campo | Valor |
|---|---|
| Root Directory | `backend` |
| Build Command | `npm install --include=dev && npm run build` |
| Start Command | `npm start` |
| Variables | las de la tabla anterior, con `NODE_ENV=production`, `NODE_VERSION=22`, `BETTER_AUTH_URL=https://tp2-peliculas-a2h2.onrender.com` y las claves de las apps OAuth **de producción** |

**Frontend — Static Site**

| Campo | Valor |
|---|---|
| Root Directory | `frontend` |
| Build Command | `npm install && npm run build` |
| Publish Directory | `dist` |
| Variables | `NODE_VERSION=22` |

Redirects/Rewrites, en este orden:

| Source | Destination | Action |
|---|---|---|
| `/api/*` | `https://tp2-peliculas-api-8x4h.onrender.com/api/*` | Rewrite |
| `/*` | `/index.html` | Rewrite |

La primera regla hace que el front llame a la API por `/api` (no directo a la URL del backend). La segunda hace que F5 funcione en cualquier ruta de React Router.

## Estructura

```
tp2-peliculas/
├── backend/
│   ├── scripts/            create-user, seed (datos de ejemplo), agent-check
│   └── src/
│       ├── agent/          LangChain: modelo, prompt, agente y tools (películas y funciones)
│       ├── config/         conexión a MongoDB
│       ├── controllers/    capa HTTP (movies, screenings, uploads, agent)
│       ├── docs/           especificación Swagger 2.0 (un archivo por módulo)
│       ├── lib/            Better Auth, almacenamiento S3, asientos, paginación
│       ├── middlewares/    authMiddleware, optionalAuth, requireRole, validate
│       ├── models/         Movie y Screening (Mongoose)
│       ├── routes/         /movies, /screenings, /uploads, /agent, /docs
│       ├── schemas/        Zod
│       └── services/       lógica de negocio y acceso a datos
└── frontend/
    └── src/
        ├── components/     tarjetas, póster, mapa de asientos, filtros, paginación, modal, formularios
        ├── layouts/        encabezado y navegación según rol
        ├── lib/            axios, auth-client, SSE, hooks de URL
        ├── pages/          catálogo, cartelera, detalles, login, registro, Mi cuenta, asistente, admin
        ├── router/         rutas públicas, privadas y por rol
        ├── schemas/        Zod de los formularios
        └── store/          Redux Toolkit + RTK Query
```
