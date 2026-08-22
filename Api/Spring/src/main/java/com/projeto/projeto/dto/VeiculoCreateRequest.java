package com.projeto.projeto.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record VeiculoCreateRequest(
        @NotBlank String placa,
        @NotBlank String modelo,
        @NotBlank String marca,
        Integer anoFabricacao,
        @NotBlank String tipoVeiculo,
        @NotNull @Positive Integer capacidadePacientes,
        Integer capacidadeCadeirantes,
        Integer capacidadeMacas,
        Boolean possuiArCondicionado,
        Boolean possuiAcessibilidade
) {
}
