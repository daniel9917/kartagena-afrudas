# Kartagena Afrudas — sitio local

Sitio responsive construido con Next.js (App Router), TypeScript y Tailwind CSS v4.

Para continuar el trabajo, consulta la guía completa en [`docs/README.md`](docs/README.md): qué se ha hecho, guías de estilo, pipelines de arte, pasos de QA y tareas pendientes antes de desplegar.

## Entornos sandbox y producción

El proyecto usa dos archivos de entorno separados. Las plantillas sí se versionan; los archivos con secretos no.

| Entorno | Plantilla | Archivo local | Wompi |
| --- | --- | --- | --- |
| Sandbox / local | `.env.sandbox.example` | `.env.sandbox` | `WOMPI_ENV=sandbox` |
| Producción | `.env.prod.example` | `.env.prod` | `WOMPI_ENV=production` |

`WOMPI_CHECKOUT_URL` define la URL base del checkout y por defecto es `https://checkout.wompi.co/p/`. La URL de regreso sigue saliendo de `NEXT_PUBLIC_SITE_URL` + `/checkout/result`.

### Sandbox

```bash
npm install
cp .env.sandbox.example .env.sandbox
# completa .env.sandbox con las llaves de prueba
npm run env:check:sandbox
npm run db:deploy:sandbox
npm run db:seed:sandbox
npm run dev:sandbox
```

Abre <http://localhost:3000>. El sitio funciona sin `DATABASE_URL` usando inventario estático, pero el checkout necesita la base de datos, Wompi y WhatsApp configurados. El panel admin en `/admin/login` requiere `DATABASE_URL` y usuarios sembrados (seed).

### Producción

```bash
cp .env.prod.example .env.prod
# completa .env.prod con las llaves reales y el dominio
npm run env:check:prod
npm run db:deploy:prod
npm run db:seed:prod
npm run build:prod
npm run start:prod
```

`npm run env:check:sandbox` y `npm run env:check:prod` listan las variables faltantes y advierten si `WOMPI_ENV` o el dominio no corresponden. Cada script (`dev:*`, `build:*`, `start:*`, `db:*`) carga su archivo `.env.<entorno>` antes de ejecutar Next.js o Prisma.

Para ejecutar un comando arbitrario con un entorno:

```bash
npm run env:run -- sandbox prisma migrate status
npm run env:run -- prod prisma migrate status
```

Nunca commitees `.env.sandbox` ni `.env.prod`.

## Docker y Compose

El proyecto incluye una imagen multi-stage (`Dockerfile`) con dos destinos: `runner` para la app y `migrator` para migraciones/seed. Los secretos no entran en la imagen porque `.dockerignore` excluye todos los `.env*`.

### Sandbox

```bash
docker compose --env-file .env.sandbox up --build
```

Abre <http://localhost:3000>. Postgres queda expuesto en `localhost:5432` para poder usar `npm run db:studio:sandbox` desde el host. El servicio `migrate` aplica las migraciones y ejecuta el seed automáticamente antes de arrancar la app.

### Producción

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

El compose de producción no expone Postgres y exige `POSTGRES_PASSWORD` y `NEXT_PUBLIC_SITE_URL` en `.env.prod`. Ajusta esos valores antes de desplegar.

### Servicios opcionales

```bash
docker compose --env-file .env.sandbox --profile cron up -d
docker compose -f docker-compose.prod.yml --env-file .env.prod --profile cron up -d
```

El perfil `cron` agrega un contenedor que llama una vez por hora a `/api/cron/release-expired-orders` con `CRON_SECRET`.

Por defecto Compose usa el servicio `db`. Si quieres usar una base externa, define `DOCKER_DATABASE_URL` en el archivo de entorno correspondiente. `NEXT_PUBLIC_SITE_URL` se pasa como build arg: si cambias el dominio, reconstruye la imagen.

Para detener todo:

```bash
docker compose down
```

`docker compose down -v` también elimina el volumen de Postgres y, por tanto, los datos.

### Solución de problemas

Si ves `password authentication failed for user "user"` o `Role "user" does not exist`, un proceso del host (`next dev`, Prisma Studio o un script de npm) está usando la URL de plantilla. Ajusta `DATABASE_URL` en `.env.sandbox` a las credenciales de Compose (`kartagena:kartagena_dev@localhost:5432/kartagena`). Los contenedores de Compose usan `db` internamente y no se ven afectados.

Si ves `password authentication failed for user "kartagena"`, la contraseña guardada en el volumen de Postgres ya no coincide con `POSTGRES_PASSWORD`. En sandbox puedes recrear el volumen con `docker compose down -v` y volver a levantar; en producción cambia la contraseña del rol sin borrar datos.

Usa `docker compose ps -a` para comprobar el estado: `migrate` debe terminar con código `0` y `app` debe quedar `Up`.

Verificación responsive automatizada (360×740 y 390×844, con Chrome instalado en `C:/Program Files/Google/Chrome/Application/chrome.exe`):

```bash
npm run check:mobile
```

Comprueba ancho sin desbordamiento, una sola columna en móvil, menú, targets ≥44px, errores JS y cierre del drawer con Escape. Si Chrome está en otra ruta, cámbiala en `scripts/check-mobile.mjs`.

## Arte de marca

El arte original está en `logo/logo.png` (894×959, fondo sage liso `#C8D2C0`). No se modificó el archivo original.

