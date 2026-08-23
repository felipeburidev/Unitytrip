# NextTrip API — Referência de Endpoints

> API central (Java Spring Boot) do NextTrip. Documenta o que já está implementado até aqui:
> autenticação, onboarding de empresas/motoristas/usuários e cadastro/aprovação de pacientes.
> Para o modelo de dados completo e a arquitetura, ver [SCHEMA_E_ARQUITETURA_NEXTTRIP.md](SCHEMA_E_ARQUITETURA_NEXTTRIP.md).

- **Base URL (dev local):** `http://localhost:8080`
- **Base URL (rede local):** `http://<ip-da-maquina>:8080` (ex.: `http://172.31.6.52:8080`) — para testar de outro computador na mesma rede
- **Formato:** JSON (`Content-Type: application/json`)
- **Autenticação:** JWT Bearer (`Authorization: Bearer <token>`), dois emissores distintos (ver seção abaixo)

---

## 0. Health Check

### `GET /ping`
**Público.** Não requer autenticação — serve para testar se a API está no ar e alcançável (inclusive de outra máquina na rede).

```bash
curl http://localhost:8080/ping
# ou de outro computador na mesma rede:
curl http://172.31.6.52:8080/ping
```

```json
{ "status": "ok", "servico": "nextrip-api", "timestamp": "2026-08-22T14:38:00.79" }
```

---

## 1. Autenticação

O sistema tem **três tipos de conta com login separado**, refletindo o modelo multi-tenant/marketplace:

| Ator | Escopo | Endpoint de login |
| :--- | :--- | :--- |
| `usuarios` (staff de uma empresa, ou `SUPER_ADMIN` da plataforma) | tenant-scoped via `empresaId` (exceto `SUPER_ADMIN`) | `POST /api/auth/login` (com senha) |
| `motoristas` (marketplace universal, sem empresa fixa) | global, próprio login | `POST /api/motoristas/auth/login` (com senha) |
| `pacientes` (custeado por uma empresa) | tenant-scoped via `empresaId` | `POST /api/pacientes/auth/login` (**sem senha** — CPF + data de nascimento, ver seção 5) |

Todos retornam o mesmo formato de resposta:

```json
{
  "token": "eyJhbGciOiJIUzUxMiJ9...",
  "tipo": "USUARIO",
  "id": 3,
  "nome": "Gestora de Transporte",
  "perfil": "ADMIN_EMPRESA",
  "empresaId": 2
}
```

`perfil` só é preenchido para login de usuário — vem `null` para motorista e paciente (`tipo: "MOTORISTA"` / `"PACIENTE"`). `empresaId` vem `null` só para motorista (universal); usuário (exceto `SUPER_ADMIN`) e paciente sempre têm empresa. O JWT carrega `tipo`, `perfil` e `empresaId` como claims — é isso que o filtro de segurança usa para aplicar o isolamento por tenant em cada request.

### `POST /api/auth/login` — login de usuário (staff/empresa)
**Público.**

```json
// Request
{ "email": "gestora@feiradesantana.ba.gov.br", "senha": "senhaforte123" }
```
Erros: `401` credenciais inválidas · `403` usuário inativo/bloqueado.

### `POST /api/motoristas/auth/login` — login de motorista
**Público.**

```json
// Request
{ "email": "carlos.motorista@gmail.com", "senha": "senhaforte123" }
```
Erros: `401` credenciais inválidas · `403` motorista ainda não aprovado pela plataforma.

---

## 2. Empresas (tenants — Prefeituras e Clínicas)

| Método | Rota | Quem pode |
| :--- | :--- | :--- |
| `POST` | `/api/empresas` | **Público** — autocadastro completo (empresa + primeiro usuário `ADMIN_EMPRESA`), entra como `PENDENTE_APROVACAO` |
| `GET` | `/api/empresas/publicas` | **Público** — lista só empresas `ATIVA`, com campos mínimos (`id`, `nome`, `tipo`, `cidade`, `estado` — sem CNPJ/valores). Feito pra popular um dropdown/lista de seleção no cadastro de paciente, sem o usuário precisar digitar o ID |
| `GET` | `/api/empresas` | `SUPER_ADMIN` — listagem completa (todos os status, todos os campos) |
| `GET` | `/api/empresas/{id}` | `SUPER_ADMIN` ou usuário da própria empresa |
| `GET` | `/api/empresas/{id}/canal-whatsapp` | `SUPER_ADMIN` ou usuário da própria empresa — registro **durável** do canal WhatsApp (`DESCONECTADO`\|`AGUARDANDO_QR`\|`CONECTADO`), funciona mesmo com o Bot fora do ar |
| `POST` | `/api/empresas/{id}/canal-whatsapp/iniciar` | `SUPER_ADMIN` ou usuário da própria empresa — inicia o pareamento (proxy pro microserviço Node, ver seção 8) |
| `GET` | `/api/empresas/{id}/canal-whatsapp/qr` | `SUPER_ADMIN` ou usuário da própria empresa — `{ status, qr, numero }` ao vivo; **fazer polling aqui** enquanto pareia |
| `POST` | `/api/empresas/{id}/canal-whatsapp/encerrar` | `SUPER_ADMIN` ou usuário da própria empresa — desconecta a sessão |
| `PATCH` | `/api/empresas/{id}/aprovar` | `SUPER_ADMIN` — válido a partir de `PENDENTE_APROVACAO` **ou** `SUSPENSA` (reativação); `409` em qualquer outro status |
| `PATCH` | `/api/empresas/{id}/suspender` | `SUPER_ADMIN` — válido só a partir de `ATIVA`; `409` em qualquer outro status |

