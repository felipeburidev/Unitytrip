package com.projeto.projeto.dto;

public record VeiculoResponse(
        Long id,
        String placa,
        String modelo,
        String marca,
        String tipoVeiculo,
        Integer capacidadePacientes,
        Integer capacidadeCadeirantes,
        Integer capacidadeMacas,
        String status
) {
}
