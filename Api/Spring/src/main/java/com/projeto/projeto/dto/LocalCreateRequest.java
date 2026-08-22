package com.projeto.projeto.dto;

import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;

public record LocalCreateRequest(
        @NotBlank String nome,
        String endereco,
        String bairro,
        @NotBlank String cidade,
        @NotBlank String estado,
        BigDecimal latitude,
        BigDecimal longitude,
        Boolean pontoDeEncontroPadrao
) {
}