> **`GET /{id}`**: `404` se o ID não existe, `403` se existe mas é de outra empresa — mesmo padrão usado em `Pacientes`/`Motoristas`/`Viagens`/`Atendimentos` (existência checada antes do tenant).

**`EmpresaCreateRequest`:**
| Campo | Tipo | Obrigatório |
| :--- | :--- | :--- |
| `nome` | string | sim |
| `tipo` | `PREFEITURA` \| `CLINICA` | sim |
| `cnpj` | string (único) | sim |
| `cidade` | string | sim |
| `estado` | string (UF) | sim |
| `emailContato` | string | não |
| `telefoneContato` | string | não |
| `valorPadraoRepasseMotorista` | decimal | sim — quanto a empresa paga por passageiro transportado |
| `adminNome` | string | sim — nome do primeiro usuário (`ADMIN_EMPRESA`) dessa empresa |
| `adminEmail` | string (único, formato e-mail) | sim |
| `adminSenha` | string (min. 8 chars) | sim — vai para o `PasswordEncoder` (BCrypt) real, não é armazenada em texto puro |

`percentualComissaoPlataforma` é definido pela plataforma no cadastro (padrão `20.00`), não pelo tenant. `status` da empresa nasce `PENDENTE_APROVACAO` — o usuário admin já é criado com `status: ATIVO` e consegue logar imediatamente (o que ele não consegue fazer ainda, por causa da empresa pendente, é qualquer ação que dependa de outro tenant já aprovado ter interagido com a empresa dele — na prática, dá para logar e já ir preparando cadastros).

```bash
curl -X POST http://localhost:8080/api/empresas \
  -H "Content-Type: application/json" \
  -d '{"nome":"Prefeitura de Feira de Santana","tipo":"PREFEITURA","cnpj":"22333444000199","cidade":"Feira de Santana","estado":"BA","valorPadraoRepasseMotorista":15.00,"adminNome":"Gestora","adminEmail":"gestora@feiradesantana.ba.gov.br","adminSenha":"senhaforte123"}'
```

A resposta traz `usuarioAdminId`/`usuarioAdminEmail` confirmando o login criado (só nesse endpoint — nas demais rotas de empresa esses dois campos vêm `null`, já que uma empresa pode ter vários usuários e não há um "admin único" fixo).

---

## 3. Usuários (staff, tenant-scoped)

| Método | Rota | Quem pode |
| :--- | :--- | :--- |
| `POST` | `/api/usuarios` | Usuário autenticado — `ADMIN_EMPRESA`/etc. cria dentro da **própria** empresa; `SUPER_ADMIN` pode informar `empresaId` de qualquer empresa (ou criar outro `SUPER_ADMIN`) |
| `GET` | `/api/usuarios` | Usuário autenticado — lista só da própria empresa; `SUPER_ADMIN` vê todos |
| `GET` | `/api/usuarios/me` | Qualquer usuário autenticado — próprio perfil |

**`UsuarioCreateRequest`:** `nome`, `email`, `senha` (min. 8 chars), `perfil` (`SUPER_ADMIN`\|`ADMIN_EMPRESA`\|`OPERADOR`\|`REGULADOR`), `empresaId` (ignorado se quem chama não for `SUPER_ADMIN` — usa a empresa de quem está logado).

> **Bootstrap:** este endpoint (`/api/usuarios`) exige autenticação, então serve para uma empresa já existente adicionar mais usuários (`OPERADOR`, `REGULADOR`, outro `ADMIN_EMPRESA`) à própria equipe. O **primeiro** `ADMIN_EMPRESA` de uma empresa é criado junto com ela, no autocadastro de `POST /api/empresas` (seção 2) — não precisa de `SUPER_ADMIN` para isso. O primeiro `SUPER_ADMIN` da plataforma continua sendo exceção: precisa ser inserido direto no banco (`senha_hash` em BCrypt, `empresa_id = NULL`) — não há rota pública para criar um super admin, de propósito.

```bash
curl -X POST http://localhost:8080/api/usuarios \
  -H "Content-Type: application/json" -H "Authorization: Bearer $SUPER_TOKEN" \
  -d '{"nome":"Gestora de Transporte","email":"gestora@feiradesantana.ba.gov.br","senha":"senhaforte123","perfil":"ADMIN_EMPRESA","empresaId":2}'
```

---

