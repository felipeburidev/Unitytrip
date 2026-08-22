package com.projeto.projeto.dto;

import jakarta.validation.constraints.NotBlank;

public record PontoTratamentoCreateRequest(
        @NotBlank String nome,
        @NotBlank String tipoUnidade,
        @NotBlank String endereco,
        String bairro,
        @NotBlank String cidade,
        @NotBlank String estado,
        String telefoneContato
) {
}
