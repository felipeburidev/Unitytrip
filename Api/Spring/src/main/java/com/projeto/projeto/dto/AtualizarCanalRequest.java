package com.projeto.projeto.dto;

public record AtualizarCanalRequest(
        String numeroWhatsapp,
        String sessionId,
        String statusConexao
) {
}
