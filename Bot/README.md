# NextTrip Bot — Microserviço WhatsApp (Baileys)

Serviço Node.js separado da API Spring. Gerencia **uma sessão Baileys por empresa** (multi-tenant, como descrito na seção 8 do [`SCHEMA_E_ARQUITETURA_NEXTTRIP.md`](../SCHEMA_E_ARQUITETURA_NEXTTRIP.md)) e expõe os endpoints que o **painel da empresa** usa para parear o WhatsApp via QR code.

## Rodando

```bash
cd Bot
npm install
cp .env.example .env   # ajustar SPRING_API_URL/WHATSAPP_INTEGRATION_API_KEY se necessário
npm start                # ou: npm run dev (reinicia sozinho ao salvar)
```

Sobe em `http://localhost:3001` (porta configurável via `.env`).

## Endpoints (consumidos pelo painel da empresa)

| Método | Rota | Uso |
| :--- | :--- | :--- |
| `GET` | `/ping` | health check |
| `POST` | `/sessoes/:empresaId/iniciar` | inicia (ou reaproveita) a sessão daquela empresa — dispara a geração do QR |
| `GET` | `/sessoes/:empresaId` | `{ status, qr, numero }` — o painel faz **polling** aqui a cada poucos segundos |
| `POST` | `/sessoes/:empresaId/encerrar` | logout da sessão (precisa parear de novo depois) |

`status` é um de: `DESCONECTADO` \| `AGUARDANDO_QR` \| `CONECTADO`.

**`qr`** vem pronto como *data URL* (`data:image/png;base64,...`) — o painel só precisa jogar direto num `<img src={qr} />`, sem processar nada.

### Fluxo esperado no painel da empresa

1. Usuário clica em "Conectar WhatsApp" → chama `POST /sessoes/{empresaId}/iniciar`.
2. Painel entra em polling de `GET /sessoes/{empresaId}` a cada ~2-3s.
3. Enquanto `status === "AGUARDANDO_QR"`, mostra a imagem do `qr` (ela é trocada pelo Baileys a cada ~20-60s até alguém escanear — o polling já resolve isso sozinho, a imagem nova substitui a antiga).
4. Quando `status === "CONECTADO"`, mostra o `numero` pareado e para o polling.
5. Se quiser confirmar de forma independente (ex.: depois de recarregar a página, sem precisar reiniciar sessão), dá pra consultar `GET /api/empresas/{id}/canal-whatsapp` **na API Spring** (JWT normal do `ADMIN_EMPRESA`/`SUPER_ADMIN`) — esse é o registro durável de qual número está pareado com a empresa; quem escreve nele é este serviço, quando a conexão abre.

## Como se conecta com o Spring

Este serviço nunca guarda dado de negócio — só a sessão do WhatsApp em si (pasta `auth/{empresaId}/`, **nunca commitada**, contém as chaves de criptografia da sessão). Toda regra de negócio (cadastro de paciente, status, alocação de transporte) vive na API Spring, chamada com o header `X-API-Key` (mesmo valor de `integration.whatsapp.api-key` no `application.yaml` do Spring — configurar o mesmo valor nos dois lados):

- `GET /api/integration/whatsapp/pacientes/status` — ao receber uma mensagem, resolve quem está falando.
- `POST /api/integration/whatsapp/solicitar-transporte` — comando `TRANSPORTE <destino> <data> <turno>` (fluxo mínimo do bot, ver `src/botFlow.js`).
- `PUT /api/integration/whatsapp/canais/{empresaId}` — chamado automaticamente quando a sessão conecta (grava o número pareado) ou desconecta de vez.

## O que falta (próxima iteração)

- Menu interativo de verdade (botões/listas do WhatsApp) no lugar do comando de texto `TRANSPORTE ...`.
- Rate limit por telefone no próprio bot (hoje só existe o rate limit geral da API Spring).
- Persistir `auth/` em volume durável se for rodar em produção/container (hoje é uma pasta local).
