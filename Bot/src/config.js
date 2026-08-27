import 'dotenv/config';

export const config = {
    port: Number(process.env.PORT) || 3010,
    springApiUrl: process.env.SPRING_API_URL || 'http://localhost:8080',
    serviceApiKey: process.env.WHATSAPP_INTEGRATION_API_KEY || 'dev-integration-key-TROCAR-EM-PRODUCAO',
    authDir: process.env.AUTH_DIR || './auth',
    portalCadastroUrl: process.env.PORTAL_CADASTRO_URL || "https://sufficient-cindy-jump-oil.trycloudflare.com/",
};
