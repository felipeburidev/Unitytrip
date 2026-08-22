package com.projeto.projeto.dto;

public record PontoTratamentoResponse(
        Long id,
        String nome,
        String tipoUnidade,
        String endereco,
        String bairro,
        String cidade,
        String estado,
        String telefoneContato,
        boolean ativo
) {
}
