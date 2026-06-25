# ── Stage 1: build ────────────────────────────────────────────────────────────
FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Baked into the JS bundle at build time.
# Leave VITE_API_BASE_URL as /api so nginx can proxy it.
ARG VITE_API_BASE_URL=/api
ARG VITE_ITEM_IMAGE_BASE_URL=/tally-images
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_ITEM_IMAGE_BASE_URL=$VITE_ITEM_IMAGE_BASE_URL

RUN npm run build

# ── Stage 2: serve ────────────────────────────────────────────────────────────
FROM nginx:1.27-alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf.template

# Override these at runtime with -e or docker-compose environment:
ENV BACKEND_URL=http://192.168.1.9:8000
ENV TALLY_URL=http://192.168.2.135

EXPOSE 80

# envsubst only replaces $BACKEND_URL and $TALLY_URL;
# nginx's own $uri/$host/etc. are left untouched.
CMD ["/bin/sh", "-c", \
  "envsubst '$BACKEND_URL $TALLY_URL' \
   < /etc/nginx/nginx.conf.template \
   > /etc/nginx/conf.d/default.conf \
   && nginx -g 'daemon off;'"]
