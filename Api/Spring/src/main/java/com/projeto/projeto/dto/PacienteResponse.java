package com.projeto.projeto.dto;

import java.time.LocalDate;

public record PacienteResponse(
        Long id,
        Long empresaId,
        String nomeCompleto,
        String telefoneWhatsapp,
        String cpfMascarado,
        String cartaoSus,
        LocalDate dataNascimento,
        String endereco,
        String bairro,
        boolean precisaAcompanhante,
        boolean precisaCadeiraRodas,
        boolean precisaMaca,
        String observacoesMedicas,
        String statusCadastro
) {
}
