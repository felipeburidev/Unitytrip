import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { iniciarSessao, statusSessao, encerrarSessao } from './sessionManager.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/ping', (_req, res) => {
    res.json({ status: 'ok', servico: 'nextrip-bot', timestamp: new Date().toISOString() });
});

// Tudo em /sessoes/** so aceita chamadas com a mesma X-API-Key que o Spring
// usa pra chamar este servico (BotClient) -- o frontend nao fala mais
// direto com o Bot, so via proxy no Spring (que ja exige JWT + tenant).
// Sem essa checagem, qualquer um que soubesse a porta conseguia iniciar
// sessao (e ver o QR) de qualquer empresa, sem login nenhum.
function exigirApiKey(req, res, next) {
    if (req.get('X-API-Key') !== config.serviceApiKey) {
        return res.status(401).json({ message: 'X-API-Key ausente ou invalida' });
    }
    next();
}

app.post('/sessoes/:empresaId/iniciar', exigirApiKey, async (req, res) => {
    try {
        const resultado = await iniciarSessao(req.params.empresaId);
        res.json(resultado);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Falha ao iniciar sessao', erro: err.message });
    }
});

app.get('/sessoes/:empresaId', exigirApiKey, (req, res) => {
    res.json(statusSessao(req.params.empresaId));
});

app.post('/sessoes/:empresaId/encerrar', exigirApiKey, async (req, res) => {
    const resultado = await encerrarSessao(req.params.empresaId);
    res.json(resultado);
});

app.listen(config.port, () => {
    console.log(`NextTrip Bot (Baileys) rodando na porta ${config.port}`);
    console.log(`Spring API: ${config.springApiUrl}`);
});
