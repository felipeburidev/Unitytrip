package com.projeto.projeto.dto;

import jakarta.validation.constraints.NotNull;

public record AtendimentoAllocateRequest(
        @NotNull Long pacienteId,
        Boolean temAcompanhante,
        String nomeAcompanhante,
        String cpfAcompanhante
) {
}