## 4. Motoristas (marketplace universal)

| Método | Rota | Quem pode |
| :--- | :--- | :--- |
| `POST` | `/api/motoristas` | **Público** — autocadastro, entra como `PENDENTE_APROVACAO` |
| `GET` | `/api/motoristas` | `SUPER_ADMIN` |
| `GET` | `/api/motoristas/me` | Motorista autenticado — próprio perfil |
| `PATCH` | `/api/motoristas/{id}/aprovar` | `SUPER_ADMIN` |
| `PATCH` | `/api/motoristas/{id}/rejeitar` | `SUPER_ADMIN` |

**`MotoristaCreateRequest`:** `nome`, `email` (único), `senha` (min. 8), `cpf` (11 dígitos), `cnh`, `cnhCategoria`, `cnhValidade` (`YYYY-MM-DD`), `telefone`, `chavePix` (opcional — onde recebe o repasse por corrida).

**`MotoristaResponse`** traz `id`, `nome`, `email`, `telefone`, `cnh`, `cnhCategoria`, `statusAprovacao`, `statusDisponibilidade` e também os dados do veículo vinculado — `veiculoPadraoId`, `veiculoPlaca`, `veiculoModelo`, `veiculoCapacidadePacientes` (todos `null` se o motorista ainda não cadastrou um veículo em `POST /api/veiculos`).

Aprovação é **sempre pela plataforma** (`SUPER_ADMIN`), nunca por uma empresa — motorista não pertence a nenhum tenant.

```bash
curl -X POST http://localhost:8080/api/motoristas \
  -H "Content-Type: application/json" \
  -d '{"nome":"Carlos Andrade","email":"carlos.motorista@gmail.com","senha":"senhaforte123","cpf":"12345678901","cnh":"12345678900","cnhCategoria":"D","cnhValidade":"2028-01-01","telefone":"5575999998888","chavePix":"carlos.motorista@gmail.com"}'
```

### Guia prático pro front: painel do motorista, funcional ponta a ponta

O motorista é uma conta **separada** de `usuario` — login próprio, token próprio, nada de `empresaId`. É esse fluxo completo:

**1. Cadastro e aprovação (antes de existir um painel)**
- `POST /api/motoristas` (público, formulário de autocadastro) → entra como `PENDENTE_APROVACAO`. Não retorna token — o motorista não consegue logar ainda.
- Só o `SUPER_ADMIN` aprova (`PATCH /api/motoristas/{id}/aprovar`), nunca uma empresa — motorista é universal, não pertence a nenhum tenant.
- Tentar logar antes de aprovado dá `403` ("Cadastro de motorista ainda nao aprovado"). O front deve tratar esse erro especificamente com uma mensagem de "seu cadastro está em análise", não como credencial errada.

**2. Login (`POST /api/motoristas/auth/login`, body `{email, senha}`)**
- Mesmo formato de resposta do login de usuário (`LoginResponse`: `token`, `tipo`, `id`, `nome`, `perfil`, `empresaId`), mas `tipo` vem `"MOTORISTA"` e `perfil`/`empresaId` sempre `null` — o front usa o `tipo` do login pra decidir se guarda a sessão como "motorista" ou "usuário" e redirecionar pro painel certo.
- Guarda o token do mesmo jeito (`Authorization: Bearer <token>`) — todas as rotas `/api/motoristas/me*` e `/api/viagens/**` do motorista usam esse token normal.

**3. Sem veículo ainda? Manda pro cadastro de veículo antes do painel**
- `GET /api/motoristas/me` — se `veiculoPadraoId` vier `null`, o motorista não tem veículo e **não pode receber viagens** (o agendamento automático só considera motoristas com veículo). O front deve bloquear a tela principal e mostrar só o formulário de cadastro de veículo até esse campo vir preenchido.
- `POST /api/veiculos` (autenticado como motorista) — body `VeiculoCreateRequest`: `placa` (única), `modelo`, `marca`, `anoFabricacao`, `tipoVeiculo` (`CARRO_PASSEIO`\|`VAN`\|`MICRO_ONIBUS`\|`ONIBUS`\|`AMBULANCIA_ELETIVA`), `capacidadePacientes`, `capacidadeCadeirantes`/`capacidadeMacas` (opcionais, default 0), `possuiArCondicionado`/`possuiAcessibilidade` (opcionais). Cadastrar um veículo novo **substitui automaticamente** o `veiculoPadrao` do motorista — não precisa de uma chamada separada pra "vincular".

**4. Tela principal do painel**
- `GET /api/motoristas/me` pro cabeçalho (nome, veículo, `statusDisponibilidade`).
- `GET /api/motoristas/me/viagens?data=YYYY-MM-DD` — **sem o parâmetro `data`, o backend usa hoje por padrão**. Se o front não deixar o motorista navegar entre dias, ele só vai ver a lista vazia sempre que não houver viagem hoje (não é bug, é o comportamento default). Recomendado: um seletor de data simples, começando em hoje.
- `GET /api/motoristas/me/ganhos` pro card de "ganhos" — `quantidadeCorridas` + `valorTotal` (soma de `valorRepasseMotorista` de tudo que já foi `EMBARCADO` e validado por ele). Sem filtro de período por enquanto, é o total acumulado.

