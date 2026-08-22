# 🚀 NextTrip Gemini (`nextrip_gemini`) — Arquitetura de Dados, Segurança e Schema do Banco

> **Documento de Engenharia e Especificação Técnica**  
> **Versão:** 1.0.0 | **Database:** `nextrip_gemini` (MySQL 8+) | **Stack:** Java 21 (Spring Boot), MySQL 8+, Baileys (Node.js WhatsApp Engine), React/Web Dashboard  
> **Conformidade:** LGPD (Lei Geral de Proteção de Dados - Lei nº 13.709/2018)

---

## 1. Visão Geral do Sistema e Fluxo Operacional

O **NextTrip** é um ecossistema integrado para gestão, alocação e validação de embarque no transporte sanitário municipal/intermunicipal (TFD, hemodiálise, oncologia, consultas especializadas).

```mermaid
flowchart TD
    subgraph WhatsApp["📱 Canal WhatsApp (Baileys Engine)"]
        W1[Paciente envia mensagem] --> W2{Paciente Cadastrado e Aprovado?}
        W2 -- Não --> W3[Direciona para formulário web de cadastro / Fila de Análise]
        W2 -- Sim --> W4[Menu Interativo: Consulta/Tratamento, Data e Horário]
        W4 --> W5[Bot consulta API Spring Boot]
    end

    subgraph Backend["⚙️ API Spring Boot (Core Engine)"]
        W5 --> B1[Motor de Alocação Inteligente]
        B1 --> B2{Há vaga no veículo para o destino e horário?}
        B2 -- Sim --> B3[Vincula paciente à Viagem + Gera Código de Embarque OTP]
        B2 -- Não --> B4[Entra na fila de remanejamento/lista de espera]
        B3 --> B5[Salva no MySQL + Dispara confirmação com Código via WhatsApp]
    end

    subgraph Operacao["🚐 Painel Web do Motorista & Embarque"]
        B3 --> D1[Painel do Motorista: Lista do dia e passageiros confirmados]
        D1 --> D2[Paciente entra no veículo e informa o Código de Embarque]
        D2 --> D3[Motorista valida o código no painel]
        D3 --> D4[Status atualizado em tempo real: EMBARCADO]
    end
```

---

## 2. Diagrama Entidade-Relacionamento (DER)

