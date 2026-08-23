# 🚑 NextTrip Claude (`nextrip_claude`) — Arquitetura de Sistema e Schema do Banco de Dados

> **Autoria:** Claude (Anthropic) — Documento de Engenharia e Especificação Técnica
> **Versão:** 2.0.0 | **Database:** `nextrip_claude` (MySQL 8+)
> **Sistema Integrado de Gestão Inteligente do Transporte Sanitário Eletivo (TFD / SUS)**
> **Modelo:** Marketplace multi-tenant estilo "Uber" — motorista ganha por passageiro transportado, custeado por Prefeituras e/ou Clínicas
> **Backend:** Java 21 + Spring Boot 3/4 + Spring Security (JWT) + Hibernate/JPA + MySQL
> **Mensageria & Automação:** WhatsApp Bot via `@whiskeysockets/baileys` (Node.js)
> **Frontend:** Dashboard da Empresa (Regulação) + Painel Mobile-First do Motorista + Portal do Paciente (100% Web)
> **Conformidade:** LGPD (Criptografia AES-256, SHA-256, Trilha de Auditoria) + Rate Limiting Multi-Camadas + Isolamento Multi-tenant

---

## 1. Visão Geral da Arquitetura do Sistema

```mermaid
flowchart TD
    subgraph Tenants["🏢 Empresas (Pagadoras / Tenants)"]
        EMP1["Prefeitura Municipal A"]
        EMP2["Clínica Particular B"]
        EMP3["Prefeitura Municipal C"]
    end

    subgraph Pacientes_Interface["👤 Pacientes (Universais)"]
        WPP["💬 WhatsApp — 1 número Baileys por empresa"]
        WEB_CAD["🌐 Portal Web — escolhe Prefeitura ou Clínica no cadastro"]
    end

    subgraph Backend_Spring["☕ API Central (Java Spring Boot)"]
        SECURITY["Spring Security + JWT + BCrypt + Filtro de Isolamento por empresa_id"]
        RATE_LIMIT_API["Rate Limiting (IP + Usuário + Paciente)"]

        subgraph Services["Regras de Negócio"]
            AGENDADOR_SVC["Motor de Alocação (pool universal de motoristas/veículos)"]
            CODIGO_SVC["Gerador/Validador de Código de Embarque"]
            BILLING_SVC["Motor de Cobrança e Repasse (por passageiro)"]
        end
    end

    subgraph Marketplace["🚐 Camada Compartilhada (sem empresa fixa)"]
        MOTORISTAS["Motoristas — cadastro e login próprios"]
        VEICULOS["Veículos dos motoristas"]
        VIAGEM["Viagens — podem agrupar pacientes de empresas diferentes"]
    end

    subgraph Database_MySQL["🗄️ MySQL — nextrip_claude"]
        DB_TABLES[("Tabelas tenant-scoped + tabelas globais")]
    end

    EMP1 & EMP2 & EMP3 -->|"cadastram-se, definem preço e recebem seu próprio nº de WhatsApp"| Backend_Spring
    WPP -->|"nº contatado já identifica a empresa"| Backend_Spring
    WEB_CAD -->|"paciente escolhe 1 empresa manualmente"| Backend_Spring
    Backend_Spring --> AGENDADOR_SVC
    AGENDADOR_SVC --> MOTORISTAS & VEICULOS --> VIAGEM
    VIAGEM -->|"1 registro por paciente embarcado (atendimento)"| BILLING_SVC
    BILLING_SVC -->|"cobra"| Tenants
    BILLING_SVC -->|"repassa"| MOTORISTAS
    Services --> DB_TABLES
```

---

## 2. Modelo Multi-tenant: Atores e Fronteiras de Isolamento

Este é o ponto que decide se o sistema "fura" ou não. A regra é separar tudo em **duas camadas**:

### 2.1. Camada Tenant-scoped (isolada por `empresa_id`)

Tabelas onde **cada empresa só pode ver e mexer no que é seu**:

- `empresas` — a própria tabela de tenants (Prefeituras e Clínicas).
- `usuarios` — cada usuário do sistema pertence a **uma única** empresa (`empresa_id` obrigatório), exceto o perfil `SUPER_ADMIN` (equipe da própria NextTrip, `empresa_id = NULL`, enxerga tudo).
- `pacientes` — cada paciente escolhe **uma** empresa no cadastro (`empresa_id`), que é quem paga suas corridas. Aprovação de cadastro só pode ser feita por um `usuario` da mesma empresa do paciente.
- `faturas_empresa` — extrato de cobrança, obviamente por empresa.
- `whatsapp_canais_empresa` — cada empresa tem seu **próprio número de WhatsApp** (própria instância/sessão Baileys). Isso não é só isolamento de dado: é o próprio ponto de entrada do paciente, e resolve sozinho a pergunta "de qual empresa é esse paciente?" (ver seção 8).
- Tudo que pendura em `paciente_id` (patologias do paciente, tratamentos, arquivos, consentimento LGPD, solicitações de transporte) **herda a empresa transitivamente** através do paciente — não precisa duplicar `empresa_id` nessas tabelas.

### 2.2. Camada Compartilhada / Marketplace (global, sem `empresa_id`)

Tabelas que são **recurso comum de todas as empresas ao mesmo tempo** — exatamente como um motorista de Uber não pertence a nenhum passageiro:

- `motoristas` — cadastro e login próprios, aprovados pela plataforma (`SUPER_ADMIN`), nunca por uma empresa específica.
- `veiculos` — pertencem ao motorista, não a uma empresa.
- `locais`, `pontos_tratamento`, `patologias`, `horarios` — catálogos operacionais (um hospital é o mesmo hospital para todas as empresas).
- `viagens` — uma van pode transportar, na mesma corrida, um paciente da Prefeitura A e um paciente da Clínica B, desde que o destino/horário sejam compatíveis. **Viagem não tem dono (empresa).**
- `repasses_motorista` — pagamento do motorista, agregado por motorista, não por empresa.

### 2.3. O ponto de junção: `atendimentos`

Cada linha de `atendimentos` representa **1 paciente embarcado em 1 viagem**, e é exatamente aqui que o dinheiro atravessa a fronteira entre as duas camadas:

- `empresa_pagadora_id` → de qual empresa vem o dinheiro dessa corrida específica.
- `valor_cobrado_empresa` → quanto essa empresa deve pela corrida desse paciente.
- `valor_repasse_motorista` → quanto o motorista ganha por ter transportado esse paciente.

