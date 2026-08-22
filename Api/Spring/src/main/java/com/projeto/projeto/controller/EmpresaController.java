package com.projeto.projeto.controller;

import com.projeto.projeto.dto.EmpresaCreateRequest;
import com.projeto.projeto.dto.EmpresaResponse;
import com.projeto.projeto.model.Empresa;
import com.projeto.projeto.model.enums.EmpresaStatus;
import com.projeto.projeto.model.enums.EmpresaTipo;
import com.projeto.projeto.repository.EmpresaRepository;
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

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/empresas")
public class EmpresaController {

    private static final BigDecimal COMISSAO_PADRAO_PLATAFORMA = new BigDecimal("20.00");

    private final EmpresaRepository empresaRepository;
    private final TenantGuard tenantGuard;

    public EmpresaController(EmpresaRepository empresaRepository, TenantGuard tenantGuard) {
        this.empresaRepository = empresaRepository;
        this.tenantGuard = tenantGuard;
    }

    @PostMapping
    public ResponseEntity<EmpresaResponse> cadastrar(@Valid @RequestBody EmpresaCreateRequest request) {
        if (empresaRepository.findByCnpj(request.cnpj()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "CNPJ ja cadastrado");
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
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(empresa));
    }

    @GetMapping
    public List<EmpresaResponse> listar(@AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireSuperAdmin(principal);
        return empresaRepository.findAll().stream().map(this::toResponse).toList();
    }

    @GetMapping("/{id}")
    public EmpresaResponse buscar(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireSameEmpresaOrSuperAdmin(principal, id);
        Empresa empresa = empresaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Empresa nao encontrada"));
        return toResponse(empresa);
    }

    @PatchMapping("/{id}/aprovar")
    public EmpresaResponse aprovar(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireSuperAdmin(principal);
        Empresa empresa = buscarOuFalhar(id);
        empresa.setStatus(EmpresaStatus.ATIVA);
        return toResponse(empresaRepository.save(empresa));
    }

    @PatchMapping("/{id}/suspender")
    public EmpresaResponse suspender(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireSuperAdmin(principal);
        Empresa empresa = buscarOuFalhar(id);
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
                empresa.getCriadoEm()
        );
    }
}
