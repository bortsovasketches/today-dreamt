FROM node:20-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci --production

COPY server.js ./
COPY lib/ ./lib/
COPY public/ ./public/

EXPOSE 8080
ENV PORT=8080

CMD ["node", "server.js"]