Uma `viagem` com 6 pacientes pode gerar 6 linhas de `atendimentos`, cada uma cobrando de uma empresa diferente e todas somando no repasse do mesmo motorista — o motorista não sabe nem precisa saber de tenant, só sabe que carregou 6 passageiros e vai receber por cada um.

### 2.4. Regras para não abrir furo

1. **Filtro central, não manual**: toda consulta feita por um `usuario` (perfil ≠ `SUPER_ADMIN`) passa por um filtro único (interceptor/aspect no Spring, ex.: `@PreAuthorize` + `empresa_id` extraído do JWT) que injeta `WHERE empresa_id = :empresaDoTokenLogado`. Nunca espalhar esse filtro manualmente em cada controller — é assim que um endpoint novo esquece o filtro e vaza dado de outra empresa.
2. **Motorista nunca é filtrado por empresa** — ele é global por definição do negócio.
3. **`codigo_embarque` é validado sempre no escopo da viagem específica** (`UNIQUE(viagem_id, paciente_id)` + índice em `codigo_embarque`), então não importa a mistura de empresas dentro de uma van: o motorista só confirma quem realmente está ali.
4. **`empresa_pagadora_id` em `atendimentos` é um snapshot, nunca um JOIN ao vivo** com `pacientes.empresa_id`. Se o paciente trocar de empresa no futuro, corridas já realizadas não podem "mudar de dono" — senão a fatura de uma empresa muda retroativamente por uma ação que não tem nada a ver com ela.
5. **`aprovado_por_usuario_id`** em `pacientes` deve pertencer à mesma `empresa_id` do paciente (checado na aplicação — CHECK constraint entre duas tabelas não é suportado nativamente pelo MySQL, então essa regra vai no service layer + teste automatizado).

---

## 3. Modelo de Negócio: Marketplace de Pagamento por Corrida

Isso substitui o modelo antigo (licenciamento fixo) por um modelo transacional:

1. **Empresa se cadastra** (Prefeitura ou Clínica) e define `valor_padrao_repasse_motorista` (quanto paga por passageiro transportado) — a plataforma aplica um `percentual_comissao_plataforma` por cima para chegar no `valor_cobrado_empresa`.
2. **A cada embarque confirmado**, o sistema grava em `atendimentos` o valor a cobrar da empresa e o valor a repassar ao motorista daquela corrida específica (valores **congelados** no momento do embarque, não recalculados depois).
3. **Fechamento periódico** (ex.: semanal):
   - `faturas_empresa` agrupa todos os `atendimentos` de uma empresa no período → gera cobrança.
   - `repasses_motorista` agrupa todos os `atendimentos` de um motorista no período → gera pagamento via `chave_pix`.
4. A plataforma **fica com a diferença** entre o que cobra da empresa e o que repassa ao motorista — essa é a receita da NextTrip no novo modelo (substitui/complementa o antigo "Implantação + Licenciamento + Suporte" do pitch original).

> Vale alinhar com o time se o modelo de licenciamento do pitch original é mantido em paralelo (ex.: mensalidade fixa + comissão por corrida) ou totalmente substituído pela comissão — isso é decisão de negócio, não técnica, e não bloqueia a construção do schema.

---

## 4. Fluxo Operacional Ponta a Ponta

### 4.1. Contato Inicial via WhatsApp e Cadastro
1. Paciente manda mensagem para o **número de WhatsApp daquela empresa específica** (cada Prefeitura/Clínica tem o seu, via `whatsapp_canais_empresa`) — o próprio número contatado já resolve a `empresa_id`, o bot não precisa perguntar.
2. O webhook do Baileys informa ao Spring, junto com o telefone do paciente, o `session_id`/`numero_whatsapp` que recebeu a mensagem: `GET /api/integration/whatsapp/paciente-por-telefone/{telefone}?canal={numero_whatsapp}`.
   - **Não cadastrado**: bot envia link de pré-cadastro **com a empresa já pré-preenchida e travada** (veio do número contatado). Cadastro entra `PENDENTE_APROVACAO`, e só um `usuario` **daquela empresa** pode aprovar.
   - **Cadastrado e aprovado nessa mesma empresa**: bot saúda pelo nome e segue o fluxo normalmente.
   - **Cadastrado, porém em OUTRA empresa** (ex.: telefone já é paciente da Clínica B e escreveu para o número da Prefeitura A): bot informa que aquele número de WhatsApp atende outra organização e orienta a procurar o canal correto — evita que uma corrida seja cobrada/associada à empresa errada.
   - O Portal Web de auto-cadastro continua existindo como canal alternativo (ex.: paciente sem WhatsApp de nenhuma empresa salvo, ou preenchendo por outra pessoa) — nesse caso a empresa é escolhida manualmente.

### 4.2. Agendamento e Alocação
1. Bot oferece opções (tratamento recorrente já cadastrado, ou solicitação avulsa).
2. O motor de alocação busca, no **pool universal de motoristas/veículos**, uma viagem compatível (destino + horário + vaga), **sem filtrar por empresa** — só olha capacidade e rota.
3. Ao alocar, grava `atendimentos` com `empresa_pagadora_id` = empresa do paciente, calcula `valor_cobrado_empresa`/`valor_repasse_motorista` a partir da tabela de preços da empresa, e gera o `codigo_embarque`.
4. WhatsApp envia o comprovante com data, motorista, placa e código.

### 4.3. Dia da Viagem — Embarque
1. Motorista abre o painel (ver seção 9), vê a lista de passageiros do dia — **de qualquer empresa**, misturados na mesma viagem se for o caso.
2. Paciente informa o código, motorista valida → `EMBARCADO` + timestamp.
3. Falta → `AUSENTE_FALTOU`.

---

## 5. Segurança, LGPD e Rate Limiting

