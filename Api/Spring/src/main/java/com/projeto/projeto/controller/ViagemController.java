package com.projeto.projeto.controller;

import com.projeto.projeto.dto.ViagemCreateRequest;
import com.projeto.projeto.dto.ViagemResponse;
import com.projeto.projeto.model.Horario;
import com.projeto.projeto.model.Local;
import com.projeto.projeto.model.Motorista;
import com.projeto.projeto.model.PontoTratamento;
import com.projeto.projeto.model.Veiculo;
import com.projeto.projeto.model.Viagem;
import com.projeto.projeto.model.enums.MotoristaStatusAprovacao;
import com.projeto.projeto.model.enums.ViagemStatus;
import com.projeto.projeto.repository.HorarioRepository;
import com.projeto.projeto.repository.LocalRepository;
import com.projeto.projeto.repository.MotoristaRepository;
import com.projeto.projeto.repository.PontoTratamentoRepository;
import com.projeto.projeto.repository.VeiculoRepository;
import com.projeto.projeto.repository.ViagemRepository;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

@RestController
@RequestMapping("/api/viagens")
public class ViagemController {

    private final ViagemRepository viagemRepository;
    private final HorarioRepository horarioRepository;
    private final MotoristaRepository motoristaRepository;
    private final VeiculoRepository veiculoRepository;
    private final LocalRepository localRepository;
    private final PontoTratamentoRepository pontoTratamentoRepository;
    private final TenantGuard tenantGuard;

    public ViagemController(ViagemRepository viagemRepository, HorarioRepository horarioRepository,
                             MotoristaRepository motoristaRepository, VeiculoRepository veiculoRepository,
                             LocalRepository localRepository, PontoTratamentoRepository pontoTratamentoRepository,
                             TenantGuard tenantGuard) {
        this.viagemRepository = viagemRepository;
        this.horarioRepository = horarioRepository;
        this.motoristaRepository = motoristaRepository;
        this.veiculoRepository = veiculoRepository;
        this.localRepository = localRepository;
        this.pontoTratamentoRepository = pontoTratamentoRepository;
        this.tenantGuard = tenantGuard;
    }

    @PostMapping
    public ResponseEntity<ViagemResponse> cadastrar(@Valid @RequestBody ViagemCreateRequest request,
                                                       @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireSuperAdmin(principal);

        Horario horario = horarioRepository.findById(request.horarioId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Horario nao encontrado"));
        Motorista motorista = motoristaRepository.findById(request.motoristaId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Motorista nao encontrado"));
        if (motorista.getStatusAprovacao() != MotoristaStatusAprovacao.APROVADO) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Motorista ainda nao aprovado");
        }
        Veiculo veiculo = veiculoRepository.findById(request.veiculoId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Veiculo nao encontrado"));
        Local localOrigem = localRepository.findById(request.localOrigemId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Local de origem nao encontrado"));
        PontoTratamento destino = pontoTratamentoRepository.findById(request.pontoTratamentoDestinoId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ponto de tratamento nao encontrado"));

        Viagem viagem = Viagem.builder()
                .codigoViagem(gerarCodigoViagem(request.dataViagem()))
                .dataViagem(request.dataViagem())
                .horario(horario)
                .motorista(motorista)
                .veiculo(veiculo)
                .localOrigem(localOrigem)
                .pontoTratamentoDestino(destino)
                .vagasTotais(veiculo.getCapacidadePacientes())
                .vagasOcupadas(0)
                .status(ViagemStatus.PROGRAMADA)
                .build();

        viagem = viagemRepository.save(viagem);
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(viagem));
    }

    @GetMapping
    public List<ViagemResponse> listar(@RequestParam(required = false) LocalDate data) {
        List<Viagem> viagens = viagemRepository.findAll();
        if (data != null) {
            viagens = viagens.stream().filter(v -> v.getDataViagem().equals(data)).toList();
        }
        return viagens.stream().map(ViagemController::toResponse).toList();
    }

    @GetMapping("/{id}")
    public ViagemResponse buscar(@PathVariable Long id) {
        return toResponse(buscarOuFalhar(id));
    }

    @PatchMapping("/{id}/iniciar")
    public ViagemResponse iniciar(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireMotorista(principal);
        Viagem viagem = buscarOuFalhar(id);
        garantirMotoristaDaViagem(viagem, principal);
        if (viagem.getStatus() != ViagemStatus.PROGRAMADA) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Viagem nao esta programada");
        }
        viagem.setStatus(ViagemStatus.EM_ANDAMENTO);
        return toResponse(viagemRepository.save(viagem));
    }

    @PatchMapping("/{id}/finalizar")
    public ViagemResponse finalizar(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireMotorista(principal);
        Viagem viagem = buscarOuFalhar(id);
        garantirMotoristaDaViagem(viagem, principal);
        viagem.setStatus(ViagemStatus.CONCLUIDA);
        return toResponse(viagemRepository.save(viagem));
    }

    private void garantirMotoristaDaViagem(Viagem viagem, AuthenticatedPrincipal principal) {
        if (!viagem.getMotorista().getId().equals(principal.id())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viagem nao pertence a este motorista");
        }
    }

    private Viagem buscarOuFalhar(Long id) {
        return viagemRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Viagem nao encontrada"));
    }

    private String gerarCodigoViagem(LocalDate data) {
        String base = "VG-" + data.format(DateTimeFormatter.BASIC_ISO_DATE) + "-";
        String codigo;
        do {
            codigo = base + String.format("%04d", ThreadLocalRandom.current().nextInt(0, 10000));
        } while (viagemRepository.findByCodigoViagem(codigo).isPresent());
        return codigo;
    }

    static ViagemResponse toResponse(Viagem viagem) {
        return new ViagemResponse(
                viagem.getId(), viagem.getCodigoViagem(), viagem.getDataViagem(),
                viagem.getHorario().getHoraSaida(), viagem.getMotorista().getId(), viagem.getMotorista().getNome(),
                viagem.getVeiculo().getId(), viagem.getVeiculo().getPlaca(),
                viagem.getLocalOrigem().getId(),
                viagem.getPontoTratamentoDestino().getId(), viagem.getPontoTratamentoDestino().getNome(),
                viagem.getVagasTotais(), viagem.getVagasOcupadas(), viagem.getStatus().name()
        );
    }
}