```mermaid
erDiagram
    USUARIOS {
        bigint id PK
        varchar nome
        varchar email UK
        varchar senha_hash
        varchar perfil
        boolean ativo
        datetime criado_em
    }

    PACIENTES {
        bigint id PK
        varchar nome
        varchar cpf_hash UK "SHA-256 para busca indexada"
        varchar cpf_mascarado
        varchar telefone_whatsapp UK
        varchar cartao_sus
        varchar status "PENDENTE_APROVACAO, ATIVO, BLOQUEADO"
        boolean necessita_acompanhante
        text observacoes_medicas
        datetime criado_em
    }

    PATOLOGIAS {
        bigint id PK
        varchar nome
        varchar cid10
        boolean prioridade_alta
        boolean exige_acessibilidade
    }

    PACIENTES_PATOLOGIAS {
        bigint paciente_id PK, FK
        bigint patologia_id PK, FK
    }

    PONTOS_TRATAMENTO {
        bigint id PK
        varchar nome
        varchar tipo "HOSPITAL, CLINICA_HEMODIALISE, ONCOLOGIA, POLICLINICA"
        varchar endereco
        varchar cidade
        decimal latitude
        decimal longitude
    }

    LOCAIS {
        bigint id PK
        varchar nome "Ponto de Coleta / Bairro / Terminal"
        varchar cidade
        varchar endereco_referencia
    }

    TRATAMENTOS_PACIENTES {
        bigint id PK
        bigint paciente_id FK
        bigint ponto_tratamento_id FK
        bigint patologia_id FK
        varchar frequencia "SEGUNDA_QUARTA_SEXTA, TERCA_QUINTA_SABADO, DIARIO, EVENTUAL"
        time horario_atendimento
        varchar turno "MANHA, TARDE, NOITE"
        boolean ativo
    }

    MOTORISTAS {
        bigint id PK
        bigint usuario_id FK "Opcional: login de acesso"
        varchar nome
        varchar cnh
        varchar categoria_cnh
        varchar telefone
        boolean ativo
        varchar status_disponibilidade "DISPONIVEL, EM_VIAGEM, FOLGA, FERIAS"
    }

    VEICULOS {
        bigint id PK
        varchar placa UK
        varchar modelo
        varchar marca
        int capacidade_passageiros "Limite de assentos"
        boolean acessivel_cadeirante
        varchar status "OPERACIONAL, MANUTENCAO, INATIVO"
    }

    VIAGENS {
        bigint id PK
        bigint motorista_id FK
        bigint veiculo_id FK
        bigint ponto_tratamento_id FK
        date data_viagem
        time horario_saida
        time horario_retorno_estimado
        int capacidade_total
        int vagas_ocupadas
        varchar status "PROGRAMADA, EM_ANDAMENTO, FINALIZADA, CANCELADA"
    }

    VIAGENS_PASSAGEIROS {
        bigint id PK
        bigint viagem_id FK
        bigint paciente_id FK
        varchar codigo_embarque UK "Código único (ex: NX-8492)"
        boolean possui_acompanhante
        varchar nome_acompanhante
        varchar status_embarque "AGENDADO, CONFIRMADO_WPP, EMBARCADO, FALTOU, CANCELADO"
        datetime horario_embarque
        bigint local_embarque_id FK
    }

    ARQUIVOS_PACIENTES {
        bigint id PK
        bigint paciente_id FK
        varchar tipo_documento "LAUDO_MEDICO, COMPROVANTE_RESIDENCIA, TERMO_CONSENTIMENTO_LGPD"
        varchar caminho_armazenamento
        varchar hash_integridade
        datetime enviado_em
    }

    AUDITORIA_LGPD {
        bigint id PK
        bigint usuario_id FK
        bigint paciente_id FK
        varchar acao "LEITURA, ATUALIZACAO, EXPORTACAO, CADASTRO"
        varchar ip_origem
        text detalhes
        datetime executado_em
    }

    PACIENTES ||--o{ PACIENTES_PATOLOGIAS : "possui"
    PATOLOGIAS ||--o{ PACIENTES_PATOLOGIAS : "vinculada a"
    PACIENTES ||--o{ TRATAMENTOS_PACIENTES : "realiza"
    PONTOS_TRATAMENTO ||--o{ TRATAMENTOS_PACIENTES : "sedia"
    PACIENTES ||--o{ ARQUIVOS_PACIENTES : "possui"
    PACIENTES ||--o{ AUDITORIA_LGPD : "rastreado em"
    USUARIOS ||--o{ AUDITORIA_LGPD : "executa"
    MOTORISTAS ||--o{ VIAGENS : "conduz"
    VEICULOS ||--o{ VIAGENS : "utilizado em"
    PONTOS_TRATAMENTO ||--o{ VIAGENS : "destino de"
    VIAGENS ||--o{ VIAGENS_PASSAGEIROS : "contém"
    PACIENTES ||--o{ VIAGENS_PASSAGEIROS : "embarca em"
    LOCAIS ||--o{ VIAGENS_PASSAGEIROS : "embarque em"
```

---

## 3. Dicionário de Dados Detalhado (MySQL 8+)

