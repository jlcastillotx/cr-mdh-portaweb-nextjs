# cr-mdh-portaweb-nextjs

Frontend Next.js del Portal Gobierno Nacional. Lo construye y despliega su propio pipeline
(`portalweb-<entorno>-nextjs`) con `FROM` de la imagen base `base-node` de `cr-mdh-container-images`.
El backend Drupal vive en `cr-mdh-portaweb-drupal`, con su propio pipeline.

Next.js 16 (App Router, salida *standalone*) con React 19. Una sola imagen sirve los tres sitios según `APP_ROLE`:

| APP_ROLE | Qué muestra | Drupal (DRUPAL_BASE_URL) |
|---|---|---|
| `public` | Portada pública con la estructura de hacienda.go.cr: aviso, menú, banner, trámites y servicios, noticias, "Más detalle" y pie de contacto. Detalle de cada página o noticia en `/node/<nid>` | ALB interno :8080 (solo GET) |
| `editor` | Portal de editores: inicio de sesión (OIDC: Entra ID, luego Gestor de Identidad; modo `desarrollo` solo en dev), el mismo sitio navegable en modo edición, edición de páginas como borrador, flujo Borrador → En revisión → Publicado (`/flujo`) y purga de la CDN al publicar | :8081 + API `portal_editorial` |
| `private` | Página base de la zona privada (Gestor de Identidades pendiente) | :8082 |

Todo el contenido viene de Drupal por JSON:API con `fetch` sin cache (`lib/drupal.js`): página "Inicio" (banner y aviso),
páginas promovidas (trámites), artículos (noticias) y menús `main` y `footer` (módulo `jsonapi_menu_items`). Si Drupal no
responde, la página se muestra igual con un aviso. Identidad visual aproximada en `app/globals.css` (ajustar a la guía de
marca oficial).

| Imagen ECR | Servicios ECS | Puerto | Salud (target group) |
|---|---|---|---|
| `nextjs-app` | `nextjs-public`, `nextjs-editor`, `nextjs-private` (misma imagen, rol en `APP_ROLE`) | 3000 | `GET /api/health` → 200 |

## Cache y publicación

La CDN (CloudFront en dev, Akamai en qa/prod) es la única cache: guarda cada página pública la primera vez que se
pide y la conserva hasta que el portal de editores publica un cambio y purga esas URL (`lib/purga.js`: la página y la
portada). Next.js no guarda nada (`fetch` sin cache).

## Contrato con la infraestructura (no romper)

- La raíz del repositorio es el contexto de construcción (`nextjs_context = "."` en el IaC).
- El `Dockerfile` empieza con `ARG BASE_IMAGE` y `FROM ${BASE_IMAGE}`.
- Necesita `package.json` y `package-lock.json` (el pipeline ejecuta `npm ci`). Corre `lint`, `test` y `test:a11y`
  solo si existen esos scripts; si fallan, no se construye la imagen.
- El escaneo de ECR bloquea imágenes con hallazgos `CRITICAL`.
- Variables: `APP_ROLE` (`public`, `editor`, `private`), `DRUPAL_BASE_URL` (ALB interno :8080 solo lectura,
  :8081 editor, :8082 privado), `PORT`, y como secretos `DRUPAL_*_TOKEN` y `OIDC_CLIENT_SECRET`.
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
