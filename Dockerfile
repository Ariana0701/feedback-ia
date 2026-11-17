
# Etapa 1: imagem base
FROM node:22-bookworm-slim AS base

WORKDIR /app

# Etapa 2: instalar dependências
FROM base AS deps

COPY package.json package-lock.json ./

RUN npm ci

# Etapa 3: construir aplicação
FROM base AS builder

COPY --from=deps /app/node_modules ./node_modules

COPY . .

ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build

# Etapa 4: imagem final de produção
FROM base AS runner

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME="0.0.0.0"
ENV PORT=3000

WORKDIR /app

# Usuário sem privilégios administrativos
RUN groupadd --system --gid 1001 nodejs \
    && useradd --system --uid 1001 --gid nodejs nextjs

# Arquivos públicos
COPY --from=builder /app/public ./public

# Aplicação standalone
COPY --from=builder --chown=nextjs:nodejs \
    /app/.next/standalone ./

# Arquivos estáticos do Next.js
COPY --from=builder --chown=nextjs:nodejs \
    /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
