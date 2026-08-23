# UnityTrip — Frontend (Hackathon)

Plataforma moderna, responsiva e acessível para gestão de transporte em saúde pública e privada (TFD - Tratamento Fora do Domicílio), conectando **Prefeituras**, **Secretarias de Saúde**, **Clínicas Especializadas** e **Motoristas Parceiros**.

O frontend foi construído em **React 19 + TypeScript + Vite + Tailwind CSS v4 + Lucide React + Axios + Sonner** e está totalmente integrado à API central desenvolvida em **Java Spring Boot**.

---

## 1. Tecnologias Utilizadas

- **React 19** & **TypeScript**
- **Vite 8**
- **Tailwind CSS v4** + `@tailwindcss/vite`
- **React Router Dom** (Navegação SPA e Guardas de Rota RBAC)
- **Axios** (Cliente HTTP centralizado com interceptor para JWT e tratamento de erros)
- **Lucide React** (Ícones modernos e consistentes)
- **Sonner** (Notificações toast de feedback)

---

## 2. Instalação e Execução

### Pré-requisitos
- Node.js >= 18.x
- npm >= 9.x

### Passos para rodar localmente

```bash
# 1. Instalar as dependências do projeto
npm install

# 2. Configurar a variável de ambiente (opcional, já configurada por padrão)
cp .env.example .env

# 3. Iniciar o servidor de desenvolvimento
npm run dev
```

A aplicação estará disponível em `http://localhost:5173`.

### Build de Produção

```bash
npm run build
npm run preview
```

---

## 3. Configuração da API

A URL do backend Spring Boot é gerenciada pela variável de ambiente `VITE_API_URL`.

- **Arquivo `.env`**:
```env
VITE_API_URL=http://172.31.6.52:8080
```

Se estiver executando o backend na mesma máquina, você pode alterar para `http://localhost:8080`.

---

## 4. Estrutura do Projeto

```text
src/
├── api/                   # Integração com o Backend Spring Boot
│   ├── client.ts          # Axios instance, baseURL, JWT header e interceptor de erro 401
│   ├── auth.ts            # Login de Usuários (Staff) e Motoristas
│   ├── empresas.ts        # Autocadastro, listagem, aprovação e suspensão de tenants
│   ├── usuarios.ts        # Listagem, cadastro de usuários e perfil do usuário logado
│   ├── motoristas.ts      # Autocadastro de motoristas, aprovação e perfil
│   ├── pacientes.ts       # Autocadastro público, listagem, aprovação e rejeição
│   ├── catalogos.ts       # Pontos de embarque (locais), destinos de saúde, horários e veículos
│   └── viagens.ts         # Despacho de viagens, alocação de passageiros e validação de embarque
│
├── types/                 # Interfaces e Tipos TypeScript
│   ├── auth.ts            # Tokens, Credenciais, CurrentUser e Papéis
│   ├── empresa.ts         # Organização, Tipo (PREFEITURA / CLINICA), Status
│   ├── usuario.ts         # Usuário, Perfil (SUPER_ADMIN, ADMIN_EMPRESA, etc.)
│   ├── motorista.ts       # Condutor, CNH, Categoria, PIX, Status
│   ├── paciente.ts        # Paciente, Necessidades Especiais, Status, CPF Mascarado
│   ├── catalogo.ts        # Locais, Destinos, Horários/Turnos, Veículos
│   └── viagem.ts          # Viagens, Atendimentos, Códigos de Embarque e Ganhos
│
├── contexts/
│   └── AuthContext.tsx    # Contexto global de autenticação com persistência em localStorage
│
├── components/
│   ├── ui/                # Componentes base (Button, Input, Select, Textarea, Checkbox, Badge, Card, Modal, Skeleton, Tabs)
│   ├── layout/            # Sidebar (Desktop e Mobile Drawer), Navbar com Ping da API, PageHeader, QuickStatsCard
│   └── feedback/          # StatusBadge, EmptyState, LoadingSpinner, ConfirmModal
│
├── layouts/
│   ├── AuthLayout.tsx     # Layout público com cabeçalho e rodapé institucional
│   ├── StaffLayout.tsx    # Layout interno de gestão (Sidebar fixa + Navbar + Conteúdo)
│   └── MotoristaLayout.tsx # Layout dedicado aos condutores parceiros
│
├── pages/
│   ├── public/            # LandingPage, LoginPage, CadastroEmpresa, CadastroMotorista, CadastroPaciente
│   ├── staff/             # Dashboard, Pacientes, Usuários, Minha Empresa, Empresas Admin, Motoristas Admin, Catálogos, Viagens, Perfil
│   ├── motorista/         # Dashboard do Motorista, Validador de Embarques, Extrato de Ganhos, Perfil & Veículo
│   ├── placeholders/      # Telas "Em Breve" com apresentação de roadmap (Atendimentos, Frotas, Alocação, GPS)
│   └── errors/            # 404 (Página Não Encontrada) e 403 (Acesso Restrito)
│
├── routes/
│   ├── AppRoutes.tsx      # Roteamento SPA
│   ├── ProtectedRoute.tsx # Guarda de autenticação
│   └── RoleRoute.tsx      # Guarda de nível de permissão (RBAC)
│
├── utils/
│   ├── cn.ts              # Utilitário clsx + tailwind-merge
│   ├── formatters.ts      # Máscaras de CPF, CNPJ, Telefone, Moeda (BRL) e Datas
│   └── errors.ts          # Tratamento de mensagens amigáveis de erro HTTP (400, 401, 403, 404, 409)
│
├── App.tsx                # Provedor de rotas, autenticação e Toaster
└── main.tsx
```