### 5.1. Conformidade com a LGPD (Lei nº 13.709/2018)
1. **CPF (dupla camada)**: `cpf_hash_sha256` (SHA-256 com salt, indexado, unicidade) + `cpf_encrypted` (AES-256-GCM, recuperável para emissão de guias oficiais) + `cpf_mascarado` para exibição.
2. **Senhas** (usuários, motoristas): **BCrypt** (fator de custo 12).
3. **JWT** assinado (HMAC-SHA512/RSA), expiração curta + refresh token. Claims incluem `perfil` e `empresa_id` (quando aplicável) para o filtro de isolamento da seção 2.4.
4. **Trilha de auditoria** (`auditoria_acessos_lgpd`): todo acesso a dado sensível de paciente é logado com `usuario_id`, IP e timestamp — como `usuario` já carrega `empresa_id`, a auditoria fica automaticamente rastreável por tenant via JOIN.
5. **Consentimento explícito** por paciente (`termos_consentimento_lgpd`), vinculado à empresa escolhida como controladora dos dados daquele paciente.

### 5.2. Rate Limiting Multi-Camadas
1. **Por IP** — proteção de rotas públicas (login, cadastro).
2. **Por usuário autenticado** — previne scraping/sobrecarga dentro de uma empresa.
3. **Por paciente/telefone (WhatsApp)** — anti-flood no bot, independente de empresa.

---

## 6. Diagrama Entidade-Relacionamento (DER)

```mermaid
erDiagram
    EMPRESAS ||--o{ USUARIOS : "emprega (exceto SUPER_ADMIN)"
    EMPRESAS ||--o{ PACIENTES : "custeia"
    EMPRESAS ||--o{ FATURAS_EMPRESA : "recebe"
    EMPRESAS ||--o{ ATENDIMENTOS : "paga (empresa_pagadora)"
    EMPRESAS ||--o| WHATSAPP_CANAIS_EMPRESA : "possui número próprio"

    USUARIOS ||--o{ AUDITORIA_LGPD : "executa"
    USUARIOS ||--o| PACIENTES : "aprova cadastro"
    USUARIOS ||--o| MOTORISTAS : "aprova cadastro (SUPER_ADMIN)"

    MOTORISTAS ||--o{ VIAGENS : "conduz"
    MOTORISTAS ||--o| VEICULOS : "possui (veículo padrão)"
    MOTORISTAS ||--o{ REPASSES_MOTORISTA : "recebe"
    MOTORISTAS ||--o{ ATENDIMENTOS : "valida embarque"

    VEICULOS ||--o{ VIAGENS : "alocado em"
    HORARIOS ||--o{ VIAGENS : "define turno"
    LOCAIS ||--o{ VIAGENS : "ponto de partida"
    PONTOS_TRATAMENTO ||--o{ VIAGENS : "destino final"

    PACIENTES ||--o{ PACIENTES_PATOLOGIAS : "possui"
    PATOLOGIAS ||--o{ PACIENTES_PATOLOGIAS : "classifica"
    PACIENTES ||--o{ TRATAMENTOS_PACIENTES : "realiza"
    PONTOS_TRATAMENTO ||--o{ TRATAMENTOS_PACIENTES : "sedia"
    PACIENTES ||--o{ ARQUIVOS_PACIENTES : "possui"
    PACIENTES ||--o{ TERMOS_CONSENTIMENTO_LGPD : "assina"
    PACIENTES ||--o{ SOLICITACOES_TRANSPORTE : "solicita"
    PONTOS_TRATAMENTO ||--o{ SOLICITACOES_TRANSPORTE : "destino solicitado"

    VIAGENS ||--o{ ATENDIMENTOS : "transporta (multi-empresa)"
    PACIENTES ||--o{ ATENDIMENTOS : "embarca em"
    SOLICITACOES_TRANSPORTE ||--o| ATENDIMENTOS : "resulta em"

    FATURAS_EMPRESA ||--o{ ATENDIMENTOS : "consolida cobrança"
    REPASSES_MOTORISTA ||--o{ ATENDIMENTOS : "consolida pagamento"
```

---

## 7. Dicionário de Dados & Script SQL Completo (MySQL 8+)

