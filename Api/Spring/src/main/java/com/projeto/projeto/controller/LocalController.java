package com.projeto.projeto.controller;

import com.projeto.projeto.dto.LocalCreateRequest;
import com.projeto.projeto.dto.LocalResponse;
import com.projeto.projeto.model.Local;
import com.projeto.projeto.repository.LocalRepository;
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

import java.util.List;

@RestController
@RequestMapping("/api/locais")
public class LocalController {

    private final LocalRepository localRepository;
    private final TenantGuard tenantGuard;

    public LocalController(LocalRepository localRepository, TenantGuard tenantGuard) {
        this.localRepository = localRepository;
        this.tenantGuard = tenantGuard;
    }

    @PostMapping
    public ResponseEntity<LocalResponse> cadastrar(@Valid @RequestBody LocalCreateRequest request,
                                                     @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireSuperAdmin(principal);

        Local local = Local.builder()
                .nome(request.nome())
                .endereco(request.endereco())
                .bairro(request.bairro())
                .cidade(request.cidade())
                .estado(request.estado())
                .latitude(request.latitude())
                .longitude(request.longitude())
                .pontoDeEncontroPadrao(Boolean.TRUE.equals(request.pontoDeEncontroPadrao()))
                .ativo(true)
                .build();

        local = localRepository.save(local);
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(local));
    }

    @GetMapping
    public List<LocalResponse> listar() {
        return localRepository.findAll().stream().map(this::toResponse).toList();
    }

    private LocalResponse toResponse(Local local) {
        return new LocalResponse(
                local.getId(), local.getNome(), local.getEndereco(), local.getBairro(),
                local.getCidade(), local.getEstado(), local.getLatitude(), local.getLongitude(),
                local.isPontoDeEncontroPadrao(), local.isAtivo()
        );
    }
}
