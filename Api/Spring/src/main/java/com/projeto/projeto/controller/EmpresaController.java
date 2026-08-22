package com.projeto.projeto.controller;

import com.projeto.projeto.dto.CanalResponse;
import com.projeto.projeto.dto.EmpresaCreateRequest;
import com.projeto.projeto.dto.EmpresaPublicaResponse;
import com.projeto.projeto.dto.EmpresaResponse;
import com.projeto.projeto.dto.SessaoWhatsappResponse;
import com.projeto.projeto.model.Empresa;
import com.projeto.projeto.model.Usuario;
import com.projeto.projeto.model.WhatsappCanalEmpresa;
import com.projeto.projeto.model.enums.EmpresaStatus;
import com.projeto.projeto.model.enums.EmpresaTipo;
import com.projeto.projeto.model.enums.StatusConexaoWhatsapp;
import com.projeto.projeto.model.enums.UsuarioPerfil;
import com.projeto.projeto.model.enums.UsuarioStatus;
import com.projeto.projeto.repository.EmpresaRepository;
import com.projeto.projeto.repository.UsuarioRepository;
import com.projeto.projeto.repository.WhatsappCanalEmpresaRepository;
import com.projeto.projeto.security.AuthenticatedPrincipal;
import com.projeto.projeto.security.TenantGuard;
import com.projeto.projeto.service.BotClient;
import jakarta.persistence.EntityManager;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/empresas")
public class EmpresaController {

    private static final BigDecimal COMISSAO_PADRAO_PLATAFORMA = new BigDecimal("20.00");

    private final EmpresaRepository empresaRepository;
    private final UsuarioRepository usuarioRepository;
    private final WhatsappCanalEmpresaRepository canalRepository;
    private final PasswordEncoder passwordEncoder;
    private final TenantGuard tenantGuard;
    private final EntityManager entityManager;
    private final BotClient botClient;

    public EmpresaController(EmpresaRepository empresaRepository, UsuarioRepository usuarioRepository,
                              WhatsappCanalEmpresaRepository canalRepository, PasswordEncoder passwordEncoder,
                              TenantGuard tenantGuard, EntityManager entityManager, BotClient botClient) {
        this.botClient = botClient;
        this.empresaRepository = empresaRepository;
        this.usuarioRepository = usuarioRepository;
        this.canalRepository = canalRepository;
        this.passwordEncoder = passwordEncoder;
        this.tenantGuard = tenantGuard;
        this.entityManager = entityManager;
    }

    /**
     * Autocadastro completo de município/clínica: cria a empresa
     * (PENDENTE_APROVACAO) e, no mesmo passo, o primeiro usuário
     * ADMIN_EMPRESA que vai gerenciá-la — com a senha passando pelo
     * PasswordEncoder real (BCrypt), não por um hash inserido manualmente.
     */
    @Transactional
    @PostMapping
    public ResponseEntity<EmpresaResponse> cadastrar(@Valid @RequestBody EmpresaCreateRequest request) {
        if (empresaRepository.findByCnpj(request.cnpj()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "CNPJ ja cadastrado");
        }
        if (usuarioRepository.findByEmail(request.adminEmail()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail do administrador ja cadastrado");
        }

        Empresa empresa = Empresa.builder()
                .nome(request.nome())
                .tipo(parseTipo(request.tipo()))
                .cnpj(request.cnpj())
                .cidade(request.cidade())
                .estado(request.estado())
                .emailContato(request.emailContato())
                .telefoneContato(request.telefoneContato())
                .valorPadraoRepasseMotorista(request.valorPadraoRepasseMotorista())
                .percentualComissaoPlataforma(COMISSAO_PADRAO_PLATAFORMA)
                .status(EmpresaStatus.PENDENTE_APROVACAO)
                .build();
        empresa = empresaRepository.save(empresa);
        // criado_em/atualizado_em sao preenchidos pelo MySQL (DEFAULT CURRENT_TIMESTAMP),
        // insertable=false no mapeamento. Dentro da mesma transacao, findById() so devolveria
        // a instancia ja em cache no persistence context (L1) sem novo SELECT -- entityManager
        // .refresh() e o jeito de forcar a releitura do banco.
        entityManager.flush();
        entityManager.refresh(empresa);

        Usuario admin = Usuario.builder()
                .empresa(empresa)
                .nome(request.adminNome())
                .email(request.adminEmail())
                .senhaHash(passwordEncoder.encode(request.adminSenha()))
                .perfil(UsuarioPerfil.ADMIN_EMPRESA)
                .status(UsuarioStatus.ATIVO)
                .build();
        admin = usuarioRepository.save(admin);

        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(empresa, admin));
    }

    @GetMapping
    public List<EmpresaResponse> listar(@AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireSuperAdmin(principal);
        return empresaRepository.findAll().stream().map(this::toResponse).toList();
    }

    /**
     * Listagem publica (sem autenticacao) so com o essencial para popular
     * um combo/lista de selecao no cadastro de paciente -- o paciente
     * escolhe a empresa pelo nome, sem precisar saber o ID. So retorna
     * empresas ATIVA (nao faz sentido oferecer uma PENDENTE_APROVACAO ou
     * SUSPENSA como opcao de cadastro).
     */
    @GetMapping("/publicas")
    public List<EmpresaPublicaResponse> listarPublicas() {
        return empresaRepository.findByStatus(EmpresaStatus.ATIVA).stream()
                .map(e -> new EmpresaPublicaResponse(e.getId(), e.getNome(), e.getTipo().name(), e.getCidade(), e.getEstado()))
                .toList();
    }