---

## 5. Como Funciona a Autenticação e Perfis

O sistema adota um modelo de **autenticação dupla** para atender à dinâmica multi-tenant e marketplace:

### 5.1 Usuários da Empresa / Staff
- **Endpoint:** `POST /api/auth/login`
- **Perfis suportados:**
  - `SUPER_ADMIN`: Administrador global da plataforma. Possui acesso irrestrito a todas as empresas, aprovação de motoristas, catálogos globais e despacho de viagens.
  - `ADMIN_EMPRESA`: Administrador da prefeitura ou clínica contratante. Gerencia os pacientes da sua localidade e cadastra novos operadores da sua equipe.
  - `OPERADOR`: Opera o dia a dia, consulta e autoriza fichas de pacientes.
  - `REGULADOR`: Responsável pela auditoria e validação médica de necessidades especiais (maca, cadeira de rodas, acompanhante).

### 5.2 Motoristas Parceiros
- **Endpoint:** `POST /api/motoristas/auth/login`
- **Perfil:** `MOTORISTA`
- Acessa o aplicativo do motorista para acompanhar viagens escaladas, iniciar/finalizar rotas, validar embarques através de código verbal informado pelo paciente e acompanhar os repasses financeiros acumulados.

---

## 6. Endpoints Utilizados no Backend

