package com.projeto.projeto.controller;

import com.projeto.projeto.crypto.CpfCryptoService;
import com.projeto.projeto.dto.PacienteCreateRequest;
import com.projeto.projeto.dto.PacienteResponse;
import com.projeto.projeto.dto.RejeicaoRequest;
import com.projeto.projeto.model.Empresa;
import com.projeto.projeto.model.Paciente;
import com.projeto.projeto.model.enums.PacienteStatusCadastro;
import com.projeto.projeto.repository.EmpresaRepository;
import com.projeto.projeto.repository.PacienteRepository;
import com.projeto.projeto.repository.UsuarioRepository;
import com.projeto.projeto.security.AuthenticatedPrincipal;
import com.projeto.projeto.security.TenantGuard;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/pacientes")
public class PacienteController {

    private final PacienteRepository pacienteRepository;
    private final EmpresaRepository empresaRepository;
    private final UsuarioRepository usuarioRepository;
    private final CpfCryptoService cpfCryptoService;
    private final TenantGuard tenantGuard;

    public PacienteController(PacienteRepository pacienteRepository, EmpresaRepository empresaRepository,
                               UsuarioRepository usuarioRepository, CpfCryptoService cpfCryptoService,
                               TenantGuard tenantGuard) {
        this.pacienteRepository = pacienteRepository;
        this.empresaRepository = empresaRepository;
        this.usuarioRepository = usuarioRepository;
        this.cpfCryptoService = cpfCryptoService;
        this.tenantGuard = tenantGuard;
    }

    @PostMapping
    public ResponseEntity<PacienteResponse> cadastrar(@Valid @RequestBody PacienteCreateRequest request) {
        Empresa empresa = empresaRepository.findById(request.empresaId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Empresa/organizacao nao encontrada"));

        if (pacienteRepository.findByTelefoneWhatsapp(request.telefoneWhatsapp()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Telefone ja cadastrado");
        }

        String cpfHash = cpfCryptoService.hashSha256(request.cpf());
        if (pacienteRepository.findByCpfHashSha256(cpfHash).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "CPF ja cadastrado");
        }

        Paciente paciente = Paciente.builder()
                .empresa(empresa)
                .nomeCompleto(request.nomeCompleto())
                .telefoneWhatsapp(request.telefoneWhatsapp())
                .cpfHashSha256(cpfHash)
                .cpfEncrypted(cpfCryptoService.encrypt(request.cpf()))
                .cpfMascarado(cpfCryptoService.mask(request.cpf()))
                .cartaoSus(request.cartaoSus())
                .dataNascimento(request.dataNascimento())
                .endereco(request.endereco())
                .bairro(request.bairro())
                .precisaAcompanhante(Boolean.TRUE.equals(request.precisaAcompanhante()))
                .precisaCadeiraRodas(Boolean.TRUE.equals(request.precisaCadeiraRodas()))
                .precisaMaca(Boolean.TRUE.equals(request.precisaMaca()))
                .observacoesMedicas(request.observacoesMedicas())
                .statusCadastro(PacienteStatusCadastro.PENDENTE_APROVACAO)
                .build();

        paciente = pacienteRepository.save(paciente);
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(paciente));
    }

    @GetMapping
    public List<PacienteResponse> listar(@AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireUsuario(principal);
        List<Paciente> pacientes = tenantGuard.isSuperAdmin(principal)
                ? pacienteRepository.findAll()
                : pacienteRepository.findByEmpresaId(principal.empresaId());
        return pacientes.stream().map(this::toResponse).toList();
    }

    @GetMapping("/me")
    public PacienteResponse me(@AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requirePaciente(principal);
        return toResponse(buscarOuFalhar(principal.id()));
    }

    @GetMapping("/{id}")
    public PacienteResponse buscar(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireUsuario(principal);
        Paciente paciente = buscarOuFalhar(id);
        tenantGuard.requireSameEmpresaOrSuperAdmin(principal, paciente.getEmpresa().getId());
        return toResponse(paciente);
    }

    @PatchMapping("/{id}/aprovar")
    public PacienteResponse aprovar(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireUsuario(principal);
        Paciente paciente = buscarOuFalhar(id);
        tenantGuard.requireSameEmpresaOrSuperAdmin(principal, paciente.getEmpresa().getId());
        if (paciente.getStatusCadastro() != PacienteStatusCadastro.PENDENTE_APROVACAO) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Paciente nao esta pendente de aprovacao (status atual: " + paciente.getStatusCadastro() + ")");
        }

        paciente.setStatusCadastro(PacienteStatusCadastro.APROVADO);
        paciente.setAprovadoPor(usuarioRepository.getReferenceById(principal.id()));
        paciente.setDataAprovacao(LocalDateTime.now());
        return toResponse(pacienteRepository.save(paciente));
    }

    @PatchMapping("/{id}/rejeitar")
    public PacienteResponse rejeitar(@PathVariable Long id, @RequestBody(required = false) RejeicaoRequest request,
                                      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireUsuario(principal);
        Paciente paciente = buscarOuFalhar(id);
        tenantGuard.requireSameEmpresaOrSuperAdmin(principal, paciente.getEmpresa().getId());
        if (paciente.getStatusCadastro() != PacienteStatusCadastro.PENDENTE_APROVACAO) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Paciente nao esta pendente de aprovacao (status atual: " + paciente.getStatusCadastro() + ")");
        }

        paciente.setStatusCadastro(PacienteStatusCadastro.REJEITADO);
        paciente.setMotivoRejeicaoBloqueio(request != null ? request.motivo() : null);
        return toResponse(pacienteRepository.save(paciente));
    }

    private Paciente buscarOuFalhar(Long id) {
        return pacienteRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Paciente nao encontrado"));
    }

    private PacienteResponse toResponse(Paciente paciente) {
        return new PacienteResponse(
                paciente.getId(),
                paciente.getEmpresa().getId(),
                paciente.getNomeCompleto(),
                paciente.getTelefoneWhatsapp(),
                paciente.getCpfMascarado(),
                paciente.getCartaoSus(),
                paciente.getDataNascimento(),
                paciente.getEndereco(),
                paciente.getBairro(),
                paciente.isPrecisaAcompanhante(),
                paciente.isPrecisaCadeiraRodas(),
                paciente.isPrecisaMaca(),
                paciente.getObservacoesMedicas(),
                paciente.getStatusCadastro().name()
        );
    }
}
