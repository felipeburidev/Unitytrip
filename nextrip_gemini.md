# 🚀 NextTrip Gemini (`nextrip_gemini`) — Arquitetura de Dados, Segurança e Schema do Banco

> **Documento de Engenharia e Especificação Técnica**  
> **Identificador do Projeto:** `nextrip_gemini`  
> **Database:** `nextrip_gemini` (MySQL 8.0+) | **Stack:** Java 21 (Spring Boot), Node.js (Baileys Engine), Web Dashboard  
> **Conformidade:** LGPD (Lei Geral de Proteção de Dados - Lei nº 13.709/2018)

---

## 1. Visão Geral do Sistema e Fluxo Operacional

O **NextTrip Gemini** é uma plataforma inteligente para gestão, agendamento automatizado via WhatsApp, alocação de capacidade de frota e validação de embarque no transporte sanitário municipal e intermunicipal (TFD, hemodiálise, oncologia, consultas especializadas).

```mermaid
flowchart TD
    subgraph WhatsApp["📱 Canal WhatsApp (Baileys Engine)"]
        W1[Paciente envia mensagem para o WhatsApp] --> W2{Paciente Cadastrado e Aprovado?}
        W2 -- Não --> W3[Envia link de pré-cadastro Web / Fila de Aprovação da Central]
        W2 -- Sim --> W4[Menu Interativo: Solicitar Transporte / Ver Viagens]
        W4 --> W5[Bot consulta API Spring Boot]
    end

    subgraph Backend["⚙️ API Spring Boot (nextrip_gemini Core)"]
        W5 --> B1[Motor de Alocação de Viagens]
        B1 --> B2{Há vaga no veículo para o destino e horário?}
        B2 -- Sim --> B3[Vincula paciente à Viagem + Aloca Vagas + Gera Código de Embarque OTP]
        B2 -- Não --> B4[Notifica indisponibilidade / Entra na lista de remanejamento]
        B3 --> B5[Salva no MySQL nextrip_gemini + Dispara confirmação com Código via WhatsApp]
    end

    subgraph Operacao["🚐 Painel Web do Motorista & Embarque"]
        B3 --> D1[Painel do Motorista: Lista do dia e passageiros confirmados com códigos]
        D1 --> D2[Paciente chega ao veículo e informa o Código de Embarque]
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
        varchar perfil "ADMIN, OPERADOR, SUPERVISOR_SAUDE, MOTORISTA"
        boolean ativo
        datetime criado_em
    }

    PACIENTES {
        bigint id PK
        varchar nome
        varchar cpf_hash UK "SHA-256 determinístico para busca indexada"
        varchar cpf_mascarado "Ex: ***.456.789-**"
        varchar telefone_whatsapp UK
        varchar cartao_sus
        date data_nascimento
        boolean necessita_acompanhante "Ocupa +1 assento"
        boolean necessita_cadeirante "Exige rampa/acessibilidade"
        text observacoes_medicas
        varchar status "PENDENTE_APROVACAO, ATIVO, BLOQUEADO, INATIVO"
        boolean consentimento_lgpd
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
        varchar nome "Hospital / Clínica / Centro de Hemodiálise"
        varchar tipo "HOSPITAL, CLINICA_HEMODIALISE, ONCOLOGIA, POLICLINICA"
        varchar cidade
        varchar endereco
        decimal latitude
        decimal longitude
    }

    LOCAIS {
        bigint id PK
        varchar nome "Ponto de Embarque / Posto de Saúde / Terminal"
        varchar cidade
        varchar endereco_referencia
    }

    TRATAMENTOS_PACIENTES {
        bigint id PK
        bigint paciente_id FK
        bigint ponto_tratamento_id FK
        bigint patologia_id FK
        varchar frequencia "SEGUNDA_QUARTA_SEXTA, TERCA_QUINTA_SABADO, DIARIO_UTIL, SEMANAL, EVENTUAL"
        varchar turno "MANHA, TARDE, NOITE"
        time horario_atendimento
        date data_inicio
        date data_termino
        boolean ativo
    }

    MOTORISTAS {
        bigint id PK
        bigint usuario_id FK "Vínculo com login Web"
        varchar nome
        varchar cnh
        varchar categoria_cnh "D ou E"
        varchar telefone
        varchar status_disponibilidade "DISPONIVEL, EM_VIAGEM, FOLGA, LICENCA"
        boolean ativo
    }

    VEICULOS {
        bigint id PK
        varchar placa UK
        varchar modelo
        varchar marca
        varchar tipo_veiculo "VAN, MICRO_ONIBUS, AMBULANCIA_ELETIVA, CARRO"
        int capacidade_passageiros "Limite máximo estrito de assentos"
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
        varchar codigo_embarque UK "Código OTP único (ex: NX-8492)"
        boolean possui_acompanhante
        varchar nome_acompanhante
        bigint local_embarque_id FK
        bigint ponto_destino_id FK
        varchar status_embarque "AGENDADO, CONFIRMADO_WPP, EMBARCADO, FALTOU, CANCELADO"
        datetime horario_embarque
    }

    ARQUIVOS_PACIENTES {
        bigint id PK
        bigint paciente_id FK
        varchar tipo_documento "LAUDO_MEDICO, COMPROVANTE_RESIDENCIA, DOCUMENTO_IDENTIDADE, TERMO_LGPD"
        varchar nome_original
        varchar caminho_armazenamento
        varchar hash_integridade "SHA-256 do arquivo"
        bigint tamanho_bytes
        datetime enviado_em
    }

    AUDITORIA_LGPD {
        bigint id PK
        bigint usuario_id FK
        bigint paciente_id FK
        varchar acao "ACESSO_VISUALIZACAO, CADASTRO, EDICAO, EXCLUSAO, EXPORTACAO_RELATORIO, VALIDACAO_EMBARQUE"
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
    VEICULOS ||--o{ VIAGENS : "alocado em"
    PONTOS_TRATAMENTO ||--o{ VIAGENS : "destino de"
    VIAGENS ||--o{ VIAGENS_PASSAGEIROS : "contém"
    PACIENTES ||--o{ VIAGENS_PASSAGEIROS : "embarca em"
    LOCAIS ||--o{ VIAGENS_PASSAGEIROS : "embarque em"
```

