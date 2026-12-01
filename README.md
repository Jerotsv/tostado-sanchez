# Tostado Sánchez · Nuestra historia

Álbum familiar privado: fotos, vídeos, cartas e historias de la familia, con un diseño oscuro tipo libro de recuerdos.

Lo hice como regalo: la web tiene login (solo entran las personas invitadas) y todo el contenido se sube desde la propia aplicación.

![Pantalla de acceso](docs/capturas/login.jpg)

## Qué incluye

- **Acceso privado** con Supabase Auth: sin cuenta no se ve nada.
- **Fotos y vídeos**: agrupados por mes, con visor a pantalla completa (flechas, teclado `←`/`→`/`Esc` y gestos en móvil), descarga en bloque y subida a Cloudinary.
- **Cartas**: sobres con sello propio, lector a pantalla completa y búsqueda por título, autor o destinatario.
- **Historias**: libro con portada ilustrada, índice navegable y búsqueda por título o autor.
- **Buscador común** que ignora tildes y mayúsculas.
- **Selección múltiple y borrado en bloque** en todas las secciones (con modal propio, nunca `window.confirm`).
- **Diseño adaptable** a móvil, con menú propio y cabecera común.
- Detalles "de libro": tipografía Cormorant Garamond, sello del Árbol Blanco con siete estrellas y favicon con las iniciales.

## Stack

| Pieza | Tecnología |
| --- | --- |
| Interfaz | Vue 3 (Composition API, `defineModel`) |
| Build | Vite 8 |
| Estilos | Tailwind CSS 4 |
| Datos y login | Supabase (PostgreSQL + Auth + RLS) |
| Imágenes y vídeos | Cloudinary (subida directa desde el navegador) |
| Funciones de servidor | Netlify Functions |
| Despliegue | Netlify + GitHub Actions |

## Cómo funciona

- `src/App.vue` guarda la sesión de Supabase y decide si se ve el login o la aplicación.
- Las tablas (`profiles`, `recuerdos`, `cartas`) tienen **Row Level Security**: solo un usuario autenticado puede leer, y solo un administrador puede borrar.
- Las fotos y vídeos **no** se guardan en la base de datos: se suben a Cloudinary y en las tablas se guarda la referencia.
- El borrado de archivos pasa por una **Netlify Function** (`netlify/functions/borrar.mjs`), porque ahí es donde vive la clave secreta de Cloudinary y se firma la petición.
- Las consultas grandes se piden en bloques de 1000 (límite de PostgREST).

## Puesta en marcha

Necesitas Node 20+ y pnpm.

```bash
pnpm install
cp .env.example .env
pnpm dev
```

### Variables de entorno

| Variable | Para qué |
| --- | --- |
| `VITE_SUPABASE_URL` | URL del proyecto de Supabase |
| `VITE_SUPABASE_ANON_KEY` | Clave pública (publishable) de Supabase |
| `VITE_CLOUDINARY_CLOUD_NAME` | Nombre del cloud de Cloudinary |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Preset de subida |
| `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Solo en Netlify, para la función de borrado |
| `SUPABASE_URL` / `SUPABASE_ANON_KEY` | Solo en Netlify, para validar la sesión en la función |

La clave `anon`/publishable es pública por diseño (viaja al navegador); la seguridad la pone RLS.

## Despliegue

- **Netlify** compila con `pnpm build` y publica `dist/`.
- El despliegue se lanza a mano desde GitHub Actions (`Deploy a Netlify`), que llama al *build hook* guardado en el secret `NETLIFY_BUILD_HOOK`.
- Hay otro workflow (`supabase-keep-alive.yml`) que consulta Supabase a diario para que el proyecto gratuito no se pause por inactividad.

## Estructura

```
src/
  components/   Cabecera, buscador y modales de escritura/subida
  views/        Login, inicio, fotos, cartas e historias
  lib/          Clientes de Supabase, Cloudinary y utilidades de búsqueda
netlify/
  functions/    Borrado firmado de archivos en Cloudinary
supabase/
  schema.sql    Tablas, permisos y políticas RLS
```

## Autor

Jero ([@Jerotsv](https://github.com/Jerotsv)) · 2026