**5. Dentro de uma viagem do dia**
- Botão "Iniciar viagem" → `PATCH /api/viagens/{id}/iniciar`, só habilitado se `status === "PROGRAMADA"` (o backend rejeita com `409` fora disso, e também confere que a viagem é mesmo desse motorista — `403` senão).
- `GET /api/viagens/{id}/passageiros` lista quem embarca — **`codigoEmbarque` sempre vem `null` aqui**, de propósito (o motorista não pode saber o código antes do paciente falar). Não trate isso como campo ausente/erro, é o comportamento esperado pra esse papel.
- Pra cada passageiro, um campo onde o motorista digita o código que o paciente informou verbalmente → `PATCH /api/viagens/{id}/passageiros/{atendimentoId}/validar-embarque` com `{"codigo": "..."}`. Erros: `400` código errado (mostra "código inválido", nunca revela o certo), `409` passageiro não está em status apto pro embarque.
- Botão "Marcar falta" por passageiro → `PATCH .../marcar-falta`, só funciona com a viagem `EM_ANDAMENTO` (ou seja, só depois de "Iniciar viagem" — antes disso o backend responde `409`, já que o motorista nem esteve no ponto de embarque ainda pra constatar ausência).
- Botão "Finalizar viagem" → `PATCH /api/viagens/{id}/finalizar`, muda pra `CONCLUIDA`.

---

## 5. Pacientes (universal, mas custeado por uma empresa)

| Método | Rota | Quem pode |
| :--- | :--- | :--- |
| `POST` | `/api/pacientes` | **Público** (portal web ou bot do WhatsApp) — entra como `PENDENTE_APROVACAO` |
| `POST` | `/api/pacientes/auth/login` | **Público** — login do próprio paciente (ver abaixo) |
| `GET` | `/api/pacientes/me` | Paciente autenticado — próprio cadastro |
| `GET` | `/api/pacientes` | Usuário autenticado — só pacientes da própria empresa; `SUPER_ADMIN` vê todos |
| `GET` | `/api/pacientes/{id}` | Usuário da mesma empresa do paciente, ou `SUPER_ADMIN` |
| `PATCH` | `/api/pacientes/{id}/aprovar` | Usuário da mesma empresa do paciente, ou `SUPER_ADMIN` |
| `PATCH` | `/api/pacientes/{id}/rejeitar` | Usuário da mesma empresa do paciente, ou `SUPER_ADMIN` (body opcional `{"motivo": "..."}`) |

**`PacienteCreateRequest`:** `empresaId` (obrigatório — organização escolhida), `nomeCompleto`, `telefoneWhatsapp` (único), `cpf` (11 dígitos, nunca retornado em texto puro), `cartaoSus`, `dataNascimento`, `endereco`, `bairro`, `precisaAcompanhante`/`precisaCadeiraRodas`/`precisaMaca` (bool, opcionais), `observacoesMedicas` (opcional).

**Login do paciente (`POST /api/pacientes/auth/login`)** não usa senha — é `{"cpf": "12345678901", "dataNascimento": "1990-05-10"}`, o mesmo padrão de portais de cidadão (ex.: gov.br). Retorna o `LoginResponse` de sempre com `tipo: "PACIENTE"` e `empresaId` preenchido (diferente do motorista, que não tem empresa). Erros: `401` se CPF ou data não baterem (mensagem genérica, não revela qual dos dois errou), `403` se o cadastro ainda não estiver `APROVADO`. `GET /api/pacientes/me` com esse token retorna o próprio `PacienteResponse`, igual ao que a equipe da empresa vê.

**`PacienteResponse`** (o que volta em todas as rotas acima) traz todos esses campos de volta — `endereco`, `bairro`, `precisaAcompanhante`, `precisaCadeiraRodas`, `precisaMaca` e `observacoesMedicas` inclusos — mais `id`, `empresaId`, `cpfMascarado`, `cartaoSus`, `dataNascimento` e `statusCadastro`. Só o `cpf` em texto puro nunca volta (ver LGPD abaixo).

**LGPD:** o `cpf` enviado no cadastro nunca volta em nenhuma resposta da API. Internamente é guardado como hash (HMAC-SHA256, para busca/unicidade) e criptografado (AES-256-GCM, para recuperação legítima). A API só expõe `cpfMascarado` (`***.654.321-**`).

```bash
curl -X POST http://localhost:8080/api/pacientes \
  -H "Content-Type: application/json" \
  -d '{"empresaId":2,"nomeCompleto":"Maria da Silva","telefoneWhatsapp":"5575988887777","cpf":"98765432100","cartaoSus":"898001234567890","dataNascimento":"1980-05-10","endereco":"Rua das Flores, 123","bairro":"Centro"}'
```

---