`npm run prepare:assets` genera, en `public/assets/brand/`:

- `ka-primary-on-sage_v1.webp` / `.png` — lockup completo sobre el sage original (hero y piezas editoriales).
- `ka-primary-transparent_v1.webp` / `.png` — recorte con el fondo sage eliminado (sobre cream, sage o espresso).
- `ka-isotype-transparent_v2.webp` / `.png` — emblema trenzado completo con espacio libre, para header, avatares y marcas de agua.
- `ka-primary_mono-espresso_v1.*`, `ka-primary_mono-cream_v1.*`, `ka-isotype_mono-espresso_v2.*`, `ka-isotype_mono-cream_v2.*` — versiones de una sola tinta para bordado, sellos y overlays.
- `favicon-16.png`, `favicon-32.png`, `og-image-1200x630.jpg`.
- También genera `src/app/icon.png` y `src/app/apple-icon.png`, que Next.js usa automáticamente.

Si vuelves a recibir arte nuevo, reemplaza `logo/logo.png` y ejecuta de nuevo el comando. El script está preparado para un fondo sage plano; si el nuevo arte tiene otro fondo, hay que ajustar `BG` en `scripts/prepare-assets.mjs`.

Los patrones geométricos de las tarjetas están en `public/assets/patterns/`. Cuando haya fotografía real, se pueden sustituir por imágenes en `src/components/Catalog.tsx` y `src/components/LineCard.tsx`.

## Copy y decisiones aplicadas

- Se corrigió la ortografía española solicitada: `raíz`, `diseño`, `conexión`, `técnicas`, `Macramé`, `Asesorías`, `Envíos`, `dedicación`, `Escríbenos`, `Línea`, `Creación`, `Memoria y Raíz`.
- El nombre oficial `Kartagena Afrudas` se mantiene en todo el texto y los metadatos. `AFRUDOS` solo aparece dentro del arte del logo.
- La etiqueta legacy de TikTok (`Kartagina_afrudas`) se conserva porque formaba parte del copy final; el enlace apunta a `https://www.tiktok.com/@kartagena_afrudas?lang=en`. Si quieres que la etiqueta mostrada coincida con el enlace, cámbiala en `src/lib/content.ts`.
- Se aplicaron **ambas** correcciones de contraste:
  1. Token `--terracotta-deep: #8c3f1c` (5.88:1 sobre cream; 4.57:1 sobre sage) para chips, texto pequeño y estados hover.
  2. Los CTA primarios mantienen el terracota de marca `#B55A2A` con etiqueta cream de **19px / 700**, que cumple AA para texto grande (3.75:1).
- Ningún texto pequeño usa terracota de marca o ochre directamente; el ochre se usa para badges, líneas y números con texto espresso.

## Enlaces de WhatsApp

Todos los enlaces se construyen en `src/lib/whatsapp.ts` con `https://wa.me/573003230109` y `encodeURIComponent`. Los mensajes prellenados están en `WA_MESSAGES` (`src/lib/content.ts`) y son microcopy funcional: revisarlos antes de publicar si quieres una redacción distinta.

## Panel administrativo

Rutas protegidas bajo `/admin` (login por sesión en cookie). Roles:

- `ADMIN`: gestiona productos/stock, agenda citas y crea usuarios `MOD`.
- `MOD`: gestiona productos/stock y agenda/consulta citas.

Secciones:

- `/admin/products` — CRUD de productos y stock.
- `/admin/calendar` — calendario mensual (semana actual resaltada) + lista de próximas citas + formulario “Agendar cita”.
- `/admin/users/new` — creación de usuarios MOD (solo ADMIN).

### Citas (scheduling)

Campos: nombre, tipo (texto libre), descripción (opcional), fecha/hora, dirección (opcional), usuario creador. La fecha debe ser hoy o futura (validación cliente + servidor). ADMIN ve todas las citas; MOD ve las propias.

## Estructura

```
src/app/                 páginas públicas + admin (/admin/login, /admin/products, /admin/calendar, /admin/users/new)
src/components/          UI pública y admin (AdminShell, AppointmentCalendar)
src/lib/                 contenido, auth, admin actions/validación, comercio, pagos
prisma/                  schema + migraciones (User/Session/Product/Order/Appointment)
src/app/globals.css      tokens, tipografía, estados UI, responsive
scripts/                 assets, env runner, chequeo mobile
```

## Antes de desplegar

1. Completar `.env.prod` y definir `NEXT_PUBLIC_SITE_URL` con el dominio final (sitemap, robots, canonical, OG y redirect de Wompi).
2. Sustituir el catálogo de ejemplo por piezas reales; ahora se muestran las seis categorías exactas como tarjetas filtrables.
3. Añadir fotografía real y revisar textos alternativos.
4. Ejecutar Lighthouse y el checklist de QA (320/360/390/768/1024/1440 px, teclado, lectores de pantalla, enlaces WA en móvil). Estado actual: las páginas auditadas tienen 1.00 en accesibilidad, buenas prácticas y SEO en el audit de Lighthouse sin emular dispositivo; `npm run check:mobile` pasa sin problemas en 360 y 390 px.
5. Ejecutar `npm run db:deploy:prod`, `npm run db:seed:prod` y `npm run build:prod`; desplegar en Vercel/Netlify o cualquier host con Node 20+. La migración `20261215120000_add_appointments` crea la tabla de citas (asegúrate de aplicarla en prod).
