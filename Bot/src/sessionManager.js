import path from "node:path";
import fs from "node:fs";
import { Boom } from "@hapi/boom";
import { makeWASocket, useMultiFileAuthState, DisconnectReason } from "@whiskeysockets/baileys";
import pino from "pino";
import QRCode from "qrcode";
import { config } from "./config.js";
import { atualizarCanal } from "./springClient.js";
import { tratarMensagem } from "./botFlow.js";

const logger = pino({ level: "silent" });

// empresaId (string) -> { sock, status, qrDataUrl, numero }
const sessoes = new Map();

function novoEstado() {
    return { sock: null, status: "DESCONECTADO", qrDataUrl: null, numero: null };
}

export function statusSessao(empresaId) {
    const s = sessoes.get(String(empresaId));
    if (!s) return { status: "DESCONECTADO", qr: null, numero: null };
    return { status: s.status, qr: s.qrDataUrl, numero: s.numero };
}

export async function iniciarSessao(empresaId) {
    const id = String(empresaId);
    const existente = sessoes.get(id);
    if (existente && existente.status !== "DESCONECTADO") {
        return statusSessao(id);
    }

    const estado = novoEstado();
    estado.status = "AGUARDANDO_QR";
    sessoes.set(id, estado);

    const authDir = path.join(config.authDir, id);
    const { state, saveCreds } = await useMultiFileAuthState(authDir);

    const sock = makeWASocket({
        auth: state,
        logger,
        printQRInTerminal: false,
        // O bot so atende paciente no privado -- ignorar grupos aqui evita que o
        // Baileys tente descriptografar aquele volume de spam de grupo (que
        // gerava erros "Bad MAC" e derrubava a sessao repetidamente).
        shouldIgnoreJid: (jid) => jid.endsWith("@g.us"),
    });
    estado.sock = sock;

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
            estado.qrDataUrl = await QRCode.toDataURL(qr);
            estado.status = "AGUARDANDO_QR";
        }

        if (connection === "open") {
            const numero = sock.user?.id?.split(":")[0] ?? null;
            estado.status = "CONECTADO";
            estado.qrDataUrl = null;
            estado.numero = numero;
            console.log(`[sessao ${id}] conectado como ${numero}`);
            try {
                await atualizarCanal(id, {
                    numeroWhatsapp: numero,
                    sessionId: `empresa-${id}`,
                    statusConexao: "CONECTADO",
                });
            } catch (err) {
                console.error(`[sessao ${id}] falha ao notificar Spring:`, err.message);
            }
        }

        if (connection === "close") {
            const motivo = new Boom(lastDisconnect?.error)?.output?.statusCode;
            const deveReconectar = motivo !== DisconnectReason.loggedOut;
            estado.status = "DESCONECTADO";
            console.log(`[sessao ${id}] desconectado (reconectar=${deveReconectar})`);

            if (deveReconectar) {
                iniciarSessao(id);
            } else {
                sessoes.delete(id);
                try {
                    fs.rmSync(authDir, { recursive: true, force: true });
                } catch {}
                try {
                    await atualizarCanal(id, { statusConexao: "DESCONECTADO" });
                } catch (err) {
                    console.error(`[sessao ${id}] falha ao notificar Spring:`, err.message);
                }
            }
        }
    });

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
        if (type !== "notify") return;
        for (const msg of messages) {
            if (msg.key.fromMe || !msg.message) continue;
            try {
                await tratarMensagem(sock, id, msg);
            } catch (err) {
                console.error(`[sessao ${id}] erro ao tratar mensagem:`, err);
            }
        }
    });

    return statusSessao(id);
}

export async function encerrarSessao(empresaId) {
    const id = String(empresaId);
    const s = sessoes.get(id);
    if (s?.sock) {
        try {
            await s.sock.logout();
        } catch {}
    }
    sessoes.delete(id);
    const authDir = path.join(config.authDir, id);
    try {
        fs.rmSync(authDir, { recursive: true, force: true });
    } catch {}
    return { status: "DESCONECTADO" };
}
