package com.projeto.projeto.controller;

import com.projeto.projeto.dto.AtendimentoAllocateRequest;
import com.projeto.projeto.dto.AtendimentoResponse;
import com.projeto.projeto.dto.ValidarEmbarqueRequest;
import com.projeto.projeto.model.Atendimento;
import com.projeto.projeto.model.Paciente;
import com.projeto.projeto.model.Viagem;
import com.projeto.projeto.model.enums.PacienteStatusCadastro;
import com.projeto.projeto.model.enums.StatusEmbarque;
import com.projeto.projeto.model.enums.ViagemStatus;
import com.projeto.projeto.repository.AtendimentoRepository;
import com.projeto.projeto.repository.MotoristaRepository;
import com.projeto.projeto.repository.PacienteRepository;
import com.projeto.projeto.repository.ViagemRepository;
import com.projeto.projeto.security.AuthenticatedPrincipal;
import com.projeto.projeto.security.TenantGuard;
import com.projeto.projeto.service.AtendimentoAllocationService;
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
@RequestMapping("/api/viagens/{viagemId}/passageiros")
public class AtendimentoController {

    private final AtendimentoRepository atendimentoRepository;
    private final ViagemRepository viagemRepository;
    private final PacienteRepository pacienteRepository;
    private final MotoristaRepository motoristaRepository;
    private final AtendimentoAllocationService allocationService;
    private final TenantGuard tenantGuard;

    public AtendimentoController(AtendimentoRepository atendimentoRepository, ViagemRepository viagemRepository,
                                  PacienteRepository pacienteRepository, MotoristaRepository motoristaRepository,
                                  AtendimentoAllocationService allocationService, TenantGuard tenantGuard) {
        this.atendimentoRepository = atendimentoRepository;
        this.viagemRepository = viagemRepository;
        this.pacienteRepository = pacienteRepository;
        this.motoristaRepository = motoristaRepository;
        this.allocationService = allocationService;
        this.tenantGuard = tenantGuard;
    }

