package com.projeto.projeto.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record ViagemCreateRequest(
        @NotNull LocalDate dataViagem,
        @NotNull Long horarioId,
        @NotNull Long motoristaId,
        @NotNull Long veiculoId,
        @NotNull Long localOrigemId,
        @NotNull Long pontoTratamentoDestinoId
) {
}
