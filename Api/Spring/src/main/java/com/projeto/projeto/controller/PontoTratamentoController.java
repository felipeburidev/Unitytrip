package com.projeto.projeto.controller;

import com.projeto.projeto.dto.PontoTratamentoCreateRequest;
import com.projeto.projeto.dto.PontoTratamentoResponse;
import com.projeto.projeto.model.PontoTratamento;
import com.projeto.projeto.model.enums.PontoTratamentoTipo;
import com.projeto.projeto.repository.PontoTratamentoRepository;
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
@RequestMapping("/api/pontos-tratamento")
public class PontoTratamentoController {

    private final PontoTratamentoRepository pontoTratamentoRepository;
    private final TenantGuard tenantGuard;

    public PontoTratamentoController(PontoTratamentoRepository pontoTratamentoRepository, TenantGuard tenantGuard) {
        this.pontoTratamentoRepository = pontoTratamentoRepository;
        this.tenantGuard = tenantGuard;
    }

    @PostMapping
    public ResponseEntity<PontoTratamentoResponse> cadastrar(@Valid @RequestBody PontoTratamentoCreateRequest request,
                                                                @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireSuperAdmin(principal);

        PontoTratamento ponto = PontoTratamento.builder()
                .nome(request.nome())
                .tipoUnidade(parseTipo(request.tipoUnidade()))
                .endereco(request.endereco())
                .bairro(request.bairro())
                .cidade(request.cidade())
                .estado(request.estado())
                .telefoneContato(request.telefoneContato())
                .ativo(true)
                .build();

        ponto = pontoTratamentoRepository.save(ponto);
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(ponto));
    }

    @GetMapping
    public List<PontoTratamentoResponse> listar() {
        return pontoTratamentoRepository.findAll().stream().map(this::toResponse).toList();
    }

    private PontoTratamentoTipo parseTipo(String tipo) {
        try {
            return PontoTratamentoTipo.valueOf(tipo);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tipo de unidade invalido: " + tipo);
        }
    }

    private PontoTratamentoResponse toResponse(PontoTratamento ponto) {
        return new PontoTratamentoResponse(
                ponto.getId(), ponto.getNome(), ponto.getTipoUnidade().name(), ponto.getEndereco(),
                ponto.getBairro(), ponto.getCidade(), ponto.getEstado(), ponto.getTelefoneContato(), ponto.isAtivo()
        );
    }
}
