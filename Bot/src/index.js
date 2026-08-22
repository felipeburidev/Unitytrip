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

// Painel da empresa chama este endpoint pra iniciar o pareamento.
app.post('/sessoes/:empresaId/iniciar', async (req, res) => {
    try {
        const resultado = await iniciarSessao(req.params.empresaId);
        res.json(resultado);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Falha ao iniciar sessao', erro: err.message });
    }
});

// Painel da empresa faz polling neste endpoint (ex.: a cada 2-3s) ate
// status virar "CONECTADO" -- enquanto "AGUARDANDO_QR", o campo "qr" traz
// uma data URL (base64 PNG) pronta pra por direto num <img src="...">.
app.get('/sessoes/:empresaId', (req, res) => {
    res.json(statusSessao(req.params.empresaId));
});

app.post('/sessoes/:empresaId/encerrar', async (req, res) => {
    const resultado = await encerrarSessao(req.params.empresaId);
    res.json(resultado);
});

app.listen(config.port, () => {
    console.log(`NextTrip Bot (Baileys) rodando na porta ${config.port}`);
    console.log(`Spring API: ${config.springApiUrl}`);
});