### 3.1. Tabela: `usuarios` (Gestores, Atendentes e Administradores)
| Coluna | Tipo | Nulo | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT AUTO_INCREMENT` | NÃO | Chave Primária |
| `nome` | `VARCHAR(120)` | NÃO | Nome completo do operador |
| `email` | `VARCHAR(150)` | NÃO | E-mail único institucional |
| `senha_hash` | `VARCHAR(255)` | NÃO | Hash com **BCrypt** (custo 12) |
| `perfil` | `ENUM('ADMIN', 'OPERADOR', 'SUPERVISOR_SAUDE', 'MOTORISTA')` | NÃO | Perfil de acesso (RBAC) |
| `ativo` | `BOOLEAN` | NÃO | Status da conta (padrão: `TRUE`) |
| `criado_em` | `DATETIME DEFAULT CURRENT_TIMESTAMP` | NÃO | Data de criação do registro |
| `atualizado_em` | `DATETIME ON UPDATE CURRENT_TIMESTAMP` | SIM | Última alteração |

---

### 3.2. Tabela: `pacientes` (Dados Pessoais & Conformidade LGPD)
> 🔒 **Padrão de Segurança LGPD**: O CPF original em texto puro não é indexado abertamente. Usamos `cpf_hash` gerado com **SHA-256** com salt global para busca determinística segura em $O(1)$, e `cpf_mascarado` (ex: `***.456.789-**`) para exibição nas telas e logs.
| Coluna | Tipo | Nulo | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT AUTO_INCREMENT` | NÃO | Chave Primária |
| `nome` | `VARCHAR(150)` | NÃO | Nome completo do paciente |
| `cpf_hash` | `CHAR(64)` | NÃO | Hash SHA-256 do CPF (Indexado / Unique) |
| `cpf_mascarado` | `VARCHAR(14)` | NÃO | CPF para exibição segura |
| `telefone_whatsapp` | `VARCHAR(20)` | NÃO | Número E.164 (ex: `5571999999999`) |
| `cartao_sus` | `VARCHAR(20)` | SIM | Número do Cartão Nacional de Saúde |
| `data_nascimento` | `DATE` | NÃO | Data de nascimento |
| `endereco_completo` | `VARCHAR(255)` | SIM | Endereço residencial |
| `bairro` | `VARCHAR(100)` | SIM | Bairro do paciente |
| `necessita_acompanhante` | `BOOLEAN` | NÃO | Se ocupa 2 vagas no transporte (Padrão: `FALSE`) |
| `necessita_cadeirante` | `BOOLEAN` | NÃO | Exige veículo com plataforma/acessibilidade |
| `observacoes_medicas` | `TEXT` | SIM | Cuidados especiais durante o transporte |
| `status` | `ENUM('PENDENTE_APROVACAO', 'ATIVO', 'BLOQUEADO', 'INATIVO')` | NÃO | Status do cadastro (Padrão: `PENDENTE_APROVACAO`) |
| `consentimento_lgpd` | `BOOLEAN` | NÃO | Termo de consentimento aceito |
| `criado_em` | `DATETIME DEFAULT CURRENT_TIMESTAMP` | NÃO | Data de cadastro |

---

### 3.3. Tabela: `patologias`
| Coluna | Tipo | Nulo | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT AUTO_INCREMENT` | NÃO | Chave Primária |
| `nome` | `VARCHAR(120)` | NÃO | Ex: "Hemodiálise", "Quimioterapia", "Fisioterapia" |
| `cid10` | `VARCHAR(10)` | SIM | Código CID-10 |
| `prioridade_alta` | `BOOLEAN` | NÃO | Prioridade em filas de alocação de veículos |
| `exige_acessibilidade`| `BOOLEAN` | NÃO | Se demanda veículos adaptados |

---

### 3.4. Tabela: `pacientes_patologias` (Relacional N:N)
| Coluna | Tipo | Nulo | Descrição |
| :--- | :--- | :--- | :--- |
| `paciente_id` | `BIGINT` | NÃO | FK -> `pacientes(id)` (ON DELETE CASCADE) |
| `patologia_id` | `BIGINT` | NÃO | FK -> `patologias(id)` (ON DELETE RESTRICT) |

---

### 3.5. Tabela: `pontos_tratamento` (Destinos de Saúde)
| Coluna | Tipo | Nulo | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT AUTO_INCREMENT` | NÃO | Chave Primária |
| `nome` | `VARCHAR(150)` | NÃO | Ex: "Hospital Geral do Estado", "Clínica Nefron" |
| `tipo` | `ENUM('HOSPITAL', 'CLINICA_HEMODIALISE', 'ONCOLOGIA', 'POLICLINICA', 'LABORATORIO')` | NÃO | Tipo de unidade |
| `cidade` | `VARCHAR(100)` | NÃO | Cidade de destino (ex: Salvador, Feira de Santana) |
| `endereco` | `VARCHAR(255)` | NÃO | Endereço físico da unidade |
| `telefone_contato` | `VARCHAR(20)` | SIM | Telefone da recepção do hospital |
| `latitude` | `DECIMAL(10,8)` | SIM | Coordenada geográfica para roteirização |
| `longitude` | `DECIMAL(11,8)` | SIM | Coordenada geográfica para roteirização |
| `ativo` | `BOOLEAN` | NÃO | Padrão: `TRUE` |

---

