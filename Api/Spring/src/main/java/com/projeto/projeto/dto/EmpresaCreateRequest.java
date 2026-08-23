package com.projeto.projeto.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record EmpresaCreateRequest(
        @NotBlank String nome,
        @NotBlank String tipo,
        @NotBlank String cnpj,
        @NotBlank String cidade,
        @NotBlank String estado,
        String emailContato,
        String telefoneContato,
        @NotNull @DecimalMin("0.0") BigDecimal valorPadraoRepasseMotorista,
        // Dados do primeiro usuario (ADMIN_EMPRESA) dessa empresa, criado no mesmo cadastro.
        @NotBlank String adminNome,
        @NotBlank @Email String adminEmail,
        @NotBlank @Size(min = 8) String adminSenha
) {
}
