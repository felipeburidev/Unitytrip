package com.projeto.projeto.dto;

public record PacienteStatusResponse(
        String status,
        Long pacienteId,
        String nome,
        Long empresaId
) {
}
