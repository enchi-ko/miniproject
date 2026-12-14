FROM node:20-slim AS build

ARG SOURCE_COMMIT=unknown

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

COPY . .

# This repo's vite.config.ts hardcodes base: '/miniproject/' for the GitHub Pages
# subpath deploy. Coolify serves this app at its own domain root, so override it here
# rather than touch the GitHub Pages build path.
RUN npx tsc --noEmit && npx vite build --base=/

FROM nginx:alpine

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
HEALTHCHECK CMD wget --no-verbose --tries=1 --spider http://localhost/ || exit 1
CMD ["nginx", "-g", "daemon off;"]
