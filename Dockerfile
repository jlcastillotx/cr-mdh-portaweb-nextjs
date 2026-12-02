# Imagen de la app Next.js. El pipeline 2 pasa la imagen base publicada por el pipeline 1.
ARG BASE_IMAGE
FROM ${BASE_IMAGE}

WORKDIR /app
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --chown=node:node server.js ./

EXPOSE 3000
CMD ["node", "server.js"]