---

## 3. Dicionário de Dados do Banco `nextrip_gemini`

### 3.1. `usuarios` (Gestão de Acessos ao Sistema Web)
| Campo | Tipo | Restrições | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | PK, AUTO_INCREMENT | Identificador do usuário |
| `nome` | `VARCHAR(120)` | NOT NULL | Nome do servidor/operador |
| `email` | `VARCHAR(150)` | NOT NULL, UNIQUE | E-mail de login |
| `senha_hash` | `VARCHAR(255)` | NOT NULL | Criptografia **BCrypt** (salt 12) |
| `perfil` | `ENUM` | NOT NULL | `'ADMIN'`, `'OPERADOR'`, `'SUPERVISOR_SAUDE'`, `'MOTORISTA'` |
| `ativo` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | Status da conta |
| `criado_em` | `DATETIME` | NOT NULL, DEFAULT NOW | Data de cadastro |
| `atualizado_em` | `DATETIME` | NULL | Última alteração |

---

### 3.2. `pacientes` (Cadastro e Proteção LGPD)
| Campo | Tipo | Restrições | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | PK, AUTO_INCREMENT | Identificador do paciente |
| `nome` | `VARCHAR(150)` | NOT NULL | Nome completo |
| `cpf_hash` | `CHAR(64)` | NOT NULL, UNIQUE, INDEX | **Hash SHA-256** do CPF para pesquisa indexada segura em $O(1)$ |
| `cpf_mascarado` | `VARCHAR(14)` | NOT NULL | CPF protegido para exibição em tela (`***.456.789-**`) |
| `telefone_whatsapp` | `VARCHAR(20)` | NOT NULL, UNIQUE, INDEX | Número com DDI/DDD para o bot Baileys |
| `cartao_sus` | `VARCHAR(20)` | NULL | Número do Cartão SUS |
| `data_nascimento` | `DATE` | NOT NULL | Data de nascimento |
| `endereco_completo` | `VARCHAR(255)` | NULL | Endereço residencial |
| `bairro` | `VARCHAR(100)` | NULL | Bairro de residência |
| `necessita_acompanhante` | `BOOLEAN` | NOT NULL, DEFAULT FALSE | Sinaliza se ocupa 2 assentos na viagem |
| `necessita_cadeirante` | `BOOLEAN` | NOT NULL, DEFAULT FALSE | Exige veículo com plataforma/elevador |
| `observacoes_medicas` | `TEXT` | NULL | Recomendações e cuidados durante o trajeto |
| `status` | `ENUM` | NOT NULL, INDEX | `'PENDENTE_APROVACAO'`, `'ATIVO'`, `'BLOQUEADO'`, `'INATIVO'` |
| `consentimento_lgpd` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | Termo de consentimento registrado |
| `criado_em` | `DATETIME` | NOT NULL, DEFAULT NOW | Data de criação |

