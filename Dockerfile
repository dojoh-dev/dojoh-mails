FROM oven/bun:1.4.2

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --production --frozen-lockfile

COPY src ./src

EXPOSE 3001

CMD ["bun", "run", "src/server.ts"]
