import { config } from './config.js';
import { statusPaciente, solicitarTransporte } from './springClient.js';

function extrairTexto(msg) {
    return msg.message?.conversation
        || msg.message?.extendedTextMessage?.text
        || '';
}

function numeroDoRemetente(msg) {
    // JID no formato "5571999998888@s.whatsapp.net"
    return msg.key.remoteJid?.split('@')[0];
}

/**
 * Fluxo minimo do bot: identifica o paciente pelo telefone (ja resolvido
 * para a empresa do canal que recebeu a mensagem), reage conforme o status
 * (nao cadastrado / outra empresa / pendente / aprovado), e para aprovados
 * aceita um comando simples de solicitacao de transporte. Um menu
 * interativo de verdade (botoes/listas do WhatsApp) fica pra proxima
 * iteracao -- aqui e so o suficiente pra exercitar a API ponta a ponta.
 */
export async function tratarMensagem(sock, empresaId, msg) {
    const telefone = numeroDoRemetente(msg);
    const texto = extrairTexto(msg).trim();
    if (!telefone) return;

    const status = await statusPaciente(telefone, empresaId);

    if (status.status === 'NAO_CADASTRADO') {
        await sock.sendMessage(msg.key.remoteJid, {
            text: 'Ola! Nao encontramos seu cadastro. Faca seu pre-cadastro pelo portal: '
                + `${config.portalCadastroUrl}?empresa=${empresaId}&tel=${telefone}`,
        });
        return;
    }

    if (status.status === 'CADASTRADO_OUTRA_EMPRESA') {
        await sock.sendMessage(msg.key.remoteJid, {
            text: 'Este numero de WhatsApp atende outra organizacao. Procure o canal correto para o seu atendimento.',
        });
        return;
    }

    if (status.status === 'PENDENTE_APROVACAO') {
        await sock.sendMessage(msg.key.remoteJid, {
            text: `Ola, ${status.nome}! Seu cadastro ainda esta em analise. Avisamos por aqui assim que for aprovado.`,
        });
        return;
    }

    if (status.status !== 'APROVADO') {
        await sock.sendMessage(msg.key.remoteJid, {
            text: 'Nao foi possivel confirmar seu cadastro no momento. Entre em contato com a equipe.',
        });
        return;
    }

    const partes = texto.split(/\s+/);
    if (partes[0]?.toUpperCase() === 'TRANSPORTE' && partes.length === 4) {
        const [, destinoId, data, turno] = partes;
        try {
            const resultado = await solicitarTransporte({
                telefonePaciente: telefone,
                pontoTratamentoDestinoId: Number(destinoId),
                dataPretendida: data,
                turnoPretendido: turno.toUpperCase(),
            });
            const resposta = resultado.alocado
                ? `Viagem confirmada para ${resultado.dataViagem} as ${resultado.horarioSaida}, com ${resultado.motoristaNome} (${resultado.veiculoPlaca}). Seu codigo de embarque: *${resultado.codigoEmbarque}*. Apresente esse codigo ao motorista.`
                : resultado.mensagem;
            await sock.sendMessage(msg.key.remoteJid, { text: resposta });
        } catch (err) {
            await sock.sendMessage(msg.key.remoteJid, {
                text: 'Nao consegui processar sua solicitacao agora. Tente novamente em instantes.',
            });
        }
        return;
    }

    await sock.sendMessage(msg.key.remoteJid, {
        text: `Ola, ${status.nome}! Para solicitar transporte, envie:\n`
            + 'TRANSPORTE <id do destino> <data AAAA-MM-DD> <turno: MATUTINO|VESPERTINO|NOTURNO>\n\n'
            + 'Exemplo: TRANSPORTE 2 2026-08-28 MATUTINO',
    });
}
