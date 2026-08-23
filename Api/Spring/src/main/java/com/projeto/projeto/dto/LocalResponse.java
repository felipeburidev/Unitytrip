package com.projeto.projeto.dto;

import java.math.BigDecimal;

public record LocalResponse(
        Long id,
        String nome,
        String endereco,
        String bairro,
        String cidade,
        String estado,
        BigDecimal latitude,
        BigDecimal longitude,
        boolean pontoDeEncontroPadrao,
        boolean ativo
) {
}
