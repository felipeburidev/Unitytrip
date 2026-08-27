import { config } from './config.js';
import { statusPaciente, solicitarTransporte, listarPontosTratamento } from './springClient.js';

const NOMES_TURNO = { MATUTINO: 'Manha', VESPERTINO: 'Tarde', NOTURNO: 'Noite' };
const TTL_CONVERSA_MS = 15 * 60 * 1000;

// telefone -> { etapa, destinos, destinoId, destinoNome, data, turno, atualizadoEm }
const conversas = new Map();

function extrairTexto(msg) {
    return msg.message?.conversation
        || msg.message?.extendedTextMessage?.text
        || '';
}

function numeroDoRemetente(msg) {
    // Contas com LID (Linked Identity) chegam com remoteJid opaco
    // ("261671016738975@lid"), sem relacao com o numero de telefone -- o
    // Baileys expoe o numero real em key.senderPn (ou participantPn em
    // grupos) nesses casos. Em contas sem LID, remoteJid ja e o proprio
    // numero ("5571999998888@s.whatsapp.net").
    const numeroTelefone = msg.key.senderPn || msg.key.participantPn;
    if (numeroTelefone) {
        return numeroTelefone.split('@')[0];
    }
    return msg.key.remoteJid?.split('@')[0];
}

function normalizar(texto) {
    return texto.trim().toLowerCase();
}

function ehCancelamento(texto) {
    return ['cancelar', 'sair', 'parar'].includes(normalizar(texto));
}

function formatarISO(data) {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
}

function formatarBR(dataIso) {
    const [ano, mes, dia] = dataIso.split('-');
    return `${dia}/${mes}/${ano}`;
}

/** Aceita "hoje", "amanha" e datas nos formatos DD/MM ou DD/MM/AAAA. */
function interpretarData(texto) {
    const t = normalizar(texto);
    const hoje = new Date();
    if (t === 'hoje') {
        return formatarISO(hoje);
    }
    if (t === 'amanha' || t === 'amanhã') {
        const amanha = new Date(hoje);
        amanha.setDate(amanha.getDate() + 1);
        return formatarISO(amanha);
    }
    const match = t.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
    if (!match) {
        return null;
    }
    const dia = Number(match[1]);
    const mes = Number(match[2]);
    let ano = match[3] ? Number(match[3]) : hoje.getFullYear();
    if (ano < 100) {
        ano += 2000;
    }
    const data = new Date(ano, mes - 1, dia);
    if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) {
        return null;
    }
    return formatarISO(data);
}

/** Aceita o numero da opcao (1/2/3) ou a palavra (manha/tarde/noite). */
function interpretarTurno(texto) {
    const t = normalizar(texto);
    if (t === '1' || t.startsWith('manh')) return 'MATUTINO';
    if (t === '2' || t.startsWith('tarde')) return 'VESPERTINO';
    if (t === '3' || t.startsWith('noite')) return 'NOTURNO';
    return null;
}

function conversaAtiva(telefone) {
    const estado = conversas.get(telefone);
    if (!estado) {
        return null;
    }
    if (Date.now() - estado.atualizadoEm > TTL_CONVERSA_MS) {
        conversas.delete(telefone);
        return null;
    }
    return estado;
}

function salvarEstado(telefone, estado) {
    estado.atualizadoEm = Date.now();
    conversas.set(telefone, estado);
}

async function enviar(sock, jid, texto) {
    await sock.sendMessage(jid, { text: texto });
}

function mensagemDeConfirmacao(resultado) {
    return resultado.alocado
        ? `Viagem confirmada para ${formatarBR(resultado.dataViagem)} as ${resultado.horarioSaida}, com ${resultado.motoristaNome} (${resultado.veiculoPlaca}).\n\n`
            + `Seu codigo de embarque: *${resultado.codigoEmbarque}*\nApresente esse codigo ao motorista na hora do embarque.`
        : resultado.mensagem;
}

async function solicitarEResponder(sock, jid, telefone, destinoId, data, turno) {
    try {
        const resultado = await solicitarTransporte({
            telefonePaciente: telefone,
            pontoTratamentoDestinoId: destinoId,
            dataPretendida: data,
            turnoPretendido: turno,
        });
        return resultado;
    } catch {
        await enviar(sock, jid, 'Nao consegui processar sua solicitacao agora. Tente novamente em instantes.');
        return null;
    }
}