```sql
-- =========================================================================
-- BANCO DE DADOS CENTRAL: NextTrip Claude (nextrip_claude)
-- Compatibilidade: MySQL 8.0+
-- Charset: utf8mb4 / Collation: utf8mb4_unicode_ci
-- =========================================================================

CREATE DATABASE IF NOT EXISTS nextrip_claude
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE nextrip_claude;

-- -------------------------------------------------------------------------
-- 1. TABELA: empresas
-- Tenants pagadores: Prefeituras (público) ou Clínicas (privado)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS empresas (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    tipo ENUM('PREFEITURA', 'CLINICA') NOT NULL,
    cnpj VARCHAR(18) NOT NULL UNIQUE,
    cidade VARCHAR(80) NOT NULL,
    estado VARCHAR(2) NOT NULL,
    email_contato VARCHAR(150) NULL,
    telefone_contato VARCHAR(20) NULL,
    valor_padrao_repasse_motorista DECIMAL(8,2) NOT NULL, -- quanto essa empresa paga por passageiro/corrida
    percentual_comissao_plataforma DECIMAL(5,2) NOT NULL DEFAULT 20.00,
    status ENUM('PENDENTE_APROVACAO', 'ATIVA', 'SUSPENSA', 'INATIVA') NOT NULL DEFAULT 'PENDENTE_APROVACAO',
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_empresas_tipo (tipo),
    INDEX idx_empresas_status (status)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 2. TABELA: usuarios
-- Staff de cada empresa. SUPER_ADMIN (equipe NextTrip) não tem empresa.
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    empresa_id BIGINT NULL,
    nome VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    senha_hash VARCHAR(255) NOT NULL, -- BCrypt
    perfil ENUM('SUPER_ADMIN', 'ADMIN_EMPRESA', 'OPERADOR', 'REGULADOR') NOT NULL DEFAULT 'OPERADOR',
    status ENUM('ATIVO', 'INATIVO', 'BLOQUEADO') NOT NULL DEFAULT 'ATIVO',
    ultimo_login DATETIME NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_usuarios_empresa FOREIGN KEY (empresa_id) REFERENCES empresas(id) ON DELETE RESTRICT,
    CONSTRAINT chk_usuarios_empresa_por_perfil CHECK (
        (perfil = 'SUPER_ADMIN' AND empresa_id IS NULL) OR
        (perfil <> 'SUPER_ADMIN' AND empresa_id IS NOT NULL)
    ),
    INDEX idx_usuarios_email (email),
    INDEX idx_usuarios_empresa (empresa_id)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 3. TABELA: veiculos
-- Pertencem ao motorista, não a uma empresa.
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS veiculos (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    placa VARCHAR(10) NOT NULL UNIQUE,
    modelo VARCHAR(80) NOT NULL,
    marca VARCHAR(50) NOT NULL,
    ano_fabricacao INT NULL,
    tipo_veiculo ENUM('CARRO_PASSEIO', 'VAN', 'MICRO_ONIBUS', 'ONIBUS', 'AMBULANCIA_ELETIVA') NOT NULL DEFAULT 'VAN',
    capacidade_pacientes INT NOT NULL,
    capacidade_cadeirantes INT NOT NULL DEFAULT 0,
    capacidade_macas INT NOT NULL DEFAULT 0,
    possui_ar_condicionado BOOLEAN NOT NULL DEFAULT TRUE,
    possui_acessibilidade BOOLEAN NOT NULL DEFAULT FALSE,
    status ENUM('DISPONIVEL', 'EM_VIAGEM', 'MANUTENCAO', 'INATIVO') NOT NULL DEFAULT 'DISPONIVEL',
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_veiculos_placa (placa),
    INDEX idx_veiculos_status (status)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 4. TABELA: motoristas
-- Universal: login e cadastro próprios, sem vínculo com nenhuma empresa.
-- Aprovados pela plataforma (SUPER_ADMIN). Recebem por corrida via PIX.
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS motoristas (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    senha_hash VARCHAR(255) NOT NULL, -- BCrypt
    cpf_hash_sha256 VARCHAR(64) NOT NULL UNIQUE,
    cnh VARCHAR(20) NOT NULL UNIQUE,
    cnh_categoria VARCHAR(5) NOT NULL,
    cnh_validade DATE NOT NULL,
    telefone VARCHAR(20) NOT NULL,
    chave_pix VARCHAR(150) NULL,
    veiculo_padrao_id BIGINT NULL,
    status_aprovacao ENUM('PENDENTE_APROVACAO', 'APROVADO', 'REJEITADO', 'BLOQUEADO') NOT NULL DEFAULT 'PENDENTE_APROVACAO',
    aprovado_por_usuario_id BIGINT NULL, -- deve ser um usuario com perfil SUPER_ADMIN (validado na aplicação)
    status_disponibilidade ENUM('DISPONIVEL', 'EM_VIAGEM', 'FOLGA', 'FERIAS') NOT NULL DEFAULT 'DISPONIVEL',
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_motoristas_veiculo FOREIGN KEY (veiculo_padrao_id) REFERENCES veiculos(id) ON DELETE SET NULL,
    CONSTRAINT fk_motoristas_aprovador FOREIGN KEY (aprovado_por_usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    INDEX idx_motoristas_status (status_aprovacao, status_disponibilidade),
    INDEX idx_motoristas_telefone (telefone)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 5. TABELA: locais
-- Pontos de embarque, bairros ou cidades de origem das viagens (global)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS locais (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(120) NOT NULL,
    endereco VARCHAR(255) NULL,
    bairro VARCHAR(80) NULL,
    cidade VARCHAR(80) NOT NULL,
    estado VARCHAR(2) NOT NULL DEFAULT 'MG',
    latitude DECIMAL(10, 8) NULL,
    longitude DECIMAL(11, 8) NULL,
    ponto_de_encontro_padrao BOOLEAN NOT NULL DEFAULT FALSE,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_locais_cidade (cidade)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 6. TABELA: pontos_tratamento
-- Destinos finais de saúde (global — compartilhado entre empresas)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pontos_tratamento (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    tipo_unidade ENUM('HOSPITAL_GERAL', 'HEMODIALISE', 'ONCOLOGIA', 'POLICLINICA_REGIONAL', 'REABILITACAO', 'OUTRO') NOT NULL,
    endereco VARCHAR(255) NOT NULL,
    bairro VARCHAR(80) NULL,
    cidade VARCHAR(80) NOT NULL,
    estado VARCHAR(2) NOT NULL DEFAULT 'MG',
    telefone_contato VARCHAR(20) NULL,
    horario_inicio_atendimento TIME NULL,
    horario_fim_atendimento TIME NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_pontos_cidade (cidade),
    INDEX idx_pontos_tipo (tipo_unidade)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 7. TABELA: patologias (global)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS patologias (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    codigo_cid10 VARCHAR(10) NOT NULL UNIQUE,
    nome VARCHAR(150) NOT NULL,
    descricao TEXT NULL,
    requer_acompanhante_obrigatorio BOOLEAN NOT NULL DEFAULT FALSE,
    requer_cadeira_de_rodas BOOLEAN NOT NULL DEFAULT FALSE,
    requer_transporte_deitado_maca BOOLEAN NOT NULL DEFAULT FALSE,
    grau_prioridade ENUM('ALTA', 'MEDIA', 'BAIXA') NOT NULL DEFAULT 'MEDIA',
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_patologias_cid (codigo_cid10)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 8. TABELA: pacientes
-- Universal, mas com empresa_id: quem paga as corridas desse paciente.
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pacientes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    empresa_id BIGINT NOT NULL, -- empresa/organização escolhida no cadastro
    nome_completo VARCHAR(150) NOT NULL,
    telefone_whatsapp VARCHAR(20) NOT NULL UNIQUE,

    cpf_hash_sha256 VARCHAR(64) NOT NULL UNIQUE,
    cpf_encrypted TEXT NOT NULL,
    cpf_mascarado VARCHAR(14) NOT NULL,

    cartao_sus VARCHAR(20) NOT NULL UNIQUE,
    data_nascimento DATE NOT NULL,
    endereco VARCHAR(255) NOT NULL,
    bairro VARCHAR(80) NOT NULL,
    local_embarque_padrao_id BIGINT NULL,

    precisa_acompanhante BOOLEAN NOT NULL DEFAULT FALSE,
    nome_acompanhante_padrao VARCHAR(150) NULL,
    cpf_acompanhante_padrao VARCHAR(14) NULL,
    precisa_cadeira_rodas BOOLEAN NOT NULL DEFAULT FALSE,
    precisa_maca BOOLEAN NOT NULL DEFAULT FALSE,
    observacoes_medicas TEXT NULL,

    status_cadastro ENUM('PENDENTE_APROVACAO', 'APROVADO', 'REJEITADO', 'BLOQUEADO') NOT NULL DEFAULT 'PENDENTE_APROVACAO',
    motivo_rejeicao_bloqueio TEXT NULL,
    aprovado_por_usuario_id BIGINT NULL, -- deve pertencer à mesma empresa_id (validado na aplicação)
    data_aprovacao DATETIME NULL,

    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_pacientes_empresa FOREIGN KEY (empresa_id) REFERENCES empresas(id) ON DELETE RESTRICT,
    CONSTRAINT fk_pacientes_local FOREIGN KEY (local_embarque_padrao_id) REFERENCES locais(id) ON DELETE SET NULL,
    CONSTRAINT fk_pacientes_aprovador FOREIGN KEY (aprovado_por_usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    INDEX idx_pacientes_wpp (telefone_whatsapp),
    INDEX idx_pacientes_status (status_cadastro),
    INDEX idx_pacientes_empresa (empresa_id)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 9. TABELA: paciente_patologias (N:N)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS paciente_patologias (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    paciente_id BIGINT NOT NULL,
    patologia_id BIGINT NOT NULL,
    data_diagnostico DATE NULL,
    observacoes_especificas TEXT NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pp_paciente FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE CASCADE,
    CONSTRAINT fk_pp_patologia FOREIGN KEY (patologia_id) REFERENCES patologias(id) ON DELETE RESTRICT,
    UNIQUE KEY uk_paciente_patologia (paciente_id, patologia_id)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 10. TABELA: tratamentos_pacientes
-- Frequência e rotina recorrente de atendimento
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tratamentos_pacientes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    paciente_id BIGINT NOT NULL,
    ponto_tratamento_id BIGINT NOT NULL,
    tipo_tratamento VARCHAR(100) NOT NULL,
    tipo_frequencia ENUM('RECORRENTE', 'EVENTUAL') NOT NULL DEFAULT 'RECORRENTE',
    dias_semana_json JSON NOT NULL,
    turno_preferencial ENUM('MATUTINO', 'VESPERTINO', 'NOTURNO') NOT NULL DEFAULT 'MATUTINO',
    horario_inicio_sessao TIME NULL,
    data_inicio DATE NOT NULL,
    data_fim DATE NULL,
    status ENUM('ATIVO', 'SUSPENSO', 'CONCLUIDO') NOT NULL DEFAULT 'ATIVO',
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_tp_paciente FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE CASCADE,
    CONSTRAINT fk_tp_ponto FOREIGN KEY (ponto_tratamento_id) REFERENCES pontos_tratamento(id) ON DELETE RESTRICT,
    INDEX idx_tp_status (status)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 11. TABELA: horarios
-- Grade padrão de turnos e janelas de transporte (global)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS horarios (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nome_turno VARCHAR(50) NOT NULL,
    turno ENUM('MATUTINO', 'VESPERTINO', 'NOTURNO') NOT NULL,
    hora_saida TIME NOT NULL,
    hora_retorno_estimada TIME NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 12. TABELA: arquivos_pacientes
-- Documentos, laudos médicos e guias TFD
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS arquivos_pacientes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    paciente_id BIGINT NOT NULL,
    nome_original VARCHAR(255) NOT NULL,
    tipo_documento ENUM('LAUDO_MEDICO', 'GUIA_TFD_SUS', 'COMPROVANTE_RESIDENCIA', 'DOCUMENTO_IDENTIDADE', 'RECEITA') NOT NULL,
    caminho_armazenamento VARCHAR(500) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    tamanho_bytes BIGINT NOT NULL,
    hash_sha256_integridade VARCHAR(64) NOT NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_arquivos_paciente FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE CASCADE,
    INDEX idx_arquivos_paciente (paciente_id)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 13. TABELA: viagens
-- Recurso compartilhado — sem empresa_id. Pode agrupar pacientes de
-- empresas diferentes; a cobrança acontece por passageiro em atendimentos.
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS viagens (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    codigo_viagem VARCHAR(20) NOT NULL UNIQUE,
    data_viagem DATE NOT NULL,
    horario_id BIGINT NOT NULL,
    motorista_id BIGINT NOT NULL,
    veiculo_id BIGINT NOT NULL,
    local_origem_id BIGINT NOT NULL,
    ponto_tratamento_destino_id BIGINT NOT NULL,
    vagas_totais INT NOT NULL,
    vagas_ocupadas INT NOT NULL DEFAULT 0,
    status ENUM('PROGRAMADA', 'EM_ANDAMENTO', 'CONCLUIDA', 'CANCELADA') NOT NULL DEFAULT 'PROGRAMADA',
    quilometragem_inicial DECIMAL(8,2) NULL,
    quilometragem_final DECIMAL(8,2) NULL,
    observacoes TEXT NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_viagens_horario FOREIGN KEY (horario_id) REFERENCES horarios(id) ON DELETE RESTRICT,
    CONSTRAINT fk_viagens_motorista FOREIGN KEY (motorista_id) REFERENCES motoristas(id) ON DELETE RESTRICT,
    CONSTRAINT fk_viagens_veiculo FOREIGN KEY (veiculo_id) REFERENCES veiculos(id) ON DELETE RESTRICT,
    CONSTRAINT fk_viagens_origem FOREIGN KEY (local_origem_id) REFERENCES locais(id) ON DELETE RESTRICT,
    CONSTRAINT fk_viagens_destino FOREIGN KEY (ponto_tratamento_destino_id) REFERENCES pontos_tratamento(id) ON DELETE RESTRICT,
    INDEX idx_viagens_data (data_viagem),
    INDEX idx_viagens_status (status),
    INDEX idx_viagens_motorista (motorista_id)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 14. TABELA: faturas_empresa
-- Fechamento periódico de cobrança por empresa
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS faturas_empresa (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    empresa_id BIGINT NOT NULL,
    periodo_inicio DATE NOT NULL,
    periodo_fim DATE NOT NULL,
    quantidade_atendimentos INT NOT NULL DEFAULT 0,
    valor_total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    status ENUM('ABERTA', 'EMITIDA', 'PAGA', 'ATRASADA', 'CANCELADA') NOT NULL DEFAULT 'ABERTA',
    data_emissao DATETIME NULL,
    data_vencimento DATE NULL,
    data_pagamento DATETIME NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_faturas_empresa FOREIGN KEY (empresa_id) REFERENCES empresas(id) ON DELETE RESTRICT,
    INDEX idx_faturas_empresa_status (empresa_id, status)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 15. TABELA: repasses_motorista
-- Fechamento periódico de pagamento por motorista (via PIX)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS repasses_motorista (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    motorista_id BIGINT NOT NULL,
    periodo_inicio DATE NOT NULL,
    periodo_fim DATE NOT NULL,
    quantidade_atendimentos INT NOT NULL DEFAULT 0,
    valor_total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    chave_pix_utilizada VARCHAR(150) NULL,
    status ENUM('PENDENTE', 'PROCESSADO', 'FALHOU') NOT NULL DEFAULT 'PENDENTE',
    data_processamento DATETIME NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_repasses_motorista FOREIGN KEY (motorista_id) REFERENCES motoristas(id) ON DELETE RESTRICT,
    INDEX idx_repasses_motorista_status (motorista_id, status)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 16. TABELA: atendimentos (Embarques / Check-in / Ponto de Cobrança)
-- O paciente embarca aqui, e é aqui que a empresa é cobrada e o
-- motorista é remunerado, por passageiro.
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS atendimentos (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    viagem_id BIGINT NOT NULL,
    paciente_id BIGINT NOT NULL,
    empresa_pagadora_id BIGINT NOT NULL, -- snapshot de pacientes.empresa_id no momento da alocação

    codigo_embarque VARCHAR(10) NOT NULL,

    tem_acompanhante BOOLEAN NOT NULL DEFAULT FALSE,
    nome_acompanhante VARCHAR(150) NULL,
    cpf_acompanhante VARCHAR(14) NULL,

    status_embarque ENUM('AGENDADO', 'CONFIRMADO_WPP', 'EMBARCADO', 'AUSENTE_FALTOU', 'CANCELADO_PACIENTE') NOT NULL DEFAULT 'AGENDADO',
    data_hora_embarque DATETIME NULL,
    validado_por_motorista_id BIGINT NULL,

    valor_cobrado_empresa DECIMAL(8,2) NOT NULL,
    valor_repasse_motorista DECIMAL(8,2) NOT NULL,
    fatura_empresa_id BIGINT NULL,
    repasse_motorista_id BIGINT NULL,

    observacao_embarque VARCHAR(255) NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_atendimentos_viagem FOREIGN KEY (viagem_id) REFERENCES viagens(id) ON DELETE CASCADE,
    CONSTRAINT fk_atendimentos_paciente FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE RESTRICT,
    CONSTRAINT fk_atendimentos_empresa FOREIGN KEY (empresa_pagadora_id) REFERENCES empresas(id) ON DELETE RESTRICT,
    CONSTRAINT fk_atendimentos_motorista FOREIGN KEY (validado_por_motorista_id) REFERENCES motoristas(id) ON DELETE SET NULL,
    CONSTRAINT fk_atendimentos_fatura FOREIGN KEY (fatura_empresa_id) REFERENCES faturas_empresa(id) ON DELETE SET NULL,
    CONSTRAINT fk_atendimentos_repasse FOREIGN KEY (repasse_motorista_id) REFERENCES repasses_motorista(id) ON DELETE SET NULL,
    UNIQUE KEY uk_viagem_paciente (viagem_id, paciente_id),
    INDEX idx_atendimentos_codigo (codigo_embarque),
    INDEX idx_atendimentos_status (status_embarque),
    INDEX idx_atendimentos_empresa (empresa_pagadora_id)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 17. TABELA: solicitacoes_transporte
-- Fila de solicitações vindas do WhatsApp ou Portal aguardando alocação
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS solicitacoes_transporte (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    paciente_id BIGINT NOT NULL,
    data_pretendida DATE NOT NULL,
    turno_pretendido ENUM('MATUTINO', 'VESPERTINO', 'NOTURNO') NOT NULL,
    ponto_tratamento_destino_id BIGINT NOT NULL,
    precisa_acompanhante BOOLEAN NOT NULL DEFAULT FALSE,
    origem_solicitacao ENUM('WHATSAPP_BOT', 'PORTAL_WEB', 'REGULACAO_MANUAL') NOT NULL DEFAULT 'WHATSAPP_BOT',
    status ENUM('PENDENTE', 'ALOCADO', 'RECUSADO_SEM_VAGA', 'CANCELADO') NOT NULL DEFAULT 'PENDENTE',
    atendimento_gerado_id BIGINT NULL,
    observacoes TEXT NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_solic_paciente FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE CASCADE,
    CONSTRAINT fk_solic_destino FOREIGN KEY (ponto_tratamento_destino_id) REFERENCES pontos_tratamento(id) ON DELETE RESTRICT,
    CONSTRAINT fk_solic_atendimento FOREIGN KEY (atendimento_gerado_id) REFERENCES atendimentos(id) ON DELETE SET NULL,
    INDEX idx_solic_status (status),
    INDEX idx_solic_data (data_pretendida)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 18. TABELA: termos_consentimento_lgpd
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS termos_consentimento_lgpd (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    paciente_id BIGINT NOT NULL,
    versao_termo VARCHAR(20) NOT NULL DEFAULT 'v1.0',
    canal_consentimento ENUM('WHATSAPP', 'PORTAL_WEB', 'PRESENCIAL_FISICO') NOT NULL,
    ip_origem VARCHAR(45) NULL,
    telefone_origem VARCHAR(20) NULL,
    texto_consentimento TEXT NOT NULL,
    data_consentimento DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_termos_paciente FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE CASCADE,
    INDEX idx_termos_paciente (paciente_id)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 19. TABELA: auditoria_acessos_lgpd
-- Log imutável de acessos e modificações a dados sensíveis de saúde
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS auditoria_acessos_lgpd (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario_id BIGINT NULL,
    tipo_acao ENUM('VISUALIZACAO', 'EXPORTACAO_RELATORIO', 'ALTERACAO', 'EXCLUSAO', 'VALIDACAO_EMBARQUE') NOT NULL,
    recurso_afetado VARCHAR(80) NOT NULL,
    paciente_id_afetado BIGINT NULL,
    detalhes_json JSON NULL,
    ip_origem VARCHAR(45) NOT NULL,
    data_hora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    CONSTRAINT fk_audit_paciente FOREIGN KEY (paciente_id_afetado) REFERENCES pacientes(id) ON DELETE SET NULL,
    INDEX idx_audit_data (data_hora),
    INDEX idx_audit_recurso (recurso_afetado)
) ENGINE=InnoDB;

-- -------------------------------------------------------------------------
-- 20. TABELA: whatsapp_canais_empresa
-- Cada empresa (Prefeitura/Clínica) tem seu próprio número/instância de
-- WhatsApp (Baileys). O número que o paciente contata já identifica a
-- empresa — o bot não precisa perguntar no meio da conversa.
-- QR code de pareamento NÃO é persistido aqui (é efêmero, fica em
-- memória/cache no microserviço Node) — só o status da conexão.
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS whatsapp_canais_empresa (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    empresa_id BIGINT NOT NULL UNIQUE, -- 1 número por empresa no MVP
    numero_whatsapp VARCHAR(20) NOT NULL UNIQUE, -- E.164, ex: 5571999998888
    nome_exibicao VARCHAR(150) NOT NULL, -- nome do perfil do WhatsApp Business
    session_id VARCHAR(100) NOT NULL UNIQUE, -- identificador da sessão Baileys no microserviço Node
    status_conexao ENUM('CONECTADO', 'DESCONECTADO', 'AGUARDANDO_QR', 'ERRO') NOT NULL DEFAULT 'AGUARDANDO_QR',
    ultima_conexao_em DATETIME NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_whatsapp_canal_empresa FOREIGN KEY (empresa_id) REFERENCES empresas(id) ON DELETE CASCADE,
    INDEX idx_whatsapp_status (status_conexao)
) ENGINE=InnoDB;
```

