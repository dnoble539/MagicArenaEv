FROM node:26-alpine AS build
WORKDIR /app
COPY .npmrc package.json package-lock.json ./
# Der Download-Cache von npm bleibt im Arbeitsspeicher, damit er keinen Layer aufbläht.
RUN --mount=type=tmpfs,target=/root/.npm npm ci
COPY index.html tsconfig*.json *.ts ./
COPY public ./public
COPY src ./src
RUN npm run build

FROM nginx/nginx-unprivileged:1.30-alpine
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