async function iniciarSolicitacao(sock, jid, telefone) {
    let destinos;
    try {
        destinos = await listarPontosTratamento();
    } catch {
        await enviar(sock, jid, 'Nao consegui consultar as unidades de destino agora. Tente novamente em instantes.');
        return;
    }

    if (destinos.length === 0) {
        await enviar(sock, jid, 'Nao ha nenhuma unidade de destino cadastrada no momento. Entre em contato com a equipe.');
        return;
    }

    if (destinos.length === 1) {
        salvarEstado(telefone, { etapa: 'AGUARDANDO_DATA', destinoId: destinos[0].id, destinoNome: destinos[0].nome });
        await enviar(sock, jid,
            `Vou agendar seu transporte para *${destinos[0].nome}*.\n\n`
            + 'Para qual dia? Responda por exemplo: hoje, amanha ou 25/08.');
        return;
    }

    const lista = destinos.map((d, i) => `${i + 1} - ${d.nome} (${d.cidade})`).join('\n');
    salvarEstado(telefone, { etapa: 'AGUARDANDO_DESTINO', destinos });
    await enviar(sock, jid, `Para qual unidade voce precisa ir?\n\n${lista}`);
}

async function processarEtapa(sock, jid, telefone, texto, estado) {
    if (estado.etapa === 'AGUARDANDO_DESTINO') {
        const indice = Number(normalizar(texto)) - 1;
        const destino = estado.destinos[indice];
        if (!destino) {
            await enviar(sock, jid, `Nao entendi. Digite o numero da unidade, de 1 a ${estado.destinos.length}.`);
            return;
        }
        estado.destinoId = destino.id;
        estado.destinoNome = destino.nome;
        estado.etapa = 'AGUARDANDO_DATA';
        salvarEstado(telefone, estado);
        await enviar(sock, jid, 'Para qual dia? Responda por exemplo: hoje, amanha ou 25/08.');
        return;
    }

    if (estado.etapa === 'AGUARDANDO_DATA') {
        const dataIso = interpretarData(texto);
        if (!dataIso) {
            await enviar(sock, jid, 'Nao entendi a data. Responda por exemplo: hoje, amanha ou 25/08.');
            return;
        }
        estado.data = dataIso;
        estado.etapa = 'AGUARDANDO_TURNO';
        salvarEstado(telefone, estado);
        await enviar(sock, jid, 'Qual periodo?\n\n1 - Manha\n2 - Tarde\n3 - Noite');
        return;
    }

    if (estado.etapa === 'AGUARDANDO_TURNO') {
        const turno = interpretarTurno(texto);
        if (!turno) {
            await enviar(sock, jid, 'Nao entendi. Digite 1 para Manha, 2 para Tarde ou 3 para Noite.');
            return;
        }
        estado.turno = turno;
        estado.etapa = 'AGUARDANDO_CONFIRMACAO';
        salvarEstado(telefone, estado);
        await enviar(sock, jid,
            `Confirma o agendamento?\n\n`
            + `Destino: ${estado.destinoNome}\n`
            + `Data: ${formatarBR(estado.data)}\n`
            + `Periodo: ${NOMES_TURNO[turno]}\n\n`
            + 'Responda SIM para confirmar ou NAO para cancelar.');
        return;
    }

    if (estado.etapa === 'AGUARDANDO_CONFIRMACAO') {
        const escolha = normalizar(texto);
        if (escolha.startsWith('n')) {
            conversas.delete(telefone);
            await enviar(sock, jid, 'Tudo bem, agendamento cancelado. Quando precisar, e so me chamar de novo.');
            return;
        }
        if (!escolha.startsWith('s')) {
            await enviar(sock, jid, 'Responda SIM para confirmar ou NAO para cancelar.');
            return;
        }

        const resultado = await solicitarEResponder(sock, jid, telefone, estado.destinoId, estado.data, estado.turno);
        if (!resultado) {
            conversas.delete(telefone);
            return;
        }

        if (!resultado.alocado && resultado.dataSugerida) {
            salvarEstado(telefone, {
                etapa: 'AGUARDANDO_TROCA_DATA',
                destinoId: estado.destinoId,
                destinoNome: estado.destinoNome,
                turno: estado.turno,
                dataSugerida: resultado.dataSugerida,
            });
            await enviar(sock, jid,
                `Nao ha vaga para ${formatarBR(estado.data)}. Sua solicitacao ja ficou registrada, mas encontrei vaga para `
                + `*${formatarBR(resultado.dataSugerida)}*, mesmo periodo (${NOMES_TURNO[estado.turno]}).\n\n`
                + 'Quer que eu agende para essa nova data? Responda SIM ou NAO.');
            return;
        }

        conversas.delete(telefone);
        await enviar(sock, jid, mensagemDeConfirmacao(resultado));
        return;
    }

    if (estado.etapa === 'AGUARDANDO_TROCA_DATA') {
        const escolha = normalizar(texto);
        if (escolha.startsWith('n')) {
            conversas.delete(telefone);
            await enviar(sock, jid, 'Tudo bem, sua solicitacao original continua registrada e a equipe vai avisar assim que tiver vaga.');
            return;
        }
        if (!escolha.startsWith('s')) {
            await enviar(sock, jid, 'Responda SIM para agendar na nova data ou NAO para manter sua solicitacao na fila.');
            return;
        }

        conversas.delete(telefone);
        const resultado = await solicitarEResponder(sock, jid, telefone, estado.destinoId, estado.dataSugerida, estado.turno);
        if (resultado) {
            await enviar(sock, jid, mensagemDeConfirmacao(resultado));
        }
    }
}

