# NextTrip Bot — Microserviço WhatsApp (Baileys)

Serviço Node.js separado da API Spring. Gerencia **uma sessão Baileys por empresa** (multi-tenant, como descrito na seção 8 do [`SCHEMA_E_ARQUITETURA_NEXTTRIP.md`](../SCHEMA_E_ARQUITETURA_NEXTTRIP.md)).

**Este serviço não é público.** O painel da empresa (frontend) nunca fala com ele diretamente — fala com a API Spring, que faz o proxy (ver [`API.md`](../API.md#2-empresas-tenants--prefeituras-e-clínicas)). Isso mantém o frontend com uma única API pra consumir (com JWT normal, tenant-scoped), e o Node só precisa estar acessível a partir do próprio Spring.

## Rodando

```bash
cd Bot
npm install
cp .env.example .env   # ajustar SPRING_API_URL/WHATSAPP_INTEGRATION_API_KEY se necessário
npm start                # ou: npm run dev (reinicia sozinho ao salvar)
```

Sobe em `http://localhost:3001` (porta configurável via `.env`). Do lado do Spring, `application.yaml` tem `bot.service.url` apontando pra esse endereço (default já é `http://localhost:3001`, sobrescrevível via `BOT_SERVICE_URL`).

## Endpoints (chamados pelo Spring, não pelo frontend)

Todos em `/sessoes/**` exigem o header `X-API-Key` com o **mesmo valor** de `integration.whatsapp.api-key` do Spring — é o `BotClient` do Spring quem manda esse header automaticamente. Sem a chave certa, `401`.

| Método | Rota | Uso |
| :--- | :--- | :--- |
| `GET` | `/ping` | health check (esse não exige chave) |
| `POST` | `/sessoes/:empresaId/iniciar` | inicia (ou reaproveita) a sessão daquela empresa — dispara a geração do QR |
| `GET` | `/sessoes/:empresaId` | `{ status, qr, numero }` |
| `POST` | `/sessoes/:empresaId/encerrar` | logout da sessão (precisa parear de novo depois) |

`status` é um de: `DESCONECTADO` \| `AGUARDANDO_QR` \| `CONECTADO`.

**`qr`** vem pronto como *data URL* (`data:image/png;base64,...`) — o painel só precisa jogar direto num `<img src={qr} />`, sem processar nada.

## Como o painel da empresa usa isso (via Spring)

O frontend chama só a API Spring — nunca a porta 3001 diretamente:

| Método | Rota (na API Spring) | Equivale a |
| :--- | :--- | :--- |
| `POST` | `/api/empresas/{id}/canal-whatsapp/iniciar` | `POST /sessoes/{id}/iniciar` no Bot |
| `GET` | `/api/empresas/{id}/canal-whatsapp/qr` | `GET /sessoes/{id}` no Bot — **fazer polling aqui** a cada ~2-3s |
| `POST` | `/api/empresas/{id}/canal-whatsapp/encerrar` | `POST /sessoes/{id}/encerrar` no Bot |
| `GET` | `/api/empresas/{id}/canal-whatsapp` | registro **durável** (banco) de qual número está pareado — não depende do Bot estar de pé |

Essas quatro exigem JWT normal (`ADMIN_EMPRESA`/`SUPER_ADMIN` da própria empresa) — o Spring aplica o mesmo `TenantGuard` de todo o resto da API.

### Fluxo esperado no painel

1. Usuário clica em "Conectar WhatsApp" → `POST /api/empresas/{id}/canal-whatsapp/iniciar`.
2. Painel entra em polling de `GET /api/empresas/{id}/canal-whatsapp/qr` a cada ~2-3s.
3. Enquanto `status === "AGUARDANDO_QR"`, mostra a imagem do `qr` (ela é trocada pelo Baileys a cada ~20-60s até alguém escanear — o polling já resolve isso sozinho, a imagem nova substitui a antiga).
4. Quando `status === "CONECTADO"`, mostra o `numero` pareado e para o polling.
5. Ao recarregar a página depois de já ter conectado, dá pra confirmar sem reiniciar sessão via `GET /api/empresas/{id}/canal-whatsapp` (registro durável, funciona mesmo se o Bot reiniciar).

Se o Bot estiver fora do ar, o Spring responde `503 Servico de WhatsApp (Bot) indisponivel no momento` em vez de travar.

## Como se conecta com o Spring (regras de negócio)

Este serviço nunca guarda dado de negócio — só a sessão do WhatsApp em si (pasta `auth/{empresaId}/`, **nunca commitada**, contém as chaves de criptografia da sessão). Toda regra de negócio (cadastro de paciente, status, alocação de transporte) vive na API Spring, chamada com o mesmo header `X-API-Key`:

- `GET /api/integration/whatsapp/pacientes/status` — ao receber uma mensagem, resolve quem está falando.
- `POST /api/integration/whatsapp/solicitar-transporte` — comando `TRANSPORTE <destino> <data> <turno>` (fluxo mínimo do bot, ver `src/botFlow.js`).
- `PUT /api/integration/whatsapp/canais/{empresaId}` — chamado automaticamente quando a sessão conecta (grava o número pareado) ou desconecta de vez.

## O que falta (próxima iteração)

- Menu interativo de verdade (botões/listas do WhatsApp) no lugar do comando de texto `TRANSPORTE ...`.
- Rate limit por telefone no próprio bot (hoje só existe o rate limit geral da API Spring).
- Persistir `auth/` em volume durável se for rodar em produção/container (hoje é uma pasta local).
