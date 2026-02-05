FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/common-middleware/package.json packages/common-middleware/
COPY packages/common-middleware/tsconfig.json packages/common-middleware/
COPY packages/common-middleware/src/ packages/common-middleware/src/
COPY services/rbac-service/package.json services/rbac-service/
COPY services/rbac-service/tsconfig.json services/rbac-service/

RUN npm install --ignore-scripts --workspace=@idme/common-middleware --workspace=@idme/rbac-service

COPY packages/common-middleware/ packages/common-middleware/
RUN npm run build --workspace=@idme/common-middleware

COPY services/rbac-service/src/ services/rbac-service/src/
RUN npm run build --workspace=@idme/rbac-service

FROM node:20-alpine

WORKDIR /app

ENV NODE_ENV=production

COPY package.json ./
COPY packages/common-middleware/package.json packages/common-middleware/
COPY services/rbac-service/package.json services/rbac-service/

RUN npm install --ignore-scripts --omit=dev --workspace=@idme/common-middleware --workspace=@idme/rbac-service

COPY --from=builder /app/packages/common-middleware/dist/ packages/common-middleware/dist/
COPY --from=builder /app/services/rbac-service/dist/ services/rbac-service/dist/

EXPOSE 3002

USER node

CMD ["node", "services/rbac-service/dist/index.js"]
