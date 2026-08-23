# Build em duas etapas: compila o build estatico (Vite) com Node, serve
# so o resultado (dist/) com Nginx -- a imagem final nao carrega
# node_modules nem toolchain de build.

FROM node:20-slim AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Vite grava variaveis VITE_* no bundle em tempo de BUILD, nao de runtime --
# por isso precisa ser um build arg, nao uma env var do container final.
ARG VITE_API_URL=http://localhost:58080
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginx:alpine AS runtime
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