## 6. Catálogos (locais, pontos de tratamento, horários, veículos)

Recursos globais/compartilhados (não são tenant-scoped — ver seção 8 abaixo). Cadastro exige `SUPER_ADMIN`, exceto veículos, cadastrados pelo próprio motorista.

| Método | Rota | Quem pode | Notas |
| :--- | :--- | :--- | :--- |
| `POST` `/GET` | `/api/locais` | `SUPER_ADMIN` cadastra; qualquer autenticado lista | pontos de embarque/origem |
| `POST` `/GET` | `/api/pontos-tratamento` | `SUPER_ADMIN` cadastra; qualquer autenticado lista | destinos de saúde (`tipoUnidade`: `HOSPITAL_GERAL`\|`HEMODIALISE`\|`ONCOLOGIA`\|`POLICLINICA_REGIONAL`\|`REABILITACAO`\|`OUTRO`) |
| `POST` `/GET` | `/api/horarios` | `SUPER_ADMIN` cadastra; qualquer autenticado lista | turnos (`turno`: `MATUTINO`\|`VESPERTINO`\|`NOTURNO`) |
| `POST` `/GET` | `/api/veiculos` | Motorista autenticado cadastra (vira `veiculoPadrao` dele); qualquer autenticado lista | `tipoVeiculo`: `CARRO_PASSEIO`\|`VAN`\|`MICRO_ONIBUS`\|`ONIBUS`\|`AMBULANCIA_ELETIVA` |

**`LocalCreateRequest`:** `nome` (obrigatório), `cidade`/`estado` (obrigatórios), `endereco`/`bairro` (opcionais), `latitude`/`longitude` (decimal, opcionais), `pontoDeEncontroPadrao` (bool, opcional).

**`PontoTratamentoCreateRequest`:** `nome`/`tipoUnidade`/`endereco`/`cidade`/`estado` (obrigatórios), `bairro`/`telefoneContato` (opcionais).

**`HorarioCreateRequest`:** `nomeTurno` (string livre, ex.: `"Manhã"`), `turno` (enum, obrigatório), `horaSaida`/`horaRetornoEstimada` (obrigatórios, formato `HH:mm`).

**`VeiculoCreateRequest`:** `placa`/`modelo`/`marca`/`tipoVeiculo` (obrigatórios), `capacidadePacientes` (obrigatório, inteiro positivo), `anoFabricacao` (opcional), `capacidadeCadeirantes`/`capacidadeMacas` (opcionais, default `0`), `possuiArCondicionado` (opcional, default `true`), `possuiAcessibilidade` (opcional, default `false`).

---

## 7. Viagens e Atendimentos (motor de alocação, código de embarque, cobrança/repasse)

### Viagens

| Método | Rota | Quem pode |
| :--- | :--- | :--- |
| `POST` | `/api/viagens` | `SUPER_ADMIN` — dispatch/logística é função da plataforma, não de uma empresa |
| `GET` | `/api/viagens?data=YYYY-MM-DD` | Qualquer autenticado |
| `GET` | `/api/viagens/{id}` | Qualquer autenticado |
| `PATCH` | `/api/viagens/{id}/iniciar` | Motorista dono da viagem — `PROGRAMADA → EM_ANDAMENTO` |
| `PATCH` | `/api/viagens/{id}/finalizar` | Motorista dono da viagem — `→ CONCLUIDA` |
| `GET` | `/api/motoristas/me/viagens?data=` | Motorista autenticado (default: hoje) |

`ViagemCreateRequest`: `dataViagem`, `horarioId`, `motoristaId`, `veiculoId`, `localOrigemId`, `pontoTratamentoDestinoId`. `vagasTotais` é copiado da capacidade do veículo; `codigoViagem` é gerado (`VG-YYYYMMDD-####`).

### Atendimentos (embarque de um paciente numa viagem)

| Método | Rota | Quem pode |
| :--- | :--- | :--- |
| `POST` | `/api/viagens/{viagemId}/passageiros` | Usuário da mesma empresa do paciente (ou `SUPER_ADMIN`) — aloca o paciente, calcula valores, gera código |
| `GET` | `/api/viagens/{viagemId}/passageiros` | Motorista dono da viagem (**sem o código**, ver abaixo); usuário vê só passageiros da própria empresa; `SUPER_ADMIN` vê todos |
| `PATCH` | `/api/viagens/{viagemId}/passageiros/{atendimentoId}/validar-embarque` | Motorista dono da viagem — body `{"codigo": "..."}` |
| `PATCH` | `/api/viagens/{viagemId}/passageiros/{atendimentoId}/marcar-falta` | Motorista dono da viagem |
| `GET` | `/api/motoristas/me/ganhos` | Motorista autenticado — soma `valorRepasseMotorista` dos embarques confirmados |

**Por segurança, o motorista nunca vê o `codigoEmbarque` pronto** na listagem — ele precisa digitar o código que o paciente informa verbalmente em `/validar-embarque`. Usuários da empresa (que fizeram a alocação, para repassar ao paciente) veem o código normalmente.

