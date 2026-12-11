FROM node:20-alpine

RUN apk add --no-cache curl

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY routes ./routes

EXPOSE 3000

CMD ["node", "src/server.js"]
