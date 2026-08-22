package com.projeto.projeto.dto;

import java.time.LocalDate;
import java.time.LocalTime;

public record SolicitarTransporteResponse(
        boolean alocado,
        String codigoEmbarque,
        Long viagemId,
        LocalDate dataViagem,
        LocalTime horarioSaida,
        String motoristaNome,
        String veiculoPlaca,
        Long solicitacaoId,
        String mensagem,
        LocalDate dataSugerida
) {
}
