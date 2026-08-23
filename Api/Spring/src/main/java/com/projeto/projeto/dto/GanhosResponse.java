package com.projeto.projeto.dto;

import java.math.BigDecimal;

public record GanhosResponse(
        int quantidadeCorridas,
        BigDecimal valorTotal
) {
}
