# Relatório de Testes — NextTrip API (Seção 2: Empresas/Prefeituras)

> Validação manual dos endpoints documentados em [`NextTrip API.txt`](NextTrip%20API.txt), seção 2 (Empresas).
> Executado em **2026-08-22** contra o ambiente em `http://172.31.6.52:8080`.

---

## 1. Ambiente e credenciais usadas

| Item | Valor |
| :--- | :--- |
| Base URL | `http://172.31.6.52:8080` |
| Health check | `GET /ping` → `200 OK` |
| Login usado | `POST /api/auth/login` com `teste@nextrip.com` / `teste1234` |
| Conta retornada | `tipo: USUARIO`, `perfil: ADMIN_EMPRESA`, `empresaId: 6` |

⚠️ A conta de teste é **`ADMIN_EMPRESA`**, não `SUPER_ADMIN`. Isso limita a cobertura dos testes — ver seção 4.

---

## 2. Resultado dos testes

### 2.1 `GET /api/empresas` (listagem — só `SUPER_ADMIN`)

| Cenário | Esperado | Obtido | Status |
| :--- | :--- | :--- | :--- |
| Com token `ADMIN_EMPRESA` | `403` | `403 – "Acao restrita ao super administrador da plataforma"` | ✅ OK |

### 2.2 `GET /api/empresas/{id}`

| Cenário | Esperado | Obtido | Status |
| :--- | :--- | :--- | :--- |
| Própria empresa (`id=6`) | `200` | `200` com dados completos da empresa | ✅ OK |
| Empresa de terceiro (`id=1`) | `403` | `403 – "Sem acesso a recursos de outra empresa"` | ✅ OK |
| ID inexistente (`id=99999`) | `404` (esperado pela seção 10 da doc) | `403 – "Sem acesso a recursos de outra empresa"` | ⚠️ Divergência (ver §3.3) |
| Sem token | `401` | `401 Unauthorized` | ✅ OK |

### 2.3 `PATCH /api/empresas/{id}/aprovar` e `/suspender` (só `SUPER_ADMIN`)

| Cenário | Esperado | Obtido | Status |
| :--- | :--- | :--- | :--- |
| `aprovar` com token `ADMIN_EMPRESA` | `403` | `403 – "Acao restrita ao super administrador da plataforma"` | ✅ OK |
| `suspender` com token `ADMIN_EMPRESA` | `403` | `403 – "Acao restrita ao super administrador da plataforma"` | ✅ OK |
| `aprovar` sem token | `401` | `401 Unauthorized` | ✅ OK |

### 2.4 `POST /api/empresas` (autocadastro público)

| Cenário | Esperado | Obtido | Status |
| :--- | :--- | :--- | :--- |
| Payload **conforme a doc** (sem `adminNome`/`adminEmail`/`adminSenha`) | `201` | `400 – campos adminNome/adminEmail/adminSenha obrigatórios` | ❌ Doc desatualizada (ver §3.1) |
| Payload completo (com os 3 campos acima) | `201` | `201`, empresa criada como `PENDENTE_APROVACAO` + usuário admin junto | ✅ OK (após ajuste) |
| CNPJ duplicado | `409` | `409 – "CNPJ ja cadastrado"` | ✅ OK |
| Campo `nome` faltando | `400` | `400 – campo "nome"` | ✅ OK |
| Campo `cnpj` faltando | `400` | `400 – campo "cnpj"` | ✅ OK |
| `tipo` com valor fora do enum (`HOSPITAL`) | `400` | `400 – "Tipo de empresa invalido: HOSPITAL"` | ✅ OK |
| `valorPadraoRepasseMotorista` negativo | `400` | `400 – "deve ser maior que ou igual a 0.0"` | ✅ OK |
| `adminEmail` já cadastrado | `409` | `409 – "E-mail do administrador ja cadastrado"` | ✅ OK |
| `adminSenha` com menos de 8 caracteres | `400` | `400 – "tamanho deve ser entre 8 e..."` | ✅ OK |
| Corpo JSON malformado | `400` (esperado) | **`500 – "Erro interno inesperado"`** | ❌ Bug (ver §3.2) |

---

## 3. Problemas encontrados

### 3.1 Documentação de `POST /api/empresas` está incompleta (prioridade alta)

A tabela `EmpresaCreateRequest` do `NextTrip API.txt` lista apenas:
`nome`, `tipo`, `cnpj`, `cidade`, `estado`, `emailContato`, `telefoneContato`, `valorPadraoRepasseMotorista`.

Na prática, a API **exige adicionalmente**:
- `adminNome` (string, obrigatório)
- `adminEmail` (string, obrigatório, único)
- `adminSenha` (string, obrigatório, mínimo 8 caracteres)

O endpoint na verdade cria a empresa **e** o primeiro usuário `ADMIN_EMPRESA` dela em uma única chamada — comportamento que faz sentido (resolve o "bootstrap" mencionado na seção 3 da doc), mas não está documentado. Qualquer integração feita seguindo o `.txt` como está vai falhar sempre com `400`.