    @GetMapping("/{id}")
    public EmpresaResponse buscar(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        // Existencia checada antes do tenant, para bater com o padrao do resto da API
        // (Paciente/Motorista/Viagem/Atendimento). Antes fazia o contrario (tenant primeiro,
        // comparando o path id direto sem consultar o banco) e retornava 403 tambem para ID
        // inexistente -- inconsistente com o resto dos controllers.
        Empresa empresa = buscarOuFalhar(id);
        tenantGuard.requireSameEmpresaOrSuperAdmin(principal, id);
        return toResponse(empresa);
    }

    /**
     * Registro DURAVEL de qual numero esta pareado com a empresa (fica no
     * banco, sobrevive a reinicio do Node) -- pro painel confirmar o status
     * sem precisar reiniciar sessao, ex. depois de recarregar a pagina.
     * Para o QR/pareamento ao vivo, ver /canal-whatsapp/iniciar e /qr abaixo.
     */
    @GetMapping("/{id}/canal-whatsapp")
    public CanalResponse canalWhatsapp(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        Empresa empresa = buscarOuFalhar(id);
        tenantGuard.requireSameEmpresaOrSuperAdmin(principal, id);

        return canalRepository.findByEmpresaId(id)
                .map(canal -> new CanalResponse(id, empresa.getNome(), canal.getStatusConexao().name()))
                .orElseGet(() -> new CanalResponse(id, empresa.getNome(), StatusConexaoWhatsapp.DESCONECTADO.name()));
    }

    /**
     * A partir daqui, tres rotas que o Spring proxia para o microservico
     * Node (Bot/) -- o frontend so fala com a API Spring (JWT normal,
     * tenant-scoped), nunca direto com o Node. O Node fica so acessivel
     * a partir do Spring, autenticado pela mesma X-API-Key da integracao
     * WhatsApp (ver BotClient).
     */
    @PostMapping("/{id}/canal-whatsapp/iniciar")
    public SessaoWhatsappResponse iniciarWhatsapp(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        buscarOuFalhar(id);
        tenantGuard.requireSameEmpresaOrSuperAdmin(principal, id);
        return botClient.iniciarSessao(id);
    }

    /** Painel faz polling aqui (a cada poucos segundos) enquanto aguarda o scan do QR. */
    @GetMapping("/{id}/canal-whatsapp/qr")
    public SessaoWhatsappResponse statusWhatsapp(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        buscarOuFalhar(id);
        tenantGuard.requireSameEmpresaOrSuperAdmin(principal, id);
        return botClient.statusSessao(id);
    }

    @PostMapping("/{id}/canal-whatsapp/encerrar")
    public SessaoWhatsappResponse encerrarWhatsapp(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        buscarOuFalhar(id);
        tenantGuard.requireSameEmpresaOrSuperAdmin(principal, id);
        return botClient.encerrarSessao(id);
    }

    @PatchMapping("/{id}/aprovar")
    public EmpresaResponse aprovar(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireSuperAdmin(principal);
        Empresa empresa = buscarOuFalhar(id);
        // "aprovar" tambem reativa uma empresa SUSPENSA -- sem isso nao existia NENHUM
        // caminho para trazer uma empresa suspensa de volta a ATIVA.
        if (empresa.getStatus() != EmpresaStatus.PENDENTE_APROVACAO && empresa.getStatus() != EmpresaStatus.SUSPENSA) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Empresa nao esta pendente de aprovacao nem suspensa (status atual: " + empresa.getStatus() + ")");
        }
        empresa.setStatus(EmpresaStatus.ATIVA);
        return toResponse(empresaRepository.save(empresa));
    }

    @PatchMapping("/{id}/suspender")
    public EmpresaResponse suspender(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireSuperAdmin(principal);
        Empresa empresa = buscarOuFalhar(id);
        if (empresa.getStatus() != EmpresaStatus.ATIVA) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Somente empresa ATIVA pode ser suspensa (status atual: " + empresa.getStatus() + ")");
        }
        empresa.setStatus(EmpresaStatus.SUSPENSA);
        return toResponse(empresaRepository.save(empresa));
    }

    private Empresa buscarOuFalhar(Long id) {
        return empresaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Empresa nao encontrada"));
    }

    private EmpresaTipo parseTipo(String tipo) {
        try {
            return EmpresaTipo.valueOf(tipo);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tipo de empresa invalido: " + tipo);
        }
    }

    private EmpresaResponse toResponse(Empresa empresa) {
        return toResponse(empresa, null);
    }

    private EmpresaResponse toResponse(Empresa empresa, Usuario admin) {
        return new EmpresaResponse(
                empresa.getId(),
                empresa.getNome(),
                empresa.getTipo().name(),
                empresa.getCnpj(),
                empresa.getCidade(),
                empresa.getEstado(),
                empresa.getStatus().name(),
                empresa.getValorPadraoRepasseMotorista(),
                empresa.getPercentualComissaoPlataforma(),
                empresa.getCriadoEm(),
                admin != null ? admin.getId() : null,
                admin != null ? admin.getEmail() : null
        );
    }
}