**Cálculo de valores** (feito uma vez, no momento da alocação, e congelado no `atendimento` — nunca recalculado depois):
```
valorCobradoEmpresa   = empresa.valorPadraoRepasseMotorista
valorRepasseMotorista = valorCobradoEmpresa × (1 − empresa.percentualComissaoPlataforma / 100)
```

```bash
# Aloca a paciente 2 na viagem 1
curl -X POST http://localhost:8080/api/viagens/1/passageiros \
  -H "Content-Type: application/json" -H "Authorization: Bearer $GESTORA_TOKEN" \
  -d '{"pacienteId":2}'

# Motorista valida o embarque com o codigo que o paciente informou
curl -X PATCH http://localhost:8080/api/viagens/1/passageiros/1/validar-embarque \
  -H "Content-Type: application/json" -H "Authorization: Bearer $MOTORISTA_TOKEN" \
  -d '{"codigo":"SXM7NR"}'
```

### Guia prático pro front: como tratar e criar esses dados

**O que vem em cada `ViagemResponse`** (retornado por `GET /api/viagens`, `GET /api/viagens/{id}` e pelo próprio `POST`):

| Campo | Tipo | Pra que serve na tela |
| :--- | :--- | :--- |
| `id` | number | usar nas rotas de `/passageiros`, `/iniciar`, `/finalizar` |
| `codigoViagem` | string | identificador amigável (`VG-20260825-5389`), só exibição |
| `dataViagem` | `"YYYY-MM-DD"` | agrupar/filtrar a lista por dia |
| `horarioSaida` | `"HH:mm:ss"` | ordenar dentro do dia |
| `motoristaId` / `motoristaNome` | — | exibir sem precisar de outro fetch |
| `veiculoId` / `veiculoPlaca` | — | idem |
| `localOrigemId` | number | ponto de partida (buscar nome em `GET /api/locais` se precisar exibir) |
| `pontoTratamentoDestinoId` / `pontoTratamentoDestinoNome` | — | destino, já vem com nome |
| `vagasTotais` / `vagasOcupadas` | number | barra de ocupação (`vagasOcupadas / vagasTotais`); `vagasOcupadas == vagasTotais` → esconder o botão de alocar passageiro |
| `status` | `PROGRAMADA \| EM_ANDAMENTO \| CONCLUIDA \| CANCELADA` | só `PROGRAMADA` aceita novos passageiros (`POST /passageiros` dá `409` fora disso) |

**O que vem em cada `AtendimentoResponse`** (dentro de `GET /api/viagens/{id}/passageiros`):

| Campo | Tipo | Pra que serve na tela |
| :--- | :--- | :--- |
| `id` | number | usar em `/validar-embarque` e `/marcar-falta` |
| `viagemId` / `pacienteId` / `pacienteNome` | — | exibição |
| `empresaPagadoraId` | number | qual empresa é cobrada por esse passageiro (relevante só pra `SUPER_ADMIN`, que vê passageiros de várias empresas na mesma viagem) |
| `codigoEmbarque` | string ou `null` | **vem `null` quando quem pediu é o motorista** — o painel do motorista não deve tentar mostrar/copiar esse campo, ele literalmente não existe pra esse papel |
| `temAcompanhante` | boolean | — |
| `statusEmbarque` | `AGENDADO \| CONFIRMADO_WPP \| EMBARCADO \| AUSENTE_FALTOU \| CANCELADO_PACIENTE` | cor/badge no card do passageiro |
| `dataHoraEmbarque` | timestamp ou `null` | preenchido só depois do `validar-embarque` |
| `valorCobradoEmpresa` / `valorRepasseMotorista` | decimal | tela financeira (fatura da empresa / ganhos do motorista) |

**Como montar a tela de "Criar viagem" (só aparece pra `SUPER_ADMIN`, ADMIN_EMPRESA não tem essa opção):**

1. Buscar as opções dos 5 selects nas rotas de catálogo (essa tela em si só é exibida pra `SUPER_ADMIN`, mas as rotas de catálogo abaixo aceitam qualquer autenticado — só `GET /api/motoristas` exige `SUPER_ADMIN` especificamente):
   `GET /api/horarios`, `GET /api/motoristas` (filtrar client-side por `statusAprovacao === "APROVADO"`), `GET /api/veiculos` (filtrar por `status === "DISPONIVEL"`), `GET /api/locais`, `GET /api/pontos-tratamento`.
2. Montar o body do `POST /api/viagens` só com os 6 IDs: `{ dataViagem, horarioId, motoristaId, veiculoId, localOrigemId, pontoTratamentoDestinoId }` — `vagasTotais` e `codigoViagem` são calculados pelo backend, não manda esses campos.
3. Erros esperados: `404` se algum ID não existe, `409` se o motorista escolhido ainda não está `APROVADO`.