| Módulo | Método | Endpoint | Acesso | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| **Health** | `GET` | `/ping` | Público | Indicador ao vivo de disponibilidade do backend na Navbar |
| **Auth** | `POST` | `/api/auth/login` | Público | Login de Staff/Empresas |
| **Auth** | `POST` | `/api/motoristas/auth/login` | Público | Login de Motoristas |
| **Empresas** | `POST` | `/api/empresas` | Público | Autocadastro de Prefeituras e Clínicas |
| **Empresas** | `GET` | `/api/empresas` | SUPER_ADMIN | Listagem global de organizações cadastradas |
| **Empresas** | `GET` | `/api/empresas/{id}` | Staff / SUPER_ADMIN | Consulta detalhada do tenant e valor de repasse |
| **Empresas** | `PATCH` | `/api/empresas/{id}/aprovar` | SUPER_ADMIN | Aprovação de novos contratos de empresas |
| **Empresas** | `PATCH` | `/api/empresas/{id}/suspender` | SUPER_ADMIN | Suspensão temporária de acesso |
| **Usuários** | `GET` | `/api/usuarios` | Staff Autenticado | Listagem de usuários do tenant |
| **Usuários** | `POST` | `/api/usuarios` | Staff Autenticado | Criação de novos operadores e administradores |
| **Usuários** | `GET` | `/api/usuarios/me` | Staff Autenticado | Consulta de dados do próprio perfil |
| **Motoristas** | `POST` | `/api/motoristas` | Público | Autocadastro de motoristas parceiros com CNH e PIX |
| **Motoristas** | `GET` | `/api/motoristas` | SUPER_ADMIN | Listagem e auditoria de motoristas |
| **Motoristas** | `GET` | `/api/motoristas/me` | Motorista | Consulta de perfil profissional do condutor |
| **Motoristas** | `PATCH` | `/api/motoristas/{id}/aprovar` | SUPER_ADMIN | Liberação de motorista para realizar viagens |
| **Motoristas** | `PATCH` | `/api/motoristas/{id}/rejeitar` | SUPER_ADMIN | Recusa de cadastro profissional |
| **Pacientes** | `POST` | `/api/pacientes` | Público | Solicitação pública de cadastro de paciente (TFD) |
| **Pacientes** | `GET` | `/api/pacientes` | Staff Autenticado | Listagem com filtros por status e busca |
| **Pacientes** | `GET` | `/api/pacientes/{id}` | Staff Autenticado | Ficha detalhada com necessidades especiais |
| **Pacientes** | `PATCH` | `/api/pacientes/{id}/aprovar` | Staff Autenticado | Deferimento e liberação para alocação |
| **Pacientes** | `PATCH` | `/api/pacientes/{id}/rejeitar` | Staff Autenticado | Indeferimento com motivo opcional |
| **Catálogos** | `GET/POST` | `/api/locais` | Autenticado / SUPER_ADMIN | Gestão de pontos de embarque/partida |
| **Catálogos** | `GET/POST` | `/api/pontos-tratamento` | Autenticado / SUPER_ADMIN | Hospitais, Hemodiálise e Centros Oncológicos |
| **Catálogos** | `GET/POST` | `/api/horarios` | Autenticado / SUPER_ADMIN | Janelas de saída e turnos |
| **Catálogos** | `GET/POST` | `/api/veiculos` | Autenticado / Motorista | Cadastro de veículo padrão e acessibilidade |
| **Viagens** | `POST` | `/api/viagens` | SUPER_ADMIN | Programação e despacho de viagens |
| **Viagens** | `GET` | `/api/viagens?data=` | Autenticado | Consulta de viagens programadas para o dia |
| **Viagens** | `GET` | `/api/viagens/{id}` | Autenticado | Detalhes da viagem |
| **Viagens** | `PATCH` | `/api/viagens/{id}/iniciar` | Motorista | Inicia a rota (PROGRAMADA -> EM_ANDAMENTO) |
| **Viagens** | `PATCH` | `/api/viagens/{id}/finalizar` | Motorista | Conclui a rota (EM_ANDAMENTO -> CONCLUIDA) |
| **Viagens** | `GET` | `/api/motoristas/me/viagens` | Motorista | Viagens do dia escaladas para o condutor |
| **Atendimentos** | `POST` | `/api/viagens/{id}/passageiros` | Staff / SUPER_ADMIN | Aloca paciente e gera código de embarque |
| **Atendimentos** | `GET` | `/api/viagens/{id}/passageiros` | Autenticado | Lista passageiros (código oculto para motorista) |
| **Atendimentos** | `PATCH` | `.../validar-embarque` | Motorista | Valida embarque com código verbal `{ "codigo": "..." }` |
| **Atendimentos** | `PATCH` | `.../marcar-falta` | Motorista | Registra falta do paciente |
| **Ganhos** | `GET` | `/api/motoristas/me/ganhos` | Motorista | Soma ao vivo de repasses confirmados |

---

## 7. Conformidade com a LGPD e Segurança

- **CPF Mascarado:** O CPF enviado no cadastro de pacientes é gravado com criptografia e HMAC pelo backend e retornado pelo endpoint exclusivamente sob a chave `cpfMascarado` (`***.654.321-**`). O frontend nunca expõe CPFs completos em tabelas ou fichas.
- **Segurança no Embarque:** O motorista nunca visualiza o código de embarque previamente na tela. A validação exige que o paciente informe verbalmente a chave de 6 dígitos enviada no momento da alocação.
- **Isolamento Multi-Tenant:** Um operador ou administrador de uma empresa só visualiza e aprova pacientes associados à sua própria organização.
