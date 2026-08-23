package com.projeto.projeto.dto;

public record MotoristaResponse(
        Long id,
        String nome,
        String email,
        String telefone,
        String cnh,
        String cnhCategoria,
        String statusAprovacao,
        String statusDisponibilidade,
        Long veiculoPadraoId,
        String veiculoPlaca,
        String veiculoModelo,
        Integer veiculoCapacidadePacientes
) {
}
