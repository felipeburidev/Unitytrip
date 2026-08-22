import 'dotenv/config';

export const config = {
    port: Number(process.env.PORT) || 3001,
    springApiUrl: process.env.SPRING_API_URL || 'http://localhost:8080',
    serviceApiKey: process.env.WHATSAPP_INTEGRATION_API_KEY || 'dev-integration-key-TROCAR-EM-PRODUCAO',
    authDir: process.env.AUTH_DIR || './auth',
};