---

### 3.3. `patologias`
| Campo | Tipo | Restrições | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | PK, AUTO_INCREMENT | Identificador |
| `nome` | `VARCHAR(120)` | NOT NULL | Ex: "Hemodiálise", "Oncologia", "Fisioterapia" |
| `cid10` | `VARCHAR(10)` | NULL | Classificação CID-10 |
| `prioridade_alta` | `BOOLEAN` | NOT NULL, DEFAULT FALSE | Prioridade na alocação de veículos |
| `exige_acessibilidade`| `BOOLEAN` | NOT NULL, DEFAULT FALSE | Exige veículo adaptado |

---

### 3.4. `pacientes_patologias` (N:N)
| Campo | Tipo | Restrições | Descrição |
| :--- | :--- | :--- | :--- |
| `paciente_id` | `BIGINT` | PK, FK -> `pacientes.id` | Chave estrangeira |
| `patologia_id` | `BIGINT` | PK, FK -> `patologias.id` | Chave estrangeira |

---

### 3.5. `pontos_tratamento` (Destinos de Saúde)
| Campo | Tipo | Restrições | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | PK, AUTO_INCREMENT | Identificador |
| `nome` | `VARCHAR(150)` | NOT NULL | Nome da unidade de saúde |
| `tipo` | `ENUM` | NOT NULL | `'HOSPITAL'`, `'CLINICA_HEMODIALISE'`, `'ONCOLOGIA'`, `'POLICLINICA'`, `'LABORATORIO'` |
| `cidade` | `VARCHAR(100)` | NOT NULL, INDEX | Município de destino |
| `endereco` | `VARCHAR(255)` | NOT NULL | Endereço completo |
| `telefone_contato` | `VARCHAR(20)` | NULL | Telefone do hospital/clínica |
| `latitude` | `DECIMAL(10,8)` | NULL | Coordenada GPS |
| `longitude` | `DECIMAL(11,8)` | NULL | Coordenada GPS |
| `ativo` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | Status da unidade |

---

### 3.6. `locais` (Pontos de Coleta/Embarque no Município)
| Campo | Tipo | Restrições | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | PK, AUTO_INCREMENT | Identificador |
| `nome` | `VARCHAR(150)` | NOT NULL | Ex: "Praça Central", "UBS Centro", "Rodoviária" |
| `cidade` | `VARCHAR(100)` | NOT NULL | Município de origem |
| `endereco_referencia`| `VARCHAR(255)` | NULL | Ponto de referência |
| `ativo` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | Status do local |

---

### 3.7. `tratamentos_pacientes` (Frequência & Recorrência)
| Campo | Tipo | Restrições | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | PK, AUTO_INCREMENT | Identificador |
| `paciente_id` | `BIGINT` | FK -> `pacientes.id` | Paciente em tratamento |
| `ponto_tratamento_id` | `BIGINT` | FK -> `pontos_tratamento.id` | Destino |
| `patologia_id` | `BIGINT` | FK -> `patologias.id` | Especialidade |
| `frequencia` | `ENUM` | NOT NULL | `'SEGUNDA_QUARTA_SEXTA'`, `'TERCA_QUINTA_SABADO'`, `'DIARIO_UTIL'`, `'SEMANAL'`, `'EVENTUAL'` |
| `turno` | `ENUM` | NOT NULL | `'MANHA'`, `'TARDE'`, `'NOITE'` |
| `horario_atendimento`| `TIME` | NOT NULL | Horário da sessão/consulta |
| `data_inicio` | `DATE` | NOT NULL | Data de início do ciclo |
| `data_termino` | `DATE` | NULL | Data de encerramento prevista |
| `ativo` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | Status do tratamento |

---

