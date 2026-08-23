package com.projeto.projeto.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record EmpresaResponse(
        Long id,
        String nome,
        String tipo,
        String cnpj,
        String cidade,
        String estado,
        String status,
        BigDecimal valorPadraoRepasseMotorista,
        BigDecimal percentualComissaoPlataforma,
        LocalDateTime criadoEm,
        Long usuarioAdminId,
        String usuarioAdminEmail
) {
}