### 3.6. Tabela: `locais` (Pontos de Embarque e Coleta)
| Coluna | Tipo | Nulo | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT AUTO_INCREMENT` | NÃO | Chave Primária |
| `nome` | `VARCHAR(150)` | NÃO | Ex: "Praça Central", "Posto de Saúde Centro", "Terminal Rodoviário" |
| `cidade` | `VARCHAR(100)` | NÃO | Município de origem |
| `endereco_referencia`| `VARCHAR(255)` | SIM | Ponto de referência para o motorista |
| `ativo` | `BOOLEAN` | NÃO | Padrão: `TRUE` |

---

### 3.7. Tabela: `tratamentos_pacientes` (Recorrência & Frequência)
| Coluna | Tipo | Nulo | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT AUTO_INCREMENT` | NÃO | Chave Primária |
| `paciente_id` | `BIGINT` | NÃO | FK -> `pacientes(id)` |
| `ponto_tratamento_id` | `BIGINT` | NÃO | FK -> `pontos_tratamento(id)` |
| `patologia_id` | `BIGINT` | SIM | FK -> `patologias(id)` |
| `frequencia` | `ENUM('SEGUNDA_QUARTA_SEXTA', 'TERCA_QUINTA_SABADO', 'DIARIO_UTIL', 'SEMANAL', 'EVENTUAL')` | NÃO | Padrão de recorrência |
| `turno` | `ENUM('MANHA', 'TARDE', 'NOITE')` | NÃO | Turno do atendimento |
| `horario_atendimento`| `TIME` | NÃO | Horário agendado no hospital |
| `data_inicio` | `DATE` | NÃO | Início do ciclo de tratamento |
| `data_termino` | `DATE` | SIM | Término previsto (se aplicável) |
| `ativo` | `BOOLEAN` | NÃO | Padrão: `TRUE` |

---

### 3.8. Tabela: `motoristas`
| Coluna | Tipo | Nulo | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT AUTO_INCREMENT` | NÃO | Chave Primária |
| `usuario_id` | `BIGINT` | SIM | FK -> `usuarios(id)` (Vínculo com login web do motorista) |
| `nome` | `VARCHAR(120)` | NÃO | Nome do condutor |
| `cnh` | `VARCHAR(20)` | NÃO | Registro da CNH |
| `categoria_cnh` | `VARCHAR(5)` | NÃO | Ex: "D", "E" (obrigatório para vans e micro-ônibus) |
| `telefone` | `VARCHAR(20)` | NÃO | Telefone de contato / WhatsApp |
| `status_disponibilidade` | `ENUM('DISPONIVEL', 'EM_VIAGEM', 'FOLGA', 'LICENCA')` | NÃO | Status da escala |
| `ativo` | `BOOLEAN` | NÃO | Padrão: `TRUE` |

---

### 3.9. Tabela: `veiculos`
| Coluna | Tipo | Nulo | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT AUTO_INCREMENT` | NÃO | Chave Primária |
| `placa` | `VARCHAR(10)` | NÃO | Placa Mercosul única |
| `modelo` | `VARCHAR(80)` | NÃO | Ex: "Mercedes Sprinter", "Renault Master", "Marcopolo Volare" |
| `marca` | `VARCHAR(50)` | NÃO | Montadora |
| `tipo_veiculo` | `ENUM('VAN', 'MICRO_ONIBUS', 'AMBULANCIA_ELETIVA', 'CARRO')` | NÃO | Tipo de veículo |
| `capacidade_passageiros` | `INT` | NÃO | **Capacidade máxima de assentos** (ex: 15, 22, 32) |
| `acessivel_cadeirante` | `BOOLEAN` | NÃO | Possui rampa/elevador para cadeirantes |
| `status` | `ENUM('OPERACIONAL', 'MANUTENCAO', 'INATIVO')` | NÃO | Condição do veículo |

---