### 3.8. `motoristas`
| Campo | Tipo | Restrições | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | PK, AUTO_INCREMENT | Identificador |
| `usuario_id` | `BIGINT` | FK -> `usuarios.id`, UNIQUE, NULL | Vínculo com login web do motorista |
| `nome` | `VARCHAR(120)` | NOT NULL | Nome do motorista |
| `cnh` | `VARCHAR(20)` | NOT NULL | Registro da CNH |
| `categoria_cnh` | `VARCHAR(5)` | NOT NULL, DEFAULT 'D' | Categoria de habilitação |
| `telefone` | `VARCHAR(20)` | NOT NULL | Telefone celular / WhatsApp |
| `status_disponibilidade`| `ENUM` | NOT NULL | `'DISPONIVEL'`, `'EM_VIAGEM'`, `'FOLGA'`, `'LICENCA'` |
| `ativo` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | Status operacional |

---

### 3.9. `veiculos` (Controle Estrito de Assentos)
| Campo | Tipo | Restrições | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | PK, AUTO_INCREMENT | Identificador |
| `placa` | `VARCHAR(10)` | NOT NULL, UNIQUE | Placa do veículo |
| `modelo` | `VARCHAR(80)` | NOT NULL | Ex: "Mercedes Sprinter 416", "Renault Master" |
| `marca` | `VARCHAR(50)` | NOT NULL | Montadora |
| `tipo_veiculo` | `ENUM` | NOT NULL | `'VAN'`, `'MICRO_ONIBUS'`, `'AMBULANCIA_ELETIVA'`, `'CARRO'` |
| `capacidade_passageiros`| `INT` | NOT NULL | **Capacidade máxima de assentos** (limite rígido de ocupação) |
| `acessivel_cadeirante`| `BOOLEAN` | NOT NULL, DEFAULT FALSE | Possui rampa/elevador |
| `status` | `ENUM` | NOT NULL | `'OPERACIONAL'`, `'MANUTENCAO'`, `'INATIVO'` |
| `criado_em` | `DATETIME` | NOT NULL, DEFAULT NOW | Data de inclusão na frota |

---

### 3.10. `viagens` (Grade Operacional Diária)
| Campo | Tipo | Restrições | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | PK, AUTO_INCREMENT | Identificador |
| `motorista_id` | `BIGINT` | FK -> `motoristas.id` | Motorista escalado |
| `veiculo_id` | `BIGINT` | FK -> `veiculos.id` | Veículo escalado |
| `ponto_tratamento_id` | `BIGINT` | FK -> `pontos_tratamento.id`, NULL | Destino principal |
| `data_viagem` | `DATE` | NOT NULL, INDEX | Data de realização da rota |
| `horario_saida` | `TIME` | NOT NULL | Horário de partida da cidade |
| `horario_retorno_estimado`| `TIME` | NULL | Previsão de retorno |
| `capacidade_total` | `INT` | NOT NULL | Assentos totais disponíveis no veículo |
| `vagas_ocupadas` | `INT` | NOT NULL, DEFAULT 0 | Total de vagas ocupadas (incluindo acompanhantes) |
| `status` | `ENUM` | NOT NULL, INDEX | `'PROGRAMADA'`, `'EM_ANDAMENTO'`, `'FINALIZADA'`, `'CANCELADA'` |
| `observacoes` | `VARCHAR(255)` | NULL | Instruções específicas para a equipe |
| `criado_em` | `DATETIME` | NOT NULL, DEFAULT NOW | Data de criação |

---

### 3.11. `viagens_passageiros` (Embarques & Código de Validação OTP)
| Campo | Tipo | Restrições | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | PK, AUTO_INCREMENT | Identificador do bilhete de embarque |
| `viagem_id` | `BIGINT` | FK -> `viagens.id` | Viagem vinculada |
| `paciente_id` | `BIGINT` | FK -> `pacientes.id` | Paciente alocado |
| `codigo_embarque` | `VARCHAR(12)` | NOT NULL, UNIQUE, INDEX | **Código Único de Embarque** (ex: `NX-8492`) |
| `possui_acompanhante` | `BOOLEAN` | NOT NULL, DEFAULT FALSE | Se consome +1 vaga no veículo |
| `nome_acompanhante` | `VARCHAR(120)` | NULL | Nome do acompanhante |
| `local_embarque_id` | `BIGINT` | FK -> `locais.id`, NULL | Local de coleta |
| `ponto_destino_id` | `BIGINT` | FK -> `pontos_tratamento.id`, NULL | Destino específico do paciente |
| `status_embarque` | `ENUM` | NOT NULL, INDEX | `'AGENDADO'`, `'CONFIRMADO_WPP'`, `'EMBARCADO'`, `'FALTOU'`, `'CANCELADO'` |
| `horario_embarque` | `DATETIME` | NULL | **Timestamp exato em que o motorista validou o código** |
| `criado_em` | `DATETIME` | NOT NULL, DEFAULT NOW | Data da reserva |

