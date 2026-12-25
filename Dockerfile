FROM mcr.microsoft.com/playwright:v1.51.1-noble

WORKDIR /app
COPY package.json tsconfig.json playwright.config.ts ./
RUN npm install --no-audit --no-fund

COPY sut ./sut
COPY src ./src
COPY tests ./tests
COPY quality ./quality
COPY fixtures ./fixtures

ENV CI=true
CMD ["npm", "run", "test:all"]
