# ---------- BUILD ----------
FROM node:26-alpine AS build

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

ARG NUXT_R2_PUBLIC_URL=""
ENV NUXT_R2_PUBLIC_URL=${NUXT_R2_PUBLIC_URL}

# prisma.config.ts требует DATABASE_URL, а .env в образ не попадает.
# generate к базе не подключается, поэтому хватает заглушки на один шаг
ENV DATABASE_URL="postgresql://user:pass@localhost:5432/db"

RUN npm run prisma-generate

RUN npm run build


# ---------- MIGRATE ----------
# одноразовый контейнер: накатывает миграции до старта frontend,
# в runtime-образе prisma CLI нет
FROM build AS migrate

CMD ["npx", "prisma", "migrate", "deploy"]


# ---------- RUNTIME ----------
FROM node:26-alpine AS runtime

WORKDIR /app

COPY --from=build /app/.output ./.output
COPY --from=build /app/generated ./generated

USER node

CMD ["node", ".output/server/index.mjs"]
