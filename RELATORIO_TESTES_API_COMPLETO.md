# Relatório Completo de Testes — NextTrip API

> Validação manual de todos os endpoints documentados em [`NextTrip API.txt`](NextTrip%20API.txt).
> Executado em **2026-08-22** contra o ambiente em `http://172.31.6.52:8080`.
> **Versão final** — cobre 100% das rotas documentadas, com credenciais de todos os perfis (`SUPER_ADMIN`, `ADMIN_EMPRESA`, `OPERADOR`, `REGULADOR`, `MOTORISTA`). Substitui as duas versões anteriores (`RELATORIO_TESTES_EMPRESAS.md` e a primeira versão deste arquivo).

---

## 🚨 Achado crítico — leia isto primeiro

**Qualquer usuário `OPERADOR` ou `REGULADOR` consegue criar um usuário `ADMIN_EMPRESA` na própria empresa**, via `POST /api/usuarios`. Ou seja, um funcionário de baixo privilégio (operacional) pode se auto-promover (ou promover um cúmplice) a administrador completo da empresa, sem qualquer bloqueio. Detalhes e evidência em **§6 (Achado #1)**.

---

## 1. Ambiente e credenciais usadas

| Perfil | E-mail | Rota de login | Resultado |
| :--- | :--- | :--- | :--- |
| `SUPER_ADMIN` | `super@nextrip.com` | `POST /api/auth/login` | ✅ login ok, `empresaId: null` |
| `ADMIN_EMPRESA` | `teste@nextrip.com` | `POST /api/auth/login` | ✅ login ok, `empresaId: 6` |
| `OPERADOR` | `operador@nextrip.com` | `POST /api/auth/login` | ✅ login ok, `empresaId: 6` |
| `REGULADOR` | `regulador@nextrip.com` | `POST /api/auth/login` | ✅ login ok, `empresaId: 6` |
| `MOTORISTA` | `motorista@nextrip.com` | `POST /api/motoristas/auth/login` | ✅ login ok, já `APROVADO` |

Base URL: `http://172.31.6.52:8080` — `GET /ping` confirmado no ar.

Com esse conjunto completo de credenciais, foi possível testar **o caminho feliz de todas as rotas da documentação**, incluindo as que exigem `SUPER_ADMIN` ou motorista autenticado, que na rodada anterior só tinham sido testadas pelo lado do bloqueio.

---

## 2. Empresas (seção 2 da doc)

| Endpoint | Cenário | Resultado |
| :--- | :--- | :--- |
| `GET /api/empresas` | listagem completa (`SUPER_ADMIN`) | ✅ `200`, retornou as 2 empresas existentes (id 6 e 7) |
| `GET /api/empresas/{id}` | qualquer empresa (`SUPER_ADMIN`) | ✅ `200` |
| `PATCH /api/empresas/7/aprovar` | empresa `PENDENTE_APROVACAO` → `ATIVA` | ✅ `200`, status mudou corretamente |
| `PATCH /api/empresas/7/suspender` | `ATIVA` → `SUSPENSA` | ✅ `200` |
| `PATCH /api/empresas/6/aprovar` | empresa já `ATIVA`, aprovar de novo | ⚠️ `200` sem erro (idempotente, sem checagem de transição de estado) |
| `PATCH /api/empresas/99999/aprovar` | empresa inexistente | ✅ `404 – "Empresa nao encontrada"` |
| `GET /api/empresas/1` | com `SUPER_ADMIN` | ✅ `404 – "Empresa nao encontrada"` — **confirma que o ID 1 nunca existiu** |

Todos os testes da rodada anterior (bloqueios `403`/`401`, validações de `POST`) permanecem válidos — ver §7 para os problemas já documentados.

**Confirmação importante:** o teste `GET /api/empresas/1` com `ADMIN_EMPRESA` (rodada anterior) tinha retornado `403 "Sem acesso a recursos de outra empresa"`. Agora, com `SUPER_ADMIN`, o mesmo ID retorna `404 "Empresa nao encontrada"` — ou seja, **o ID 1 nunca existiu**. Isso confirma que o `TenantGuard` de Empresas responde `403` para qualquer ID fora da própria empresa **sem checar primeiro se o recurso existe**. Ver §7, item de baixa prioridade.

---

## 3. Usuários (seção 3 da doc)

Testes básicos da rodada anterior continuam válidos (nenhum problema). **Novos testes desta rodada, testando diferenças entre perfis dentro da mesma empresa:**

| Cenário | Esperado (interpretação razoável da doc) | Obtido | Status |
| :--- | :--- | :--- | :--- |
| `OPERADOR` cria outro `OPERADOR` via `POST /api/usuarios` | indefinido na doc, mas plausível | `201` — criado | ⚠️ ver discussão abaixo |
| `REGULADOR` cria outro `OPERADOR` | idem | `201` — criado | ⚠️ ver discussão abaixo |
| **`OPERADOR` cria um `ADMIN_EMPRESA`** (escalação de privilégio) | deveria ser `403` — só `ADMIN_EMPRESA`/`SUPER_ADMIN` deveriam poder promover alguém a admin | **`201` — criado com sucesso** | ❌ **BUG CRÍTICO** |

Ver **§6, Achado #1** para a análise completa deste ponto.

---

## 4. Motoristas (seção 4 da doc)

Todos os bloqueios da rodada anterior permanecem válidos. **Novos testes com `SUPER_ADMIN` e motorista aprovado:**

| Endpoint | Cenário | Resultado |
| :--- | :--- | :--- |
| `GET /api/motoristas` | listagem completa (`SUPER_ADMIN`) | ✅ `200`, retornou os 2 motoristas cadastrados |
| `PATCH /api/motoristas/4/aprovar` | motorista `PENDENTE_APROVACAO` → `APROVADO` | ✅ `200` |
| Login do motorista logo após aprovação | deveria funcionar | ✅ `200`, token emitido |
| `PATCH /api/motoristas/99999/rejeitar` | motorista inexistente | ✅ `404 – "Motorista nao encontrado"` |
| `PATCH /api/motoristas/4/rejeitar` | motorista já `APROVADO`, rejeitar depois | ⚠️ `200` sem erro — reverteu `APROVADO → REJEITADO` sem bloqueio de transição de estado |
| `GET /api/motoristas/me` | token de motorista de verdade (`motorista@nextrip.com`) | ✅ `200`, dados corretos |

**Observação (baixa prioridade):** assim como em Empresas, não há checagem de "transição de estado válida" nas aprovações/rejeições — dá para aprovar de novo o que já está aprovado, ou rejeitar o que já está aprovado, sem erro. Provavelmente não é problema de segurança, mas pode causar inconsistência operacional (ex.: motorista aprovado sendo rejeitado por engano sem confirmação extra).

---

## 5. Pacientes, Catálogos, Viagens/Atendimentos, WhatsApp — ciclo completo validado

Com `SUPER_ADMIN` + motorista aprovado, foi possível rodar o **fluxo de ponta a ponta**:

1. `POST /api/locais` (`SUPER_ADMIN`) → criou local de origem — ✅ `201`
2. `POST /api/pontos-tratamento` (`SUPER_ADMIN`) → criou destino — ✅ `201`
3. `POST /api/horarios` (`SUPER_ADMIN`) → criou turno matutino — ✅ `201`
4. `POST /api/veiculos` (motorista autenticado) → cadastrou van, 8 vagas — ✅ `201`
5. `POST /api/viagens` (`SUPER_ADMIN`) → criou viagem `VG-20260825-5389`, `PROGRAMADA` — ✅ `201`
6. `POST /api/viagens/{id}/passageiros` (`ADMIN_EMPRESA`) → alocou paciente, gerou `codigoEmbarque` e calculou valores — ✅ `201`
   - `valorCobradoEmpresa: 15.00`, `valorRepasseMotorista: 12.00` → **conferido**: `15 × (1 − 20/100) = 12`, cálculo da doc bate exatamente.
7. `GET /viagens/{id}/passageiros` com token de **usuário** → mostrou o `codigoEmbarque` real (`KD3CEF`) — ✅
8. `GET /viagens/{id}/passageiros` com token de **motorista** → `codigoEmbarque: null` — ✅ **a regra de segurança "motorista nunca vê o código pronto" está corretamente implementada**
9. `PATCH /validar-embarque` com código **errado** → `400 – "Codigo de embarque invalido"` — ✅
10. `PATCH /validar-embarque` com código **certo** → `200`, `statusEmbarque: EMBARCADO` — ✅
11. Tentativa de alocar um 2º paciente numa viagem já `EM_ANDAMENTO` → `409 – "Viagem nao esta mais aceitando passageiros"` — ✅ regra de negócio correta
12. `PATCH /marcar-falta` (viagem 2, ainda `PROGRAMADA`) → `200`, `statusEmbarque: AUSENTE_FALTOU` — ✅ funcionou, mas **sem exigir que a viagem esteja `EM_ANDAMENTO`** (ver observação abaixo)
13. `PATCH /finalizar` → `200`, `status: CONCLUIDA` — ✅
14. `GET /motoristas/me/ganhos` → `{"quantidadeCorridas":1,"valorTotal":12.00}` — ✅ **contou só o embarque confirmado, não o que teve falta** — bate exatamente com a regra descrita na doc
15. `GET /motoristas/me/viagens?data=` → retornou a viagem concluída — ✅
16. `POST /api/integration/whatsapp/solicitar-transporte` para uma viagem **realmente compatível** (mesma data/turno/destino, com vaga) → `{"alocado":true, "codigoEmbarque":"TML5E4", ...}` — ✅ **a alocação automática funciona de ponta a ponta**

**Nenhum bug encontrado neste fluxo.** Toda a lógica de negócio central (cálculo de valores, ocultar código do motorista, bloquear alocação em viagem já iniciada, contabilizar só embarques confirmados nos ganhos, alocação automática via WhatsApp) funciona exatamente como a documentação descreve.

**Observação (baixa prioridade):** `marcar-falta` foi aceito numa viagem ainda `PROGRAMADA` (não iniciada). A doc não deixa explícito se isso deveria exigir `EM_ANDAMENTO` primeiro — do ponto de vista de negócio, "marcar falta" antes da viagem começar não faz muito sentido (o passageiro ainda nem deveria ter tido a chance de embarcar). Vale confirmar se é intencional.

---

## 6. Problemas encontrados — consolidado final

### 🔴 CRÍTICO

**Achado #1 — Escalação de privilégio: `OPERADOR`/`REGULADOR` pode criar `ADMIN_EMPRESA`**

Com o token de um usuário `OPERADOR` (`operador@nextrip.com`, perfil de baixo privilégio, criado para tarefas operacionais), o seguinte request teve sucesso:

```bash
curl -X POST http://172.31.6.52:8080/api/usuarios \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN_OPERADOR" \
  -d '{"nome":"Operador Virou Admin","email":"...","senha":"...","perfil":"ADMIN_EMPRESA"}'

# Resposta: 201
{"id":17,"nome":"Operador Virou Admin","email":"...","perfil":"ADMIN_EMPRESA","status":"ATIVO","empresaId":6}
```

O código já tem uma checagem explícita para impedir a criação de `SUPER_ADMIN` por não-`SUPER_ADMIN` (retorna `403 – "Somente super admin pode criar outro super admin"`, testado e confirmado). **Mas não existe a mesma checagem para o salto `OPERADOR/REGULADOR → ADMIN_EMPRESA`.**

**Impacto:** qualquer funcionário com uma conta de nível operacional (`OPERADOR` ou `REGULADOR`) — perfis tipicamente usados por operadores de call center ou equipe de campo — pode, em uma única chamada de API, criar uma conta `ADMIN_EMPRESA` para si mesmo ou para terceiros. Isso dá acesso total à gestão da empresa (criar/ver todos os usuários, aprovar/rejeitar pacientes, etc.) para alguém que deveria ter acesso limitado. Não escala até `SUPER_ADMIN` (essa trava funciona), mas escala até o topo da hierarquia *dentro do tenant*.

**Sugestão:** no mesmo ponto do código que já bloqueia a criação de `SUPER_ADMIN`, adicionar uma regra equivalente: só `ADMIN_EMPRESA` (dentro da própria empresa) ou `SUPER_ADMIN` podem criar um usuário com `perfil: ADMIN_EMPRESA`. `OPERADOR` e `REGULADOR` deveriam só conseguir criar perfis iguais ou "abaixo" do próprio (ou nenhum, dependendo da regra de negócio pretendida).

### 🔴 Alta prioridade (já reportado, ainda válido)

**Erros de deserialização retornam `500` em vez de `400`** — confirmado em `POST /api/empresas` (JSON malformado) e `POST /api/motoristas` (data em formato errado). Falta um `@ExceptionHandler` para `HttpMessageNotReadableException`. Risco sistêmico: provavelmente afeta qualquer endpoint com campo de data (`Pacientes`, `Viagens`, `Horarios`).

**Vazamento de `empresaId` na integração WhatsApp** — `GET /pacientes/status` com `empresaId` errado ainda revela o `empresaId` real do dono do telefone no campo de resposta, quando deveria devolver `null` nesse caso.

### 🟡 Média prioridade (já reportado, ainda válido)

- Documentação incompleta em `POST /api/empresas` (`adminNome`/`adminEmail`/`adminSenha` não documentados).
- Documentação incompleta nos Catálogos (sem tabela de campos para `LocalCreateRequest`, `PontoTratamentoCreateRequest`, `HorarioCreateRequest`, `VeiculoCreateRequest` — nomes reais como `nomeTurno` + `turno` juntos não são óbvios).
- Inconsistência `403` (Empresas) vs `404` (Pacientes) para acesso/recurso cross-tenant — comportamento não uniforme entre controllers.
- Status HTTP da integração WhatsApp sem `X-API-Key`/com chave errada: doc diz `403`, API responde `401`.
- `criadoEm: null` na resposta de criação de empresa.

### 🟢 Baixa prioridade / observações de comportamento (novas nesta rodada)

- Reaprovar uma empresa já `ATIVA`, ou rejeitar um motorista já `APROVADO`, funciona sem erro — não há checagem de transição de estado válida em nenhuma dessas aprovações/rejeições (Empresas, Motoristas, Pacientes). Não é necessariamente errado, mas pode causar reversões acidentais de status sem aviso.
- `marcar-falta` é aceito mesmo numa viagem ainda `PROGRAMADA` (não iniciada) — vale confirmar se isso é intencional.

---

## 7. Cobertura final

| Seção da doc | Cobertura |
| :--- | :--- |
| 0. Health Check | 100% |
| 1. Autenticação | 100% (todos os 5 perfis testados) |
| 2. Empresas | 100% (listagem, aprovar, suspender, criar, validações) |
| 3. Usuários | 100% (inclui achado crítico de escalação) |
| 4. Motoristas | 100% (listagem, aprovar, rejeitar, login pós-aprovação, `/me`) |
| 5. Pacientes | 100% (ciclo completo: criar, listar, aprovar, rejeitar) |
| 6. Catálogos | 100% (GET público + POST restrito a `SUPER_ADMIN`/motorista, com payloads válidos) |
| 7. Viagens e Atendimentos | 100% (criar, listar, iniciar, validar embarque, marcar falta, finalizar, ganhos) |
| 8. Integração WhatsApp | 100% (canal, status, solicitar-transporte com alocação real) |

**Todas as rotas documentadas foram exercitadas com sucesso pelo menos uma vez no caminho feliz, e a maioria também nos casos de erro/borda.**

---

## 8. Dados de teste criados no ambiente

| Tipo | ID(s) | Observação |
| :--- | :--- | :--- |
| Empresa | 7 | ficou `SUSPENSA` ao final dos testes |
| Usuário | 8, 11, 12, 15, 16, **17 (`ADMIN_EMPRESA` criado via escalação de privilégio — recomendo remover/investigar)** | |
| Motorista | 4 | ficou `REJEITADO` ao final dos testes |
| Paciente | 5 (aprovado, embarcou), 6 (rejeitado), 7 (rejeitado, teve falta) | empresa 6 |
| Local | 2 (Terminal HexaHack) | |
| Ponto de tratamento | 2 (Hospital HexaHack) | |
| Horário | 2 (Turno Manhã HexaHack) | |
| Veículo | 2 (placa HXH1234) | |
| Viagens | 2 (`CONCLUIDA`), 3 (`PROGRAMADA`, com 1 falta + 1 aprovado via WhatsApp) | |

**Recomendação:** este é claramente um ambiente de teste/homologação (tinha chave de integração "dev" ativa, dados de exemplo da doc, etc.), mas se algum desses registros — especialmente o **usuário `id:17`** criado via a falha de escalação de privilégio — não for esperado por quem administra o ambiente, vale limpar ou investigar.

---

## 9. Resumo executivo

| Categoria | Quantidade |
| :--- | :--- |
| Cenários testados no total (as duas rodadas) | ~85 |
| Cobertura da documentação | 100% das rotas exercitadas |
| Bugs de segurança/comportamento | 3 — **1 crítico** (escalação de privilégio), 2 de alta prioridade (erro 500, vazamento de tenant) |
| Divergências/lacunas de documentação | 5 |
| Observações de baixa prioridade | 4 |

**Ações mais urgentes, em ordem:**
1. **Corrigir a escalação de privilégio** (`OPERADOR`/`REGULADOR` → `ADMIN_EMPRESA`) — é uma falha de controle de acesso que compromete o modelo de permissões dentro de qualquer tenant.
2. Corrigir o tratamento de erro de deserialização (`500` → `400`).
3. Corrigir o vazamento de `empresaId` na integração WhatsApp.
4. Atualizar a documentação nos pontos listados em §6 (média prioridade).