### 3.10. Tabela: `viagens` (Programação e Grade Operacional)
| Coluna | Tipo | Nulo | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT AUTO_INCREMENT` | NÃO | Chave Primária |
| `motorista_id` | `BIGINT` | NÃO | FK -> `motoristas(id)` |
| `veiculo_id` | `BIGINT` | NÃO | FK -> `veiculos(id)` |
| `ponto_tratamento_id` | `BIGINT` | SIM | FK -> `pontos_tratamento(id)` (Destino principal) |
| `data_viagem` | `DATE` | NÃO | Data da execução da viagem |
| `horario_saida` | `TIME` | NÃO | Horário de partida do município |
| `horario_retorno_estimado` | `TIME` | SIM | Horário previsto de retorno |
| `capacidade_total` | `INT` | NÃO | Assentos totais (copiado do veículo no momento da criação) |
| `vagas_ocupadas` | `INT DEFAULT 0` | NÃO | Assentos reservados (calculado via trigger/service) |
| `status` | `ENUM('PROGRAMADA', 'EM_ANDAMENTO', 'FINALIZADA', 'CANCELADA')` | NÃO | Status da viagem |
| `observacoes` | `VARCHAR(255)` | SIM | Instruções específicas para a rota |
| `criado_em` | `DATETIME DEFAULT CURRENT_TIMESTAMP` | NÃO | Data de criação |

---

### 3.11. Tabela: `viagens_passageiros` (Embarques & Códigos de Validação)
| Coluna | Tipo | Nulo | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT AUTO_INCREMENT` | NÃO | Chave Primária |
| `viagem_id` | `BIGINT` | NÃO | FK -> `viagens(id)` (ON DELETE CASCADE) |
| `paciente_id` | `BIGINT` | NÃO | FK -> `pacientes(id)` |
| `codigo_embarque` | `VARCHAR(12)` | NÃO | **Código Único de Embarque** (ex: `TRIP-7492`) |
| `possui_acompanhante` | `BOOLEAN` | NÃO | Ocupa vaga adicional (Padrão: `FALSE`) |
| `nome_acompanhante` | `VARCHAR(120)` | SIM | Nome do acompanhante se houver |
| `local_embarque_id` | `BIGINT` | SIM | FK -> `locais(id)` (Onde o paciente sobe) |
| `ponto_destino_id` | `BIGINT` | SIM | FK -> `pontos_tratamento(id)` |
| `status_embarque` | `ENUM('AGENDADO', 'CONFIRMADO_WPP', 'EMBARCADO', 'FALTOU', 'CANCELADO')` | NÃO | Status do passageiro na viagem |
| `horario_embarque` | `DATETIME` | SIM | Carimbo de data/hora no momento da validação do código |
| `criado_em` | `DATETIME DEFAULT CURRENT_TIMESTAMP` | NÃO | Data de reserva |

---

### 3.12. Tabela: `arquivos_pacientes` (Documentos, Laudos e Atestados)
| Coluna | Tipo | Nulo | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT AUTO_INCREMENT` | NÃO | Chave Primária |
| `paciente_id` | `BIGINT` | NÃO | FK -> `pacientes(id)` |
| `tipo_documento` | `ENUM('LAUDO_MEDICO', 'COMPROVANTE_RESIDENCIA', 'DOCUMENTO_IDENTIDADE', 'TERMO_LGPD')` | NÃO | Categoria do arquivo |
| `nome_original` | `VARCHAR(255)` | NÃO | Nome original do arquivo enviado |
| `caminho_armazenamento` | `VARCHAR(500)` | NÃO | URI / caminho no storage protegido |
| `hash_integridade` | `CHAR(64)` | NÃO | Hash SHA-256 para garantia de não-adulteração |
| `tamanho_bytes` | `BIGINT` | NÃO | Tamanho do arquivo |
| `enviado_em` | `DATETIME DEFAULT CURRENT_TIMESTAMP` | NÃO | Data de upload |

---

### 3.13. Tabela: `auditoria_lgpd` (Trilha de Auditoria Obrigatória)
| Coluna | Tipo | Nulo | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT AUTO_INCREMENT` | NÃO | Chave Primária |
| `usuario_id` | `BIGINT` | SIM | FK -> `usuarios(id)` (Quem acessou) |
| `paciente_id` | `BIGINT` | SIM | FK -> `pacientes(id)` (Dado sensível acessado) |
| `acao` | `ENUM('ACESSO_VISUALIZACAO', 'CADASTRO', 'EDICAO', 'EXCLUSAO', 'EXPORTACAO_RELATORIO', 'VALIDACAO_EMBARQUE')` | NÃO | Tipo de operação |
| `ip_origem` | `VARCHAR(45)` | NÃO | IPv4 ou IPv6 da requisição |
| `detalhes` | `TEXT` | SIM | Descrição dos dados visualizados/alterados |
| `executado_em` | `DATETIME DEFAULT CURRENT_TIMESTAMP` | NÃO | Timestamp imutável |

---

## 4. Segurança, LGPD e Rate Limiting

```mermaid
flowchart LR
    subgraph RateLimiting["🛡️ Camada de Proteção & Rate Limit (Bucket4j)"]
        Req[Requisição HTTP / Mensagem WPP] --> R1{Checagem de Taxa}
        R1 -- "IP > 60 req/min" --> Block1[HTTP 429 Too Many Requests]
        R1 -- "Login > 5 falhas/min" --> Block2[Bloqueio temporário do Usuário]
        R1 -- "WhatsApp > 10 msgs/min por Paciente" --> Block3[Anti-Flood no Bot]
        R1 -- Taxa Normal --> Auth[Camada de Autenticação & Autorização]
    end

    subgraph AuthSecurity["🔑 Autenticação & LGPD"]
        Auth --> J1[Filtro JWT Stateless Bearer Token]
        J1 --> RBAC{Validação de Role: ADMIN, OPERADOR, MOTORISTA}
        RBAC --> Audit[Registro Automático na Tabela auditoria_lgpd]
        Audit --> CoreApp[Execução da Regra de Negócio]
    end
```

