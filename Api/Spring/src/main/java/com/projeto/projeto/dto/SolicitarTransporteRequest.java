package com.projeto.projeto.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record SolicitarTransporteRequest(
        @NotBlank String telefonePaciente,
        @NotNull Long pontoTratamentoDestinoId,
        @NotNull LocalDate dataPretendida,
        @NotBlank String turnoPretendido
) {
}
