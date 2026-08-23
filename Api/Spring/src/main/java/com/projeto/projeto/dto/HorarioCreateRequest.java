package com.projeto.projeto.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalTime;

public record HorarioCreateRequest(
        @NotBlank String nomeTurno,
        @NotBlank String turno,
        @NotNull LocalTime horaSaida,
        @NotNull LocalTime horaRetornoEstimada
) {
}
