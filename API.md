# NextTrip API — Referência de Endpoints

> API central (Java Spring Boot) do NextTrip. Documenta o que já está implementado até aqui:
> autenticação, onboarding de empresas/motoristas/usuários e cadastro/aprovação de pacientes.
> Para o modelo de dados completo e a arquitetura, ver [SCHEMA_E_ARQUITETURA_NEXTTRIP.md](SCHEMA_E_ARQUITETURA_NEXTTRIP.md).

- **Base URL (dev local):** `http://localhost:8080`
- **Formato:** JSON (`Content-Type: application/json`)
- **Autenticação:** JWT Bearer (`Authorization: Bearer <token>`), dois emissores distintos (ver seção abaixo)

---

## 1. Autenticação

O sistema tem **dois tipos de conta com login separado**, refletindo o modelo multi-tenant/marketplace:

| Ator | Escopo | Endpoint de login |
| :--- | :--- | :--- |
| `usuarios` (staff de uma empresa, ou `SUPER_ADMIN` da plataforma) | tenant-scoped via `empresaId` (exceto `SUPER_ADMIN`) | `POST /api/auth/login` |
| `motoristas` (marketplace universal, sem empresa fixa) | global, próprio login | `POST /api/motoristas/auth/login` |

Ambos retornam o mesmo formato de resposta:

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

`perfil` e `empresaId` vêm `null` para login de motorista (`tipo: "MOTORISTA"`). O JWT carrega `tipo`, `perfil` e `empresaId` como claims — é isso que o filtro de segurança usa para aplicar o isolamento por tenant em cada request.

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
| `POST` | `/api/empresas` | **Público** — autocadastro, entra como `PENDENTE_APROVACAO` |
| `GET` | `/api/empresas` | `SUPER_ADMIN` |
| `GET` | `/api/empresas/{id}` | `SUPER_ADMIN` ou usuário da própria empresa |
| `PATCH` | `/api/empresas/{id}/aprovar` | `SUPER_ADMIN` |
| `PATCH` | `/api/empresas/{id}/suspender` | `SUPER_ADMIN` |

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

`percentualComissaoPlataforma` é definido pela plataforma no cadastro (padrão `20.00`), não pelo tenant. `status` nasce `PENDENTE_APROVACAO`.

```bash
curl -X POST http://localhost:8080/api/empresas \
  -H "Content-Type: application/json" \
  -d '{"nome":"Prefeitura de Feira de Santana","tipo":"PREFEITURA","cnpj":"22333444000199","cidade":"Feira de Santana","estado":"BA","valorPadraoRepasseMotorista":15.00}'
```

---

## 3. Usuários (staff, tenant-scoped)

| Método | Rota | Quem pode |
| :--- | :--- | :--- |
| `POST` | `/api/usuarios` | Usuário autenticado — `ADMIN_EMPRESA`/etc. cria dentro da **própria** empresa; `SUPER_ADMIN` pode informar `empresaId` de qualquer empresa (ou criar outro `SUPER_ADMIN`) |
| `GET` | `/api/usuarios` | Usuário autenticado — lista só da própria empresa; `SUPER_ADMIN` vê todos |
| `GET` | `/api/usuarios/me` | Qualquer usuário autenticado — próprio perfil |

**`UsuarioCreateRequest`:** `nome`, `email`, `senha` (min. 8 chars), `perfil` (`SUPER_ADMIN`\|`ADMIN_EMPRESA`\|`OPERADOR`\|`REGULADOR`), `empresaId` (ignorado se quem chama não for `SUPER_ADMIN` — usa a empresa de quem está logado).

> **Bootstrap:** não existe autocadastro de `usuarios`. O primeiro `ADMIN_EMPRESA` de uma empresa recém-aprovada é criado pelo `SUPER_ADMIN` via este endpoint. O primeiro `SUPER_ADMIN` da plataforma precisa ser inserido direto no banco (`senha_hash` em BCrypt, `empresa_id = NULL`) — não há rota pública para isso, de propósito.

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

Aprovação é **sempre pela plataforma** (`SUPER_ADMIN`), nunca por uma empresa — motorista não pertence a nenhum tenant.