/**
 * Fluxo do bot: identifica o paciente pelo telefone (ja resolvido para a
 * empresa do canal que recebeu a mensagem), reage conforme o status (nao
 * cadastrado / outra empresa / pendente / aprovado) e, para aprovados,
 * conduz uma conversa guiada passo a passo (destino, data, periodo,
 * confirmacao) em vez de exigir um comando com sintaxe fixa -- pensado para
 * ser facil de usar por um paciente sem familiaridade com tecnologia.
 */
export async function tratarMensagem(sock, empresaId, msg) {
    const telefone = numeroDoRemetente(msg);
    const texto = extrairTexto(msg).trim();
    if (!telefone || !texto) return;

    const jid = msg.key.remoteJid;
    const emConversa = conversaAtiva(telefone);

    if (ehCancelamento(texto)) {
        if (emConversa) {
            conversas.delete(telefone);
            await enviar(sock, jid, 'Agendamento cancelado. Quando precisar, e so me chamar de novo.');
        }
        return;
    }

    if (emConversa) {
        await processarEtapa(sock, jid, telefone, texto, emConversa);
        return;
    }

    const status = await statusPaciente(telefone, empresaId);

    if (status.status === 'NAO_CADASTRADO') {
        await enviar(sock, jid,
            'Ola! Nao encontramos seu cadastro. Faca seu pre-cadastro pelo portal: '
            + `${config.portalCadastroUrl}?empresa=${empresaId}&tel=${telefone}`);
        return;
    }

    if (status.status === 'CADASTRADO_OUTRA_EMPRESA') {
        await enviar(sock, jid, 'Este numero de WhatsApp atende outra organizacao. Procure o canal correto para o seu atendimento.');
        return;
    }

    if (status.status === 'PENDENTE_APROVACAO') {
        await enviar(sock, jid, `Ola, ${status.nome}! Seu cadastro ainda esta em analise. Avisamos por aqui assim que for aprovado.`);
        return;
    }

    if (status.status === 'REJEITADO') {
        await enviar(sock, jid, `Ola, ${status.nome}. Seu cadastro nao foi aprovado. Entre em contato com a equipe para mais detalhes.`);
        return;
    }

    if (status.status === 'BLOQUEADO') {
        await enviar(sock, jid, `Ola, ${status.nome}. Seu acesso esta bloqueado no momento. Entre em contato com a equipe para mais detalhes.`);
        return;
    }

    if (status.status !== 'APROVADO') {
        await enviar(sock, jid, 'Nao foi possivel confirmar seu cadastro no momento. Entre em contato com a equipe.');
        return;
    }

    await enviar(sock, jid, `Ola, ${status.nome}! Vou te ajudar a marcar seu transporte.`);
    await iniciarSolicitacao(sock, jid, telefone);
}
