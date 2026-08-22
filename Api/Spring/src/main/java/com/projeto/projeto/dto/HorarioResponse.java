package com.projeto.projeto.dto;

import java.time.LocalTime;

public record HorarioResponse(
        Long id,
        String nomeTurno,
        String turno,
        LocalTime horaSaida,
        LocalTime horaRetornoEstimada,
        boolean ativo
) {
}
