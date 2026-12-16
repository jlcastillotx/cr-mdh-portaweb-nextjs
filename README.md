# cr-mdh-portaweb-nextjs

Frontend Next.js del Portal Gobierno Nacional. Lo construye y despliega su propio pipeline
(`portalweb-<entorno>-nextjs`) con `FROM` de la imagen base `base-node` de `cr-mdh-container-images`.
El backend Drupal vive en `cr-mdh-portaweb-drupal`, con su propio pipeline.

Next.js 16 (App Router, salida *standalone*) con React 19. Una sola imagen sirve los dos sitios según `APP_ROLE`:

| APP_ROLE | Qué muestra | Drupal (DRUPAL_BASE_URL) |
|---|---|---|
| `public` | Portada pública con la estructura de hacienda.go.cr: aviso, menú, banner, trámites y servicios, noticias, "Más detalle" y pie de contacto. Detalle de cada página o noticia en `/node/<nid>` | ALB interno :8080 (solo GET) |
| `editor` | Portal de editores: inicio de sesión (modos `drupal` en qa, `oidc` y `desarrollo` solo en dev; ver «Autenticación del portal de editores»), el mismo sitio navegable en modo edición, edición de páginas como borrador, flujo Borrador → En revisión → Publicado (`/flujo`) y purga de la CDN al publicar | :8081 + API `portal_editorial` |

Todo el contenido viene de Drupal por JSON:API con `fetch` sin cache (`lib/drupal.js`): página "Inicio" (banner y aviso),
páginas promovidas (trámites), artículos (noticias) y menús `main` y `footer` (módulo `jsonapi_menu_items`). Si Drupal no
responde, la página se muestra igual con un aviso. Identidad visual aproximada en `app/globals.css` (ajustar a la guía de
marca oficial).

| Imagen ECR | Servicios ECS | Puerto | Salud (target group) |
|---|---|---|---|
| `nextjs-app` | `nextjs-public`, `nextjs-editor` (misma imagen, rol en `APP_ROLE`) | 3000 | `GET /api/health` → 200 |

## Cache y publicación

La CDN (CloudFront en dev, Akamai en qa/prod) es la única cache: guarda cada página pública la primera vez que se
pide y la conserva hasta que el portal de editores publica un cambio y purga esas URL (`lib/purga.js`: la página y la
portada). Next.js no guarda nada (`fetch` sin cache).

## Autenticación del portal de editores

`EDITOR_AUTH_MODO` elige el modo (por omisión `oidc`):

| Modo | Dónde | Quién autentica | Credencial con la que se escribe en Drupal |
|---|---|---|---|
| `drupal` | qa | Drupal (OAuth 2.0 de `simple_oauth`); Drupal hace el login con Entra ID | Token del propio editor (`Authorization: Bearer`) |
| `oidc` | (alternativa) | Entra ID directo (`openid-client`, `OIDC_*`) | Cuenta de servicio `portal.editor` (Basic, `DRUPAL_WRITE_TOKEN`) |
| `desarrollo` | solo dev | Formulario sin verificar (nombre y correo) | Cuenta de servicio `portal.editor` (Basic, `DRUPAL_WRITE_TOKEN`) |

### Modo `drupal`

El portal no habla con Entra ID. Variables:

- `EDITOR_AUTH_MODO=drupal`
- `EDITOR_URL_PUBLICA`: origen https público del portal (p. ej. `https://d3v12vmv3ohprm.cloudfront.net`). Fija el
  `redirect_uri` (`${EDITOR_URL_PUBLICA}/auth/callback`), que debe coincidir con el registrado en el cliente OAuth de
  Drupal. Sin ella se deduce de `x-forwarded-proto`/`x-forwarded-host`.
- `DRUPAL_BASE_URL`: Drupal interno (ALB `:8081`), para el canje y la renovación del token y la API editorial.
- `DRUPAL_OAUTH_CLIENT_ID` (`portal-editores`) y `DRUPAL_OAUTH_CLIENT_SECRET` (Secrets Manager).
- `SESION_SECRETO` (como en los demás modos). No usa `DRUPAL_WRITE_TOKEN` ni `OIDC_*`.

Flujo (`lib/oauthDrupal.js`, `app/auth/*`, `proxy.js`):

1. `/login` → «Iniciar sesión con la cuenta institucional» → `/auth/inicio` genera `state` y PKCE (S256), guarda el
   verificador cifrado en la cookie `portal_login` (10 min) y redirige a `${origen}/oauth/authorize` (mismo dominio
   público; el ALB envía `/oauth/*` y `/portal/*` a Drupal). Drupal pide el login de Entra ID si hace falta.