### 4.1. Conformidade com a LGPD (Lei 13.709/2018)
1. **Anonimização e Pseudonimização de Dados Sensíveis:**
   * CPF é submetido a hash determinístico **SHA-256** no backend antes de persistir/buscar (`cpf_hash`).
   * Para telas, relatórios e logs, utiliza-se a máscara `cpf_mascarado` (ex: `***.123.456-**`), impedindo vazamento de dados em telas de motoristas ou painéis compartilhados.
2. **Consentimento Explícito:**
   * Campo `consentimento_lgpd` obrigatório na aprovação do paciente.
3. **Trilha de Auditoria Imutável (`auditoria_lgpd`):**
   * Todo acesso visual ou modificação de prontuários, laudos e dados de pacientes é registrado com `usuario_id`, `ip_origem`, `acao` e `executado_em`.
4. **Armazenamento Seguro de Documentos (`arquivos_pacientes`):**
   * Upload de laudos armazenados fora do webroot público, com verificação de hash SHA-256 de integridade e acesso apenas via controller protegido por token JWT.

### 4.2. Rate Limiting Multi-Nível
* **Por IP (Global):** Limite de 60 requisições/minuto para rotas públicas (ex: login, status do bot).
* **Por Usuário / Operador:** Limite de 120 requisições/minuto para operações autenticadas.
* **Por Paciente / Telefone WhatsApp (Anti-Flood):** Limite de 10 mensagens por minuto no bot Baileys para evitar spam e sobrecarga.

---

## 5. Fluxo de Validação do Embarque (Motorista + Paciente)

1. **Agendamento & Geração de Voucher:**
   * Quando o paciente tem seu transporte confirmado pelo bot do WhatsApp ou pela secretaria, o sistema cria o registro em `viagens_passageiros` e gera um `codigo_embarque` único alfanumérico de alta legibilidade (ex: `NX-9412` ou QR Code).
   * O bot do WhatsApp envia a mensagem:
     > *"Olá, João! Sua viagem para o Hospital Geral amanhã às 06:00 está confirmada na Van 02 com o motorista Carlos. Seu código de embarque é: **NX-9412**. Apresente este código ao motorista para subir no veículo."*

2. **No Momento do Embarque:**
   * O motorista abre o painel web no celular (`/motorista/viagem-atual`).
   * O painel exibe a contagem de assentos (ex: *12/15 ocupados*) e a lista de passageiros com campos para digitar o código ou escanear o QR Code.
   * Ao informar `NX-9412`, o backend valida:
     1. Se o código pertence àquela viagem específica.
     2. Se o status é `AGENDADO` ou `CONFIRMADO_WPP`.
   * O sistema atualiza o status para `EMBARCADO`, grava o `horario_embarque` atual e notifica a central em tempo real.

---

## 6. Próximos Passos de Construção da API Spring Boot

1. **Configuração do `pom.xml`**:
   * Adicionar `spring-boot-starter-data-jpa`, `spring-boot-starter-security`, `spring-boot-starter-validation`, `jjwt` (ou `spring-security-oauth2-resource-server`), `bucket4j-core` e `flyway-core`.
2. **Criação das Migrations Flyway / DDL SQL**:
   * Scripts de criação das 13 tabelas com chaves estrangeiras, índices e constraints.
3. **Mapeamento das Entidades JPA & Repositories**:
   * Criação dos models com Lombok, validações (`@NotNull`, `@NotBlank`, `@Pattern`) e métodos de busca por `cpfHash` e `codigoEmbarque`.
4. **Módulo de Segurança & Filtros JWT**:
   * `SecurityConfig`, `JwtAuthenticationFilter`, `RateLimitingFilter`, `CustomUserDetailsService` e encoders BCrypt.
5. **Serviço de Alocação e Validação de Embarque**:
   * Endpoint `POST /api/v1/viagens/{viagemId}/validar-embarque` com verificação de capacidade.
6. **Módulo de Integração WhatsApp (Node.js Baileys Microservice / Webhook)**.
