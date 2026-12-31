FROM oven/bun:1.4-slim
WORKDIR /usr/src/app

# patches/: arreglos a dependencias (bun patch) que bun install aplica solo
COPY package.json bun.lock ./
COPY patches ./patches
RUN bun install --frozen-lockfile --production

# Bun ejecuta TypeScript directo: no hay paso de compilación ni dist/
COPY src ./src
# Diseños de los botones: el bot los sube a su app al arrancar
COPY assets/emojis ./assets/emojis

CMD ["bun", "src/shards.ts"]
