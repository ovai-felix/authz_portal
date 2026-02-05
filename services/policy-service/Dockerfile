FROM node:20-alpine AS builder

WORKDIR /app

# Copy workspace root for npm workspace resolution
COPY package.json package-lock.json ./
COPY packages/common-middleware/package.json packages/common-middleware/
COPY packages/common-middleware/tsconfig.json packages/common-middleware/
COPY packages/common-middleware/src/ packages/common-middleware/src/
COPY services/policy-service/package.json services/policy-service/
COPY services/policy-service/tsconfig.json services/policy-service/

RUN npm install --ignore-scripts --workspace=@idme/common-middleware --workspace=@idme/policy-service

# Build common-middleware first, then the service
COPY packages/common-middleware/ packages/common-middleware/
RUN npm run build --workspace=@idme/common-middleware

COPY services/policy-service/src/ services/policy-service/src/
RUN npm run build --workspace=@idme/policy-service

FROM node:20-alpine

WORKDIR /app

ENV NODE_ENV=production

COPY package.json ./
COPY packages/common-middleware/package.json packages/common-middleware/
COPY services/policy-service/package.json services/policy-service/

RUN npm install --ignore-scripts --omit=dev --workspace=@idme/common-middleware --workspace=@idme/policy-service

COPY --from=builder /app/packages/common-middleware/dist/ packages/common-middleware/dist/
COPY --from=builder /app/services/policy-service/dist/ services/policy-service/dist/

EXPOSE 3001

USER node

CMD ["node", "services/policy-service/dist/index.js"]
