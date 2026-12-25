FROM node:22-bookworm-slim

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund && npx playwright install --with-deps chromium

COPY tsconfig.json playwright.config.ts ./
COPY sut ./sut
COPY src ./src
COPY tests ./tests
COPY quality ./quality
COPY fixtures ./fixtures

ENV CI=true
CMD ["sh", "-c", "npx playwright test && npm run typecheck && npm run test:unit && npm run traceability"]
