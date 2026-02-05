FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/common-middleware/package.json packages/common-middleware/
COPY packages/common-middleware/tsconfig.json packages/common-middleware/
COPY packages/common-middleware/src/ packages/common-middleware/src/
COPY services/analytics-service/package.json services/analytics-service/
COPY services/analytics-service/tsconfig.json services/analytics-service/

RUN npm install --ignore-scripts --workspace=@idme/common-middleware --workspace=@idme/analytics-service

COPY packages/common-middleware/ packages/common-middleware/
RUN npm run build --workspace=@idme/common-middleware

COPY services/analytics-service/src/ services/analytics-service/src/
RUN npm run build --workspace=@idme/analytics-service

FROM node:20-alpine

WORKDIR /app

ENV NODE_ENV=production

COPY package.json ./
COPY packages/common-middleware/package.json packages/common-middleware/
COPY services/analytics-service/package.json services/analytics-service/

RUN npm install --ignore-scripts --omit=dev --workspace=@idme/common-middleware --workspace=@idme/analytics-service

COPY --from=builder /app/packages/common-middleware/dist/ packages/common-middleware/dist/
COPY --from=builder /app/services/analytics-service/dist/ services/analytics-service/dist/

EXPOSE 3006

USER node

CMD ["node", "services/analytics-service/dist/index.js"]
