package com.projeto.projeto.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record EmpresaCreateRequest(
        @NotBlank String nome,
        @NotBlank String tipo,
        @NotBlank String cnpj,
        @NotBlank String cidade,
        @NotBlank String estado,
        String emailContato,
        String telefoneContato,
        @NotNull @DecimalMin("0.0") BigDecimal valorPadraoRepasseMotorista
) {
}