**Importante — viagens também nascem sozinhas, sem ninguém clicar em "Criar viagem":** quando um paciente pede transporte pelo WhatsApp e não existe viagem compatível, a API tenta montar uma automaticamente com a frota disponível (`AgendamentoAutomaticoService`, seção 8). Essa viagem fica **idêntica** a uma criada manualmente — mesmos campos, sem nenhuma flag de origem — e já aparece na próxima vez que o front chamar `GET /api/viagens`. Ou seja: **a lista de viagens do painel não é "só o que a equipe cadastrou"**; trate `GET /api/viagens` sempre como a fonte da verdade e dê um refresh/poll periódico nela (a cada 30-60s, por exemplo) em vez de confiar só no que o próprio front criou na sessão.

**Como alocar um paciente manualmente numa viagem** (fluxo de atendente/recepção, alternativa ao paciente pedir pelo WhatsApp):

1. `POST /api/viagens/{viagemId}/passageiros` com `{ pacienteId, temAcompanhante?, nomeAcompanhante?, cpfAcompanhante? }`, token de `ADMIN_EMPRESA`/`OPERADOR`/`REGULADOR` — só funciona se o paciente for da **mesma empresa** de quem está logado (`403` senão) e estiver `APROVADO` (`409` senão).
2. A resposta já traz `codigoEmbarque` pronto — é esse código que a recepção repassa ao paciente (por telefone, papel etc.), **nunca** ao motorista.

---

## 8. Integração WhatsApp (Baileys) — API de serviço

O microserviço Baileys (Node.js, separado deste projeto) fala com o Spring por aqui. **Não usa JWT** — usa uma chave de serviço fixa, porque o bot não é `usuario` nem `motorista`.

- **Header obrigatório:** `X-API-Key: <integration.whatsapp.api-key>` (configurado em `application.yaml`, sobrescrevível via `WHATSAPP_INTEGRATION_API_KEY`)
- Requisição sem a chave (ou com a chave errada) em qualquer rota `/api/integration/whatsapp/**` é rejeitada antes de chegar no controller.

| Método | Rota | Função |
| :--- | :--- | :--- |
| `GET` | `/api/integration/whatsapp/canal?numero=<numeroWhatsapp>` | Resolve qual empresa é dona do número que recebeu a mensagem |
| `GET` | `/api/integration/whatsapp/pacientes/status?telefone=&empresaId=` | Status do paciente **nessa empresa especificamente** — ver valores abaixo |
| `GET` | `/api/integration/whatsapp/pontos-tratamento` | Lista `{id, nome, cidade}` dos destinos ativos, para o bot montar o menu de escolha |
| `POST` | `/api/integration/whatsapp/solicitar-transporte` | Tenta alocar o paciente numa viagem compatível (mesma data/destino/turno com vaga); se não achar, **agenda automaticamente** com motorista/veículo/local disponíveis (ver abaixo); só cai numa `SolicitacaoTransporte` pendente se a frota não tiver ninguém livre |
| `PUT` | `/api/integration/whatsapp/canais/{empresaId}` | Chamado pelo microserviço Node quando a sessão pareia/desconecta — grava `numeroWhatsapp`/`sessionId`/`statusConexao`. Primeira chamada de uma empresa exige `numeroWhatsapp` **e** `sessionId` (`409` se faltar); chamadas seguintes podem mandar só o campo que mudou |

Tanto `/pacientes/status` quanto `/solicitar-transporte` toleram o telefone chegar com ou sem o "nono dígito" do celular (`5575999185880` ou `557599185880`) — tentam a variante alternativa antes de dar `NAO_CADASTRADO`, já que o WhatsApp normaliza esse dígito de formas diferentes dependendo da conta.

**`GET /pacientes/status`** retorna um destes em `status`:
- `NAO_CADASTRADO` — bot deve mandar link de pré-cadastro (com `empresaId` já travado no número contatado)
- `CADASTRADO_OUTRA_EMPRESA` — telefone já é paciente de outra empresa; bot deve avisar e não deixar prosseguir
- `PENDENTE_APROVACAO` / `APROVADO` / `REJEITADO` / `BLOQUEADO` — status real do cadastro nessa empresa

**`POST /solicitar-transporte`** — body `SolicitarTransporteRequest`: `telefonePaciente`, `pontoTratamentoDestinoId`, `dataPretendida`, `turnoPretendido`. Resposta:
- `alocado: true` → `codigoEmbarque`, `viagemId`, `dataViagem`, `horarioSaida`, `motoristaNome`, `veiculoPlaca` prontos para a mensagem de confirmação
- `alocado: false` → `solicitacaoId` (entrou na fila, a equipe aloca manualmente depois) e, se achou uma data com vaga nos próximos 14 dias, `dataSugerida` (senão vem `null`) — o bot usa isso pra oferecer a data alternativa ao paciente antes de simplesmente deixá-lo na fila

