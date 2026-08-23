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
