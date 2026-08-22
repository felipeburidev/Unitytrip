package com.projeto.projeto.controller;

import com.projeto.projeto.dto.HorarioCreateRequest;
import com.projeto.projeto.dto.HorarioResponse;
import com.projeto.projeto.model.Horario;
import com.projeto.projeto.model.enums.Turno;
import com.projeto.projeto.repository.HorarioRepository;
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
@RequestMapping("/api/horarios")
public class HorarioController {

    private final HorarioRepository horarioRepository;
    private final TenantGuard tenantGuard;

    public HorarioController(HorarioRepository horarioRepository, TenantGuard tenantGuard) {
        this.horarioRepository = horarioRepository;
        this.tenantGuard = tenantGuard;
    }

    @PostMapping
    public ResponseEntity<HorarioResponse> cadastrar(@Valid @RequestBody HorarioCreateRequest request,
                                                        @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireSuperAdmin(principal);

        Horario horario = Horario.builder()
                .nomeTurno(request.nomeTurno())
                .turno(parseTurno(request.turno()))
                .horaSaida(request.horaSaida())
                .horaRetornoEstimada(request.horaRetornoEstimada())
                .ativo(true)
                .build();

        horario = horarioRepository.save(horario);
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(horario));
    }

    @GetMapping
    public List<HorarioResponse> listar() {
        return horarioRepository.findAll().stream().map(this::toResponse).toList();
    }

    private Turno parseTurno(String turno) {
        try {
            return Turno.valueOf(turno);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Turno invalido: " + turno);
        }
    }

    private HorarioResponse toResponse(Horario horario) {
        return new HorarioResponse(
                horario.getId(), horario.getNomeTurno(), horario.getTurno().name(),
                horario.getHoraSaida(), horario.getHoraRetornoEstimada(), horario.isAtivo()
        );
    }
}
