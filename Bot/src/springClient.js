import axios from 'axios';
import { config } from './config.js';

const http = axios.create({
    baseURL: config.springApiUrl,
    headers: { 'X-API-Key': config.serviceApiKey },
    timeout: 10000,
});

export async function statusPaciente(telefone, empresaId) {
    const { data } = await http.get('/api/integration/whatsapp/pacientes/status', {
        params: { telefone, empresaId },
    });
    return data;
}

export async function solicitarTransporte(payload) {
    const { data } = await http.post('/api/integration/whatsapp/solicitar-transporte', payload);
    return data;
}

export async function listarPontosTratamento() {
    const { data } = await http.get('/api/integration/whatsapp/pontos-tratamento');
    return data;
}

export async function atualizarCanal(empresaId, payload) {
    const { data } = await http.put(`/api/integration/whatsapp/canais/${empresaId}`, payload);
    return data;
}