2. Drupal vuelve a `/auth/callback?code&state`. El portal valida `state`, canjea el código en
   `${DRUPAL_BASE_URL}/oauth/token` (servidor a servidor, `client_secret` en el cuerpo) y consulta
   `/api/editorial/yo` con el token. 403 → «su cuenta no tiene permiso de editor».
3. La cookie `portal_sesion` (8 h, firmada con HMAC) lleva nombre, correo y uid legibles, y el access y refresh token
   cifrados con AES-256-GCM (llave derivada de `SESION_SECRETO` con HKDF). Mide unos 2,3 KB con tokens grandes; si
   no cabe en 4 KB se rechaza el inicio de sesión con un aviso.
4. El access token dura 15 min. `proxy.js` (runtime de Node en Next 16) lo renueva con el refresh token cuando le
   quedan menos de 60 s, reescribe la cookie en la respuesta y en la petición en curso (la página ya usa el token
   nuevo) y no alarga las 8 h de la sesión. Si la renovación falla y el token ya venció, borra la sesión y lleva a
   `/login`.
5. Las páginas y acciones llaman a la API editorial con `Authorization: Bearer <token del editor>`. Un 401 de Drupal
   cierra la sesión del portal (`/auth/salir?vencida=1`) y pide ingresar de nuevo.
6. `/auth/salir` borra la cookie y redirige a `${origen}/portal/salir`: Drupal cierra su sesión y vuelve a `/login`.

Límite conocido: el refresh token rota en cada uso. Si dos peticiones simultáneas del mismo editor llegan a tareas
ECS distintas con el token por vencer, una de las renovaciones falla; mientras el access token siga vigente esa
petición continúa sin cambiar la cookie (dentro de una misma tarea las renovaciones simultáneas se comparten).

## Webchat de Amazon Connect (QnA)

El sitio público incrusta el widget de webchat de Amazon Connect (cuenta de Connect del cliente, donde vive la base de
conocimiento del QnA). Se activa solo si el IaC entrega `CONNECT_WIDGET_SCRIPT_URL` (https), `CONNECT_WIDGET_ID` y
`CONNECT_SNIPPET_ID`; nunca aparece en el portal de editores (`lib/webchat.js`, `app/_componentes/WebchatConnect.js`).
El dominio del sitio debe estar autorizado en el widget dentro de Connect.

## Contrato con la infraestructura (no romper)

- La raíz del repositorio es el contexto de construcción (`nextjs_context = "."` en el IaC).
- El `Dockerfile` empieza con `ARG BASE_IMAGE` y `FROM ${BASE_IMAGE}`.
- Necesita `package.json` y `package-lock.json` (el pipeline ejecuta `npm ci`). Corre `lint`, `test` y `test:a11y`
  solo si existen esos scripts; si fallan, no se construye la imagen.
- El escaneo de ECR bloquea imágenes con hallazgos `CRITICAL`.
- Variables: `APP_ROLE` (`public`, `editor`), `DRUPAL_BASE_URL` (ALB interno :8080 solo lectura, :8081 editor), `PORT`;
  el editor recibe además `EDITOR_AUTH_MODO`, `SESION_SECRETO` y `PURGA_*`, y según el modo `DRUPAL_WRITE_TOKEN` y
  `OIDC_*` (`oidc`, `desarrollo`) o `EDITOR_URL_PUBLICA`, `DRUPAL_OAUTH_CLIENT_ID` y `DRUPAL_OAUTH_CLIENT_SECRET`
  (`drupal`).
- Sin secretos en el repositorio: todo llega desde Secrets Manager.

## Origen del código

El repositorio de trabajo es CodeCommit (cuenta externa); `origin` apunta allí. Un mirror
(`cr-mdh-codecommit-github-mirror`) replica en GitHub, rama a rama, `Development`, `Staging` y `Main`, y todas las
etiquetas. Los pipelines de AWS leen de GitHub. No hacer push directo a GitHub: el mirror lo sobrescribe.

## Disparo del pipeline

Cada push a la rama configurada (`Development` en dev, `Staging` en qa; prod por etiqueta `v*`) inicia `portalweb-<entorno>-nextjs`: construye `nextjs-app` y
despliega los tres servicios Next.js. No toca Drupal.

## Probar en local

```bash
# Requiere la imagen base construida en local (ver cr-mdh-container-images)
docker build --build-arg BASE_IMAGE=base-node:local -t nextjs-app:local .
docker run --rm -p 3000:3000 -e APP_ROLE=public nextjs-app:local      # curl localhost:3000/api/health
```