    @PostMapping
    public ResponseEntity<AtendimentoResponse> alocar(@PathVariable Long viagemId,
                                                         @Valid @RequestBody AtendimentoAllocateRequest request,
                                                         @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireUsuario(principal);

        Viagem viagem = viagemRepository.findById(viagemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Viagem nao encontrada"));
        if (viagem.getStatus() != ViagemStatus.PROGRAMADA) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Viagem nao esta mais aceitando passageiros");
        }

        Paciente paciente = pacienteRepository.findById(request.pacienteId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Paciente nao encontrado"));
        if (paciente.getStatusCadastro() != PacienteStatusCadastro.APROVADO) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Paciente ainda nao aprovado");
        }
        tenantGuard.requireSameEmpresaOrSuperAdmin(principal, paciente.getEmpresa().getId());

        Atendimento atendimento = allocationService.alocar(
                viagem, paciente, StatusEmbarque.AGENDADO,
                Boolean.TRUE.equals(request.temAcompanhante()), request.nomeAcompanhante(), request.cpfAcompanhante());

        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(atendimento));
    }

    @GetMapping
    public List<AtendimentoResponse> listar(@PathVariable Long viagemId,
                                              @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        Viagem viagem = viagemRepository.findById(viagemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Viagem nao encontrada"));

        List<Atendimento> atendimentos = atendimentoRepository.findByViagemId(viagemId);

        if ("MOTORISTA".equals(principal.tipo())) {
            if (!viagem.getMotorista().getId().equals(principal.id())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viagem nao pertence a este motorista");
            }
            // O motorista nao ve o codigo pronto: ele digita o que o paciente informa
            // verbalmente em /validar-embarque (ver secao 9.1 do SCHEMA_E_ARQUITETURA_NEXTTRIP.md).
            return atendimentos.stream().map(AtendimentoController::toResponseSemCodigo).toList();
        }

        tenantGuard.requireUsuario(principal);
        if (tenantGuard.isSuperAdmin(principal)) {
            return atendimentos.stream().map(AtendimentoController::toResponse).toList();
        }
        return atendimentos.stream()
                .filter(a -> a.getEmpresaPagadora().getId().equals(principal.empresaId()))
                .map(AtendimentoController::toResponse)
                .toList();
    }

    @PatchMapping("/{atendimentoId}/validar-embarque")
    public AtendimentoResponse validarEmbarque(@PathVariable Long viagemId, @PathVariable Long atendimentoId,
                                                 @Valid @RequestBody ValidarEmbarqueRequest request,
                                                 @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireMotorista(principal);
        Atendimento atendimento = buscarAtendimentoDaViagem(viagemId, atendimentoId, principal);

        if (!atendimento.getCodigoEmbarque().equalsIgnoreCase(request.codigo())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Codigo de embarque invalido");
        }
        if (atendimento.getStatusEmbarque() != StatusEmbarque.AGENDADO
                && atendimento.getStatusEmbarque() != StatusEmbarque.CONFIRMADO_WPP) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Passageiro nao esta apto para embarque");
        }

        atendimento.setStatusEmbarque(StatusEmbarque.EMBARCADO);
        atendimento.setDataHoraEmbarque(LocalDateTime.now());
        atendimento.setValidadoPor(motoristaRepository.getReferenceById(principal.id()));

        return toResponse(atendimentoRepository.save(atendimento));
    }

    @PatchMapping("/{atendimentoId}/marcar-falta")
    public AtendimentoResponse marcarFalta(@PathVariable Long viagemId, @PathVariable Long atendimentoId,
                                             @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireMotorista(principal);
        Atendimento atendimento = buscarAtendimentoDaViagem(viagemId, atendimentoId, principal);
        // "Faltou" so faz sentido depois que a viagem realmente saiu -- antes disso o
        // motorista nem esteve no ponto de embarque pra constatar a ausencia. Cancelamento
        // antecipado (paciente avisa antes) e um caso diferente (status CANCELADO_PACIENTE),
        // ainda sem endpoint proprio.
        if (atendimento.getViagem().getStatus() != ViagemStatus.EM_ANDAMENTO) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "So e possivel marcar falta com a viagem EM_ANDAMENTO (status atual: " + atendimento.getViagem().getStatus() + ")");
        }
        atendimento.setStatusEmbarque(StatusEmbarque.AUSENTE_FALTOU);
        return toResponse(atendimentoRepository.save(atendimento));
    }

    private Atendimento buscarAtendimentoDaViagem(Long viagemId, Long atendimentoId, AuthenticatedPrincipal principal) {
        Atendimento atendimento = atendimentoRepository.findById(atendimentoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Atendimento nao encontrado"));
        if (!atendimento.getViagem().getId().equals(viagemId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Atendimento nao pertence a esta viagem");
        }
        if (!atendimento.getViagem().getMotorista().getId().equals(principal.id())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viagem nao pertence a este motorista");
        }
        return atendimento;
    }

    static AtendimentoResponse toResponse(Atendimento atendimento) {
        return new AtendimentoResponse(
                atendimento.getId(),
                atendimento.getViagem().getId(),
                atendimento.getPaciente().getId(),
                atendimento.getPaciente().getNomeCompleto(),
                atendimento.getEmpresaPagadora().getId(),
                atendimento.getCodigoEmbarque(),
                atendimento.isTemAcompanhante(),
                atendimento.getStatusEmbarque().name(),
                atendimento.getDataHoraEmbarque(),
                atendimento.getValorCobradoEmpresa(),
                atendimento.getValorRepasseMotorista()
        );
    }

    private static AtendimentoResponse toResponseSemCodigo(Atendimento atendimento) {
        AtendimentoResponse completo = toResponse(atendimento);
        return new AtendimentoResponse(
                completo.id(), completo.viagemId(), completo.pacienteId(), completo.pacienteNome(),
                completo.empresaPagadoraId(), null, completo.temAcompanhante(), completo.statusEmbarque(),
                completo.dataHoraEmbarque(), completo.valorCobradoEmpresa(), completo.valorRepasseMotorista()
        );
    }
}
