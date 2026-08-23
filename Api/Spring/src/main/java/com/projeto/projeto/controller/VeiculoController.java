package com.projeto.projeto.controller;

import com.projeto.projeto.dto.VeiculoCreateRequest;
import com.projeto.projeto.dto.VeiculoResponse;
import com.projeto.projeto.model.Motorista;
import com.projeto.projeto.model.Veiculo;
import com.projeto.projeto.model.enums.VeiculoStatus;
import com.projeto.projeto.model.enums.VeiculoTipo;
import com.projeto.projeto.repository.MotoristaRepository;
import com.projeto.projeto.repository.VeiculoRepository;
import com.projeto.projeto.security.AuthenticatedPrincipal;
import com.projeto.projeto.security.TenantGuard;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/veiculos")
public class VeiculoController {

    private final VeiculoRepository veiculoRepository;
    private final MotoristaRepository motoristaRepository;
    private final TenantGuard tenantGuard;

    public VeiculoController(VeiculoRepository veiculoRepository, MotoristaRepository motoristaRepository,
                              TenantGuard tenantGuard) {
        this.veiculoRepository = veiculoRepository;
        this.motoristaRepository = motoristaRepository;
        this.tenantGuard = tenantGuard;
    }

    @PostMapping
    public ResponseEntity<VeiculoResponse> cadastrar(@Valid @RequestBody VeiculoCreateRequest request,
                                                        @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireMotorista(principal);

        if (veiculoRepository.findByPlaca(request.placa()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Placa ja cadastrada");
        }

        Veiculo veiculo = Veiculo.builder()
                .placa(request.placa())
                .modelo(request.modelo())
                .marca(request.marca())
                .anoFabricacao(request.anoFabricacao())
                .tipoVeiculo(parseTipo(request.tipoVeiculo()))
                .capacidadePacientes(request.capacidadePacientes())
                .capacidadeCadeirantes(request.capacidadeCadeirantes() != null ? request.capacidadeCadeirantes() : 0)
                .capacidadeMacas(request.capacidadeMacas() != null ? request.capacidadeMacas() : 0)
                .possuiArCondicionado(!Boolean.FALSE.equals(request.possuiArCondicionado()))
                .possuiAcessibilidade(Boolean.TRUE.equals(request.possuiAcessibilidade()))
                .status(VeiculoStatus.DISPONIVEL)
                .build();

        veiculo = veiculoRepository.save(veiculo);

        Motorista motorista = motoristaRepository.findById(principal.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Motorista nao encontrado"));
        motorista.setVeiculoPadrao(veiculo);
        motoristaRepository.save(motorista);

        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(veiculo));
    }

    @GetMapping
    public List<VeiculoResponse> listar() {
        return veiculoRepository.findAll().stream().map(this::toResponse).toList();
    }

    private VeiculoTipo parseTipo(String tipo) {
        try {
            return VeiculoTipo.valueOf(tipo);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tipo de veiculo invalido: " + tipo);
        }
    }

    private VeiculoResponse toResponse(Veiculo veiculo) {
        return new VeiculoResponse(
                veiculo.getId(), veiculo.getPlaca(), veiculo.getModelo(), veiculo.getMarca(),
                veiculo.getTipoVeiculo().name(), veiculo.getCapacidadePacientes(),
                veiculo.getCapacidadeCadeirantes(), veiculo.getCapacidadeMacas(), veiculo.getStatus().name()
        );
    }
}
