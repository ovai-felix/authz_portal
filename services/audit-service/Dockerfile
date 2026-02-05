FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/common-middleware/package.json packages/common-middleware/
COPY packages/common-middleware/tsconfig.json packages/common-middleware/
COPY packages/common-middleware/src/ packages/common-middleware/src/
COPY services/audit-service/package.json services/audit-service/
COPY services/audit-service/tsconfig.json services/audit-service/

RUN npm install --ignore-scripts --workspace=@idme/common-middleware --workspace=@idme/audit-service

COPY packages/common-middleware/ packages/common-middleware/
RUN npm run build --workspace=@idme/common-middleware

COPY services/audit-service/src/ services/audit-service/src/
RUN npm run build --workspace=@idme/audit-service

FROM node:20-alpine

WORKDIR /app

ENV NODE_ENV=production

COPY package.json ./
COPY packages/common-middleware/package.json packages/common-middleware/
COPY services/audit-service/package.json services/audit-service/

RUN npm install --ignore-scripts --omit=dev --workspace=@idme/common-middleware --workspace=@idme/audit-service

COPY --from=builder /app/packages/common-middleware/dist/ packages/common-middleware/dist/
COPY --from=builder /app/services/audit-service/dist/ services/audit-service/dist/

EXPOSE 3003

USER node

CMD ["node", "services/audit-service/dist/index.js"]
