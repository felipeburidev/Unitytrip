package com.projeto.projeto.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AtendimentoResponse(
        Long id,
        Long viagemId,
        Long pacienteId,
        String pacienteNome,
        Long empresaPagadoraId,
        String codigoEmbarque,
        boolean temAcompanhante,
        String statusEmbarque,
        LocalDateTime dataHoraEmbarque,
        BigDecimal valorCobradoEmpresa,
        BigDecimal valorRepasseMotorista
) {
}