---

### 3.12. `arquivos_pacientes` (Laudos, Documentos e Termos LGPD)
| Campo | Tipo | Restrições | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | PK, AUTO_INCREMENT | Identificador |
| `paciente_id` | `BIGINT` | FK -> `pacientes.id` | Paciente dono do arquivo |
| `tipo_documento` | `ENUM` | NOT NULL | `'LAUDO_MEDICO'`, `'COMPROVANTE_RESIDENCIA'`, `'DOCUMENTO_IDENTIDADE'`, `'TERMO_LGPD'` |
| `nome_original` | `VARCHAR(255)` | NOT NULL | Nome do arquivo original |
| `caminho_armazenamento`| `VARCHAR(500)` | NOT NULL | URI segura de armazenamento |
| `hash_integridade` | `CHAR(64)` | NOT NULL | Hash SHA-256 para garantia de integridade |
| `tamanho_bytes` | `BIGINT` | NOT NULL | Tamanho do arquivo |
| `enviado_em` | `DATETIME` | NOT NULL, DEFAULT NOW | Data do upload |

---

### 3.13. `auditoria_lgpd` (Trilha de Auditoria Obrigatória)
| Campo | Tipo | Restrições | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | PK, AUTO_INCREMENT | Identificador do log |
| `usuario_id` | `BIGINT` | FK -> `usuarios.id`, NULL | Usuário que executou a ação |
| `paciente_id` | `BIGINT` | FK -> `pacientes.id`, NULL | Paciente cujo dado foi acessado |
| `acao` | `ENUM` | NOT NULL | `'ACESSO_VISUALIZACAO'`, `'CADASTRO'`, `'EDICAO'`, `'EXCLUSAO'`, `'EXPORTACAO_RELATORIO'`, `'VALIDACAO_EMBARQUE'` |
| `ip_origem` | `VARCHAR(45)` | NOT NULL | Endereço IP do solicitante |
| `detalhes` | `TEXT` | NULL | Resumo da ação executada |
| `executado_em` | `DATETIME` | NOT NULL, DEFAULT NOW, INDEX | Timestamp imutável |

---

## 4. Regras de Negócio e Mecanismos de Segurança

### 4.1. Validação de Capacidade do Veículo
* No momento da alocação do paciente na viagem:
  $$\text{Vagas Requeridas} = 1 + (\text{se possui\_acompanhante} \rightarrow 1 \text{ senão } 0)$$
  $$\text{Vagas Ocupadas Futuras} = \text{vagas\_ocupadas} + \text{Vagas Requeridas}$$
* Se $\text{Vagas Ocupadas Futuras} > \text{capacidade\_total}$, o sistema rejeita a inclusão imediata e coloca a solicitação na fila de espera/remanejamento.

### 4.2. Segurança e LGPD
1. **CPF Seguro:** 
   * Campo `cpf_hash` é gerado via SHA-256 no backend para permitir buscas rápidas sem manter CPFs brutos desprotegidos.
   * Campo `cpf_mascarado` (`***.456.789-**`) é utilizado para toda exibição pública e operacional.
2. **Senhas:** Criptografadas com BCrypt (fator de custo 12).
3. **Autenticação:** JWT Stateless com RBAC (`ADMIN`, `OPERADOR`, `SUPERVISOR_SAUDE`, `MOTORISTA`).
4. **Rate Limiting:**
   * Global por IP: máx. 60 requisições/minuto.
   * Por Usuário: máx. 120 requisições/minuto.
   * Por Telefone no Bot WhatsApp: máx. 10 mensagens/minuto para proteção anti-flood.
