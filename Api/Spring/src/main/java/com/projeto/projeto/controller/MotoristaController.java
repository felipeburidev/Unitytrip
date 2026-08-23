package com.projeto.projeto.controller;

import com.projeto.projeto.crypto.CpfCryptoService;
import com.projeto.projeto.dto.GanhosResponse;
import com.projeto.projeto.dto.MotoristaCreateRequest;
import com.projeto.projeto.dto.MotoristaResponse;
import com.projeto.projeto.dto.ViagemResponse;
import com.projeto.projeto.model.Atendimento;
import com.projeto.projeto.model.Motorista;
import com.projeto.projeto.model.Veiculo;
import com.projeto.projeto.model.enums.MotoristaStatusAprovacao;
import com.projeto.projeto.model.enums.MotoristaStatusDisponibilidade;
import com.projeto.projeto.model.enums.StatusEmbarque;
import com.projeto.projeto.repository.AtendimentoRepository;
import com.projeto.projeto.repository.MotoristaRepository;
import com.projeto.projeto.repository.UsuarioRepository;
import com.projeto.projeto.repository.ViagemRepository;
import com.projeto.projeto.security.AuthenticatedPrincipal;
import com.projeto.projeto.security.TenantGuard;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/motoristas")
public class MotoristaController {

    private final MotoristaRepository motoristaRepository;
    private final UsuarioRepository usuarioRepository;
    private final ViagemRepository viagemRepository;
    private final AtendimentoRepository atendimentoRepository;
    private final PasswordEncoder passwordEncoder;
    private final CpfCryptoService cpfCryptoService;
    private final TenantGuard tenantGuard;

    public MotoristaController(MotoristaRepository motoristaRepository, UsuarioRepository usuarioRepository,
                                ViagemRepository viagemRepository, AtendimentoRepository atendimentoRepository,
                                PasswordEncoder passwordEncoder, CpfCryptoService cpfCryptoService,
                                TenantGuard tenantGuard) {
        this.motoristaRepository = motoristaRepository;
        this.usuarioRepository = usuarioRepository;
        this.viagemRepository = viagemRepository;
        this.atendimentoRepository = atendimentoRepository;
        this.passwordEncoder = passwordEncoder;
        this.cpfCryptoService = cpfCryptoService;
        this.tenantGuard = tenantGuard;
    }

    @PostMapping
    public ResponseEntity<MotoristaResponse> cadastrar(@Valid @RequestBody MotoristaCreateRequest request) {
        if (motoristaRepository.findByEmail(request.email()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail ja cadastrado");
        }
        String cpfHash = cpfCryptoService.hashSha256(request.cpf());
        if (motoristaRepository.findByCpfHashSha256(cpfHash).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "CPF ja cadastrado");
        }

        Motorista motorista = Motorista.builder()
                .nome(request.nome())
                .email(request.email())
                .senhaHash(passwordEncoder.encode(request.senha()))
                .cpfHashSha256(cpfHash)
                .cnh(request.cnh())
                .cnhCategoria(request.cnhCategoria())
                .cnhValidade(request.cnhValidade())
                .telefone(request.telefone())
                .chavePix(request.chavePix())
                .statusAprovacao(MotoristaStatusAprovacao.PENDENTE_APROVACAO)
                .statusDisponibilidade(MotoristaStatusDisponibilidade.FOLGA)
                .build();

        motorista = motoristaRepository.save(motorista);
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(motorista));
    }

    @GetMapping
    public List<MotoristaResponse> listar(@AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireSuperAdmin(principal);
        return motoristaRepository.findAll().stream().map(this::toResponse).toList();
    }

    @GetMapping("/me")
    public MotoristaResponse me(@AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireMotorista(principal);
        Motorista motorista = motoristaRepository.findById(principal.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Motorista nao encontrado"));
        return toResponse(motorista);
    }

    @GetMapping("/me/viagens")
    public List<ViagemResponse> minhasViagens(@RequestParam(required = false) LocalDate data,
                                                @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireMotorista(principal);
        LocalDate alvo = data != null ? data : LocalDate.now();
        return viagemRepository.findByMotoristaIdAndDataViagem(principal.id(), alvo).stream()
                .map(ViagemController::toResponse)
                .toList();
    }

    @GetMapping("/me/ganhos")
    public GanhosResponse meusGanhos(@AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireMotorista(principal);
        List<Atendimento> embarcados = atendimentoRepository
                .findByValidadoPorIdAndStatusEmbarque(principal.id(), StatusEmbarque.EMBARCADO);
        BigDecimal total = embarcados.stream()
                .map(Atendimento::getValorRepasseMotorista)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new GanhosResponse(embarcados.size(), total);
    }

    @PatchMapping("/{id}/aprovar")
    public MotoristaResponse aprovar(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireSuperAdmin(principal);
        Motorista motorista = buscarOuFalhar(id);
        if (motorista.getStatusAprovacao() != MotoristaStatusAprovacao.PENDENTE_APROVACAO) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Motorista nao esta pendente de aprovacao (status atual: " + motorista.getStatusAprovacao() + ")");
        }
        motorista.setStatusAprovacao(MotoristaStatusAprovacao.APROVADO);
        motorista.setStatusDisponibilidade(MotoristaStatusDisponibilidade.DISPONIVEL);
        motorista.setAprovadoPor(usuarioRepository.getReferenceById(principal.id()));
        return toResponse(motoristaRepository.save(motorista));
    }

    @PatchMapping("/{id}/rejeitar")
    public MotoristaResponse rejeitar(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireSuperAdmin(principal);
        Motorista motorista = buscarOuFalhar(id);
        if (motorista.getStatusAprovacao() != MotoristaStatusAprovacao.PENDENTE_APROVACAO) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Motorista nao esta pendente de aprovacao (status atual: " + motorista.getStatusAprovacao() + ")");
        }
        motorista.setStatusAprovacao(MotoristaStatusAprovacao.REJEITADO);
        motorista.setAprovadoPor(usuarioRepository.getReferenceById(principal.id()));
        return toResponse(motoristaRepository.save(motorista));
    }

    private Motorista buscarOuFalhar(Long id) {
        return motoristaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Motorista nao encontrado"));
    }

    private MotoristaResponse toResponse(Motorista motorista) {
        Veiculo veiculo = motorista.getVeiculoPadrao();
        return new MotoristaResponse(
                motorista.getId(),
                motorista.getNome(),
                motorista.getEmail(),
                motorista.getTelefone(),
                motorista.getCnh(),
                motorista.getCnhCategoria(),
                motorista.getStatusAprovacao().name(),
                motorista.getStatusDisponibilidade().name(),
                veiculo != null ? veiculo.getId() : null,
                veiculo != null ? veiculo.getPlaca() : null,
                veiculo != null ? veiculo.getModelo() : null,
                veiculo != null ? veiculo.getCapacidadePacientes() : null
        );
    }
}
