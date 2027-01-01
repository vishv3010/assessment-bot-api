FROM node:24-slim

# Prisma needs OpenSSL to talk to PostgreSQL
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Packages first: Docker reuses this step when only our own code changes
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci --omit=dev

# "generate" only reads the schema, so this placeholder address is never contacted
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npx prisma generate

COPY src ./src
COPY scripts ./scripts
COPY public ./public

ENV NODE_ENV=production
EXPOSE 3000
USER node

# Runs any new migrations, then starts the server
CMD ["npm", "run", "start:prod"]