**Sugestão:** atualizar a tabela `EmpresaCreateRequest` para incluir os três campos, e explicitar no texto que este endpoint cria empresa + admin inicial juntos.

### 3.2 JSON malformado retorna `500` em vez de `400` (prioridade alta)

Enviar um corpo JSON quebrado (chave/colchete faltando) para `POST /api/empresas` resulta em:

```json
{"timestamp":"...","status":500,"message":"Erro interno inesperado","path":"/api/empresas"}
```

O esperado (e o padrão do Spring Boot) seria `400 Bad Request`, já que é um erro de entrada do cliente, não uma falha interna. Isso sugere que não existe um `@ExceptionHandler` para `HttpMessageNotReadableException` (erro de parsing do Jackson) no tratamento global de erros — só existe tratamento para `ResponseStatusException` (ver seção 10 da doc).

**Risco:** em produção, isso pode devolver stacktrace ou mensagem genérica de erro 500 para requisições malformadas, o que é ruim para monitoramento (alarme falso de "erro interno") e pode ser usado para uma tentativa de fingerprint da stack por um atacante.

**Sugestão:** adicionar um handler para `HttpMessageNotReadableException` que devolva `400` com mensagem clara ("corpo da requisição inválido").

### 3.3 `GET /api/empresas/{id}` com ID inexistente retorna `403`, não `404` (prioridade baixa)

Ao consultar um ID que não existe (`99999`), a resposta é `403 – "Sem acesso a recursos de outra empresa"`, igual à resposta para uma empresa que existe mas não pertence ao usuário. A tabela de erros da seção 10 do `.txt` associa `404` a "recurso não encontrado", então tecnicamente o comportamento diverge do que a doc geral promete.

Isso **não é necessariamente um bug** — é um padrão de segurança comum (não revelar se um ID existe ou não para quem não tem acesso a ele). Mas vale um comentário na doc esclarecendo que a checagem de tenant acontece antes da checagem de existência, para não gerar confusão em quem for integrar.

### 3.4 `criadoEm: null` na resposta de criação (cosmético)

Ao criar uma empresa nova via `POST`, o campo `criadoEm` retornado no JSON vem `null`, enquanto em um `GET` de uma empresa já existente esse campo vem preenchido normalmente (ex.: `"2026-08-22T12:32:39"`). Provavelmente o DTO de resposta é montado antes do `criadoEm` ser setado pelo banco/JPA (ex. `@CreationTimestamp` que só reflete após um `flush`/reload da entidade).

**Sugestão:** recarregar a entidade (ou setar o timestamp manualmente antes de montar a resposta) para que o `POST` retorne o mesmo formato completo que o `GET`.

---

## 4. O que não foi testado

A conta de teste fornecida (`teste@nextrip.com`) é `ADMIN_EMPRESA`, não `SUPER_ADMIN`. Por isso **não foi possível validar o caminho feliz** de:

- `GET /api/empresas` (listagem completa de todas as empresas)
- `PATCH /api/empresas/{id}/aprovar`
- `PATCH /api/empresas/{id}/suspender`

Só foi possível confirmar que essas três rotas **bloqueiam corretamente** quem não é `SUPER_ADMIN` (`403`). Para testar o comportamento correto (aprovação/suspensão realmente acontecendo, listagem retornando todas as empresas de todos os tenants), é necessário um token de `SUPER_ADMIN`.

---

## 5. Dados de teste criados no ambiente

Durante os testes, foi criada a seguinte empresa real no ambiente (`http://172.31.6.52:8080`):

| id | nome | cnpj | status |
| :-- | :--- | :--- | :--- |
| 7 | Clinica Teste HexaHack | `11222333000144` | `PENDENTE_APROVACAO` |

Junto com ela, foi criado um usuário `ADMIN_EMPRESA` com e-mail `admin.hexahack@teste.com`.

Se este ambiente for compartilhado ou de homologação/produção, recomenda-se que um `SUPER_ADMIN` remova essa empresa e o usuário associado, ou que se avise para manter caso sirva como dado de smoke-test permanente.

---

## 6. Resumo executivo

| Categoria | Quantidade |
| :--- | :--- |
| Cenários testados | 17 |
| Passaram conforme a doc | 13 |
| Divergências de documentação | 2 (§3.1, §3.3) |
| Bugs de comportamento | 1 (§3.2 — erro 500 em vez de 400) |
| Itens cosméticos | 1 (§3.4) |
| Rotas não testáveis com a conta atual | 3 (requerem `SUPER_ADMIN`) |

**Ação recomendada mais urgente:** corrigir o tratamento de JSON malformado (§3.2) antes de ir para produção, e atualizar a documentação de `POST /api/empresas` (§3.1) para não induzir integrações a erro.
