# Imagen de la app Next.js. El pipeline pasa la imagen base publicada por el pipeline 1 (Node 22, usuario node).
# Debe conservar GET /api/health -> 200. Una sola imagen para público, editor y zona privada (APP_ROLE).
ARG BASE_IMAGE

# --- Construcción ---
FROM ${BASE_IMAGE} AS construccion
WORKDIR /app
COPY --chown=node:node package.json package-lock.json ./
# NODE_ENV=production (imagen base) omite devDependencies; el build necesita tailwind y typescript.
RUN npm ci --include=dev --no-audit --no-fund
COPY --chown=node:node . .
RUN npm run build

# --- Ejecución: solo la salida standalone ---
FROM ${BASE_IMAGE}
WORKDIR /app
# Escuchar en todas las interfaces (en ECS, HOSTNAME es el nombre de la tarea).
ENV HOSTNAME=0.0.0.0
COPY --from=construccion --chown=node:node /app/.next/standalone ./
COPY --from=construccion --chown=node:node /app/.next/static ./.next/static

EXPOSE 3000
CMD ["node", "server.js"]
