FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/common-middleware/package.json packages/common-middleware/
COPY packages/common-middleware/tsconfig.json packages/common-middleware/
COPY packages/common-middleware/src/ packages/common-middleware/src/
COPY services/compliance-service/package.json services/compliance-service/
COPY services/compliance-service/tsconfig.json services/compliance-service/

RUN npm install --ignore-scripts --workspace=@idme/common-middleware --workspace=@idme/compliance-service

COPY packages/common-middleware/ packages/common-middleware/
RUN npm run build --workspace=@idme/common-middleware

COPY services/compliance-service/src/ services/compliance-service/src/
RUN npm run build --workspace=@idme/compliance-service

FROM node:20-alpine

WORKDIR /app

ENV NODE_ENV=production

COPY package.json ./
COPY packages/common-middleware/package.json packages/common-middleware/
COPY services/compliance-service/package.json services/compliance-service/

RUN npm install --ignore-scripts --omit=dev --workspace=@idme/common-middleware --workspace=@idme/compliance-service

COPY --from=builder /app/packages/common-middleware/dist/ packages/common-middleware/dist/
COPY --from=builder /app/services/compliance-service/dist/ services/compliance-service/dist/

EXPOSE 3005

USER node

CMD ["node", "services/compliance-service/dist/index.js"]