---

## 8. Módulo do Chatbot WhatsApp (`@whiskeysockets/baileys`) — Multi-instância

Diferente do modelo antigo (1 número único da NextTrip), **cada empresa tem seu próprio número/instância de WhatsApp**. O microserviço Node.js precisa gerenciar **N sockets Baileys simultâneos**, um por empresa ativa (`whatsapp_canais_empresa.status_conexao = 'CONECTADO'`), não um processo único.

### 8.1. Arquitetura do microserviço — ⏳ pendente (Node.js ainda não criado)

- Um **gerenciador de sessões** mantém um mapa `session_id -> socket Baileys` em memória (ex.: um `Map` process-wide, ou um worker por sessão se o volume justificar).
- Ao ligar uma nova empresa: `POST /whatsapp/sessoes` cria a sessão, gera o par QR (mostrado no painel admin daquela empresa para escanear), e ao conectar grava `numero_whatsapp` + `status_conexao = 'CONECTADO'` via callback para o Spring (`PUT /api/integration/whatsapp/canais/{empresaId}`).
- Cada mensagem recebida chega ao Node já **etiquetada com o `session_id`** de qual socket a recebeu — é esse `session_id` (não o número do paciente) que resolve a `empresa_id` de contexto.
- Credenciais de sessão do Baileys (auth state) ficam em disco/volume próprio do microserviço (uma pasta por `session_id`), **nunca no MySQL** — são segredos de sessão do WhatsApp, não dado de negócio.

