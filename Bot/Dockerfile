FROM node:20-slim
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY src src

# auth/ guarda as credenciais da sessao do WhatsApp (useMultiFileAuthState) --
# precisa ser um volume persistente, senao todo restart do container exige
# escanear o QR de novo. Ver docker-compose.yml (volume "bot_auth").
VOLUME ["/app/auth"]

EXPOSE 3010
CMD ["node", "src/index.js"]