```bash
curl -X POST http://localhost:8080/api/motoristas \
  -H "Content-Type: application/json" \
  -d '{"nome":"Carlos Andrade","email":"carlos.motorista@gmail.com","senha":"senhaforte123","cpf":"12345678901","cnh":"12345678900","cnhCategoria":"D","cnhValidade":"2028-01-01","telefone":"5575999998888","chavePix":"carlos.motorista@gmail.com"}'
```

---

## 5. Pacientes (universal, mas custeado por uma empresa)

| Método | Rota | Quem pode |
| :--- | :--- | :--- |
| `POST` | `/api/pacientes` | **Público** (portal web ou bot do WhatsApp) — entra como `PENDENTE_APROVACAO` |
| `GET` | `/api/pacientes` | Usuário autenticado — só pacientes da própria empresa; `SUPER_ADMIN` vê todos |
| `GET` | `/api/pacientes/{id}` | Usuário da mesma empresa do paciente, ou `SUPER_ADMIN` |
| `PATCH` | `/api/pacientes/{id}/aprovar` | Usuário da mesma empresa do paciente, ou `SUPER_ADMIN` |
| `PATCH` | `/api/pacientes/{id}/rejeitar` | Usuário da mesma empresa do paciente, ou `SUPER_ADMIN` (body opcional `{"motivo": "..."}`) |

**`PacienteCreateRequest`:** `empresaId` (obrigatório — organização escolhida), `nomeCompleto`, `telefoneWhatsapp` (único), `cpf` (11 dígitos, nunca retornado em texto puro), `cartaoSus`, `dataNascimento`, `endereco`, `bairro`, `precisaAcompanhante`/`precisaCadeiraRodas`/`precisaMaca` (bool, opcionais), `observacoesMedicas` (opcional).

**LGPD:** o `cpf` enviado no cadastro nunca volta em nenhuma resposta da API. Internamente é guardado como hash (HMAC-SHA256, para busca/unicidade) e criptografado (AES-256-GCM, para recuperação legítima). A API só expõe `cpfMascarado` (`***.654.321-**`).

```bash
curl -X POST http://localhost:8080/api/pacientes \
  -H "Content-Type: application/json" \
  -d '{"empresaId":2,"nomeCompleto":"Maria da Silva","telefoneWhatsapp":"5575988887777","cpf":"98765432100","cartaoSus":"898001234567890","dataNascimento":"1980-05-10","endereco":"Rua das Flores, 123","bairro":"Centro"}'
```

---

## 6. Isolamento multi-tenant (como funciona por baixo)

Todo endpoint protegido resolve o `AuthenticatedPrincipal` (id, tipo, perfil, empresaId) a partir do JWT e passa por um `TenantGuard` central:

- `requireSuperAdmin` — só `SUPER_ADMIN`.
- `requireSameEmpresaOrSuperAdmin(principal, empresaId)` — usuário só acessa recursos da própria empresa; `SUPER_ADMIN` acessa qualquer uma.
- `requireMotorista` — só token de motorista.

Isso é aplicado nos controllers (`EmpresaController`, `UsuarioController`, `PacienteController`), nunca deixado para o cliente decidir. Testado manualmente: uma `ADMIN_EMPRESA` de uma empresa não enxerga nem consegue aprovar paciente de outra empresa (`403`).

---

## 7. Erros

Erros de negócio usam `ResponseStatusException` e retornam o corpo padrão do Spring Boot:

```json
{ "timestamp": "...", "status": 401, "error": "Unauthorized", "message": "Credenciais invalidas", "path": "/api/auth/login" }
```

| Status | Quando |
| :--- | :--- |
| `400` | validação de payload (`@Valid`) ou enum inválido (`tipo`, `perfil`) |
| `401` | credenciais inválidas no login |
| `403` | conta inativa/bloqueada/não aprovada, ou tentativa de acessar recurso de outra empresa |
| `404` | recurso não encontrado |
| `409` | conflito de unicidade (CNPJ, e-mail, CPF, telefone já cadastrados) |

---

## 8. Ainda não implementado

Endpoints de `viagens`, `atendimentos` (motor de alocação, código de embarque, cobrança/repasse por passageiro), painel do motorista (validar embarque, marcar falta, "meus ganhos"), rate limiting (Bucket4j) e o microserviço Baileys — ver seção "Próximos Passos" do [SCHEMA_E_ARQUITETURA_NEXTTRIP.md](SCHEMA_E_ARQUITETURA_NEXTTRIP.md).