### 8.2. Fluxo de mensagem recebida — API já implementada no Spring

> ✅ **Implementado.** O lado Spring desta integração já existe e foi testado de ponta a ponta (`WhatsAppIntegrationController`, `ServiceApiKeyFilter`) — ver [API.md](API.md#8-integração-whatsapp-baileys--api-de-serviço) para o contrato completo. O que falta é só o lado Node/Baileys em si (seção 8.1/8.3, ainda não construído).
>
> Autenticação: **não é JWT** — o bot não é `usuario` nem `motorista`. Toda chamada em `/api/integration/whatsapp/**` exige header `X-API-Key` (valor em `integration.whatsapp.api-key`, sobrescrevível via `WHATSAPP_INTEGRATION_API_KEY`). Sem a chave certa, `403` antes de chegar em qualquer controller.

```
[Paciente manda mensagem para o nº da Empresa X]
        │
        ▼
[Node.js + Baileys — socket da sessão da Empresa X]
        │
        ├── 1. Sanitiza telefone do paciente (ex: '553199887766')
        ├── 2. Aplica Rate Limit em memória/cache por telefone (anti-flood) [pendente]
        ├── 3. Chama API Spring (header X-API-Key):
        │      GET /api/integration/whatsapp/canal?numero={numeroWhatsapp}
        │      → resolve o session_id/numero que recebeu a mensagem para a empresa_id dona do canal
        │
        │      GET /api/integration/whatsapp/pacientes/status?telefone=...&empresaId=...
        │      → NAO_CADASTRADO | CADASTRADO_OUTRA_EMPRESA | PENDENTE_APROVACAO | APROVADO | REJEITADO | BLOQUEADO
        │
        ├── [NAO_CADASTRADO]:
        │       Envia link de pré-cadastro com empresa_id já travada (vem do canal)
        │
        ├── [CADASTRADO_OUTRA_EMPRESA]:
        │       Avisa que este número atende outra organização e orienta o
        │       paciente a procurar o WhatsApp correto (não deixa prosseguir)
        │
        └── [APROVADO]:
                Bot pergunta destino/data/turno desejados
                POST /api/integration/whatsapp/solicitar-transporte
                {telefonePaciente, pontoTratamentoDestinoId, dataPretendida, turnoPretendido}
                │
                ├── [alocado: true]  → viagem compatível encontrada; atendimento criado com
                │      status CONFIRMADO_WPP, valor_cobrado_empresa/valor_repasse_motorista já
                │      calculados; responde codigoEmbarque + dados da viagem — bot manda a
                │      mensagem de confirmação (Ex: "Seu código de embarque é: NX-4921")
                │
                └── [alocado: false] → nenhuma viagem com vaga agora; cria solicitacoes_transporte
                       (status PENDENTE) para alocação manual depois pela equipe da empresa
```

### 8.3. Provisionamento de uma nova empresa — ⏳ pendente (depende do 8.1)

1. `SUPER_ADMIN` aprova a empresa (`empresas.status = 'ATIVA'`).
2. Sistema cria a linha em `whatsapp_canais_empresa` (`status_conexao = 'AGUARDANDO_QR'`).
3. Painel admin da empresa mostra o QR code (obtido ao vivo do microserviço Node, nunca persistido) para o responsável escanear com o WhatsApp Business dedicado daquela Prefeitura/Clínica.
4. Ao parear, `status_conexao` vira `CONECTADO` e o número já está pronto para receber pacientes.

---

## 9. Painel do Motorista (Web Mobile-First)

Login próprio (tabela `motoristas`, sem depender de `usuarios`/empresa) → JWT. Como o motorista é **universal**, o painel pode misturar passageiros de empresas diferentes na mesma viagem sem que isso mude a experiência dele.

### 9.1. Telas

1. **Login** — e-mail/telefone + senha própria do motorista.
2. **Minhas Viagens do Dia** (`GET /api/motoristas/me/viagens?data=hoje`) — viagens do motorista logado, com destino, veículo, `vagas_ocupadas/vagas_totais`.
3. **Lista de Passageiros da Viagem** (`GET /api/viagens/{id}/passageiros`) — nome, se tem acompanhante, status. **O código de embarque não aparece pronto** — o motorista digita o que o paciente informa, e o backend confere se pertence àquele paciente naquela viagem.
4. **Validar Embarque** (`POST /api/viagens/{id}/passageiros/{atendimentoId}/validar-embarque`) → `EMBARCADO` + timestamp + `validado_por_motorista_id`.
5. **Marcar Falta** (`POST .../marcar-falta`) → `AUSENTE_FALTOU`.
6. **Iniciar/Finalizar Viagem** → `viagens.status`.
7. **Meus Ganhos** (nova, decorrente do modelo por corrida) — extrato simples somando `valor_repasse_motorista` dos `atendimentos` já `EMBARCADO`, agrupado por dia/semana, e status dos `repasses_motorista` (pendente/processado). Não precisa mostrar qual empresa pagou cada corrida — só o valor.

### 9.2. Endpoints necessários

| Método | Rota | Função |
| :--- | :--- | :--- |
| `POST` | `/api/motoristas/auth/login` | Login do motorista (tabela própria, JWT com `tipo=MOTORISTA`) |
| `GET` | `/api/motoristas/me/viagens?data=YYYY-MM-DD` | Viagens do motorista logado no dia |
| `GET` | `/api/viagens/{id}/passageiros` | Lista de pacientes alocados na viagem |
| `POST` | `/api/viagens/{id}/passageiros/{atendimentoId}/validar-embarque` | Valida código e marca `EMBARCADO` |
| `POST` | `/api/viagens/{id}/passageiros/{atendimentoId}/marcar-falta` | Marca `AUSENTE_FALTOU` |
| `POST` | `/api/viagens/{id}/iniciar` | Muda status para `EM_ANDAMENTO` |
| `POST` | `/api/viagens/{id}/finalizar` | Muda status para `CONCLUIDA` |
| `GET` | `/api/motoristas/me/ganhos?periodo=...` | Extrato de repasses do motorista logado |

Todas checam, no service, se `viagens.motorista_id` corresponde ao motorista logado.

---

## 10. Painel Administrativo da Empresa

Acesso dos `usuarios` (perfil `ADMIN_EMPRESA`/`OPERADOR`/`REGULADOR`), sempre filtrado por `empresa_id` do token:

- **Pacientes** — cadastro, aprovação/rejeição (só pacientes da própria empresa).
- **Solicitações e Atendimentos** — acompanhamento das corridas dos próprios pacientes (mesmo que dividam a van com pacientes de outra empresa, cada `usuario` só vê a linha de `atendimentos` cuja `empresa_pagadora_id` é a sua).
- **Faturas** — extrato de cobrança (`faturas_empresa`) e histórico de pagamento.
- **Configuração de preço** — `valor_padrao_repasse_motorista` da própria empresa (dentro de limites definidos pela plataforma).

O `SUPER_ADMIN` (equipe NextTrip) tem uma visão adicional cross-tenant: aprovação de novas empresas, aprovação de motoristas, monitoramento global de viagens e repasses.

---

## 11. Status de Implementação / Próximos Passos

### ✅ Feito

1. **Spring Boot configurado** (`pom.xml`, `application.yaml`): `spring-boot-starter-data-jpa`, `spring-boot-starter-security`, `spring-boot-starter-validation`, `jjwt` (0.12.6) e conexão MySQL (`nextrip_claude`).
2. **Entidades JPA + Repositórios** — as 20 tabelas do schema, 1:1. Filtro de `empresa_id` centralizado no `TenantGuard` (não replicado manualmente por controller) e usado em todo controller que expõe dado tenant-scoped.
3. **Serviço de Criptografia LGPD** (`CpfCryptoService`): HMAC-SHA256 com pepper para `cpf_hash_sha256`, AES-256-GCM para `cpf_encrypted`, máscara para exibição. BCrypt (custo 12) para senhas de `usuarios`/`motoristas`.
4. **Autenticação JWT** com dois emissores (`usuarios` tenant-scoped, `motoristas` universais) + chave de serviço (`X-API-Key`) separada para a integração WhatsApp.
5. **CRUD completo com aprovação**: empresas, usuários, motoristas, pacientes — todos testados de ponta a ponta, incluindo isolamento de tenant (uma empresa não vê/aprova recurso de outra).
6. **Catálogos**: locais, pontos de tratamento, horários, veículos.
7. **Motor de Viagens/Atendimentos**: criação de viagem, alocação de paciente (`AtendimentoAllocationService`, único ponto que calcula `valor_cobrado_empresa`/`valor_repasse_motorista` e gera o código de embarque — usado tanto pelo CRUD quanto pela integração do bot), validação de embarque, marcar falta, iniciar/finalizar viagem, "meus ganhos" do motorista.
8. **API de integração WhatsApp** (`/api/integration/whatsapp/**`, protegida por `X-API-Key`): resolução de empresa pelo canal, status do paciente (incluindo o caso de cadastro em empresa errada), e `solicitar-transporte` com alocação automática ou fila de espera.
9. **`GET /ping`** público, para checagem de conectividade na rede.
10. **[API.md](API.md)** com a referência completa de todos os endpoints acima.

### ⏳ Pendente

1. **Job de fechamento de `faturas_empresa`/`repasses_motorista`** — hoje "meus ganhos" é uma soma ao vivo dos `atendimentos` embarcados, não um lote fechado e pago.
2. **Rate limiting** (Bucket4j) — por IP, por usuário autenticado e por telefone/WhatsApp.
3. **Microserviço Baileys em Node.js** (seção 8.1/8.3): múltiplas sessões simultâneas (uma por empresa), QR de pareamento, e o bot conversacional em si consumindo a API do item 8 acima — que já está pronta e testada esperando por ele.
4. **Frontends Web**: Dashboard da Empresa (seção 10), Painel do Motorista (seção 9), portal de auto-cadastro do paciente, e painel cross-tenant do `SUPER_ADMIN`.
