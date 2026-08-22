package com.projeto.projeto.dto;

import java.time.LocalDate;
import java.time.LocalTime;

public record ViagemResponse(
        Long id,
        String codigoViagem,
        LocalDate dataViagem,
        LocalTime horarioSaida,
        Long motoristaId,
        String motoristaNome,
        Long veiculoId,
        String veiculoPlaca,
        Long localOrigemId,
        Long pontoTratamentoDestinoId,
        String pontoTratamentoDestinoNome,
        Integer vagasTotais,
        Integer vagasOcupadas,
        String status
) {
}