**Agendamento automático** (`AgendamentoAutomaticoService`): se não existe viagem `PROGRAMADA` com vaga para o destino/data/turno pedidos, o serviço tenta montar uma sozinho antes de desistir — pega o primeiro `Horario` ativo daquele turno, o primeiro motorista `APROVADO`+`DISPONIVEL` com veículo próprio `DISPONIVEL` e sem outra viagem no mesmo dia/horário, e um `Local` ativo (preferindo o marcado como `pontoDeEncontroPadrao`). Só cai na fila de espera manual se a frota realmente não tiver ninguém livre pra esse turno — e, mesmo nesse caso, tenta achar (sem criar nada) a próxima data com vaga dentro de 14 dias pra sugerir no `dataSugerida` da resposta.

```bash
curl -X POST http://localhost:8080/api/integration/whatsapp/solicitar-transporte \
  -H "Content-Type: application/json" -H "X-API-Key: dev-integration-key-TROCAR-EM-PRODUCAO" \
  -d '{"telefonePaciente":"5575988887777","pontoTratamentoDestinoId":1,"dataPretendida":"2026-08-25","turnoPretendido":"MATUTINO"}'
```

### QR code no painel da empresa

O QR de pareamento nasce no microserviço Node ([`Bot/`](Bot/), ver [`Bot/README.md`](Bot/README.md)), mas **o frontend nunca fala com o Bot diretamente** — só com a API Spring, que faz o proxy (rotas `/api/empresas/{id}/canal-whatsapp/**`, seção 2). O Spring chama o Bot internamente com a mesma `X-API-Key`; o Bot rejeita (`401`) qualquer chamada sem essa chave, então não dá pra pular o Spring e bater na porta `3010` de fora.

```
Painel → POST /api/empresas/{id}/canal-whatsapp/iniciar     (JWT normal)
Painel → GET  /api/empresas/{id}/canal-whatsapp/qr           (polling a cada ~2-3s)
              ↳ Spring → Node (X-API-Key) → { status, qr, numero }
```

`qr` já vem como data URL (`data:image/png;base64,...`), pronto pra um `<img src="...">`. Se o Bot estiver fora do ar, o Spring responde `503` em vez de travar o painel.

Quando a sessão conecta, o Node chama o `PUT /api/integration/whatsapp/canais/{empresaId}` acima automaticamente — depois disso, `GET /api/empresas/{id}/canal-whatsapp` confirma o número pareado sem depender do Bot estar de pé (lê do banco).

---

## 9. Isolamento multi-tenant (como funciona por baixo)

Todo endpoint protegido resolve o `AuthenticatedPrincipal` (id, tipo, perfil, empresaId) a partir do JWT e passa por um `TenantGuard` central:

- `requireSuperAdmin` — só `SUPER_ADMIN`.
- `requireSameEmpresaOrSuperAdmin(principal, empresaId)` — usuário só acessa recursos da própria empresa; `SUPER_ADMIN` acessa qualquer uma.
- `requireMotorista` — só token de motorista.

Isso é aplicado em todos os controllers que expõem dado sensível a tenant (`EmpresaController`, `UsuarioController`, `PacienteController`, `AtendimentoController`), nunca deixado para o cliente decidir. Testado manualmente de ponta a ponta: uma `ADMIN_EMPRESA` de uma empresa não enxerga nem consegue aprovar paciente de outra empresa (`403`); o motorista nunca vê o código de embarque pronto; o bot do WhatsApp não consegue alocar transporte para um telefone cadastrado em outra empresa.

---

## 10. Erros

Erros de negócio usam `ResponseStatusException` e retornam o corpo padrão do Spring Boot:

```json
{ "timestamp": "...", "status": 401, "error": "Unauthorized", "message": "Credenciais invalidas", "path": "/api/auth/login" }
```

| Status | Quando |
| :--- | :--- |
| `400` | validação de payload (`@Valid`) ou enum inválido (`tipo`, `perfil`, `turno`...) |
| `401` | credenciais inválidas no login, token JWT ausente/inválido, ou `X-API-Key` ausente/errada na integração WhatsApp |
| `403` | conta inativa/bloqueada/não aprovada, ou tentativa de acessar recurso de outra empresa/viagem (autenticado, mas sem permissão) |
| `404` | recurso não encontrado |
| `409` | conflito de unicidade (CNPJ, e-mail, CPF, placa, telefone já cadastrados) ou de estado — viagem sem vaga, motorista não aprovado, transição de status inválida (ex.: aprovar quem não está `PENDENTE_APROVACAO`, suspender quem não está `ATIVA`, marcar falta com a viagem ainda `PROGRAMADA`) |

---

## 11. Ainda não implementado

Rate limiting (Bucket4j), o microserviço Baileys em si (Node.js — este projeto só expõe a API que ele vai consumir, ver seção 8), frontends web (dashboard da empresa, painel do motorista, portal do paciente) e o job de fechamento periódico de `faturas_empresa`/`repasses_motorista` (hoje "meus ganhos" é uma soma ao vivo, não um lote fechado) — ver seção "Próximos Passos" do [SCHEMA_E_ARQUITETURA_NEXTTRIP.md](SCHEMA_E_ARQUITETURA_NEXTTRIP.md).
