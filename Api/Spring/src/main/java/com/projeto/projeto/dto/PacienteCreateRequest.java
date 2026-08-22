package com.projeto.projeto.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.time.LocalDate;

public record PacienteCreateRequest(
        @NotNull Long empresaId,
        @NotBlank String nomeCompleto,
        @NotBlank String telefoneWhatsapp,
        @NotBlank @Pattern(regexp = "\\d{11}") String cpf,
        @NotBlank String cartaoSus,
        @NotNull LocalDate dataNascimento,
        @NotBlank String endereco,
        @NotBlank String bairro,
        Boolean precisaAcompanhante,
        Boolean precisaCadeiraRodas,
        Boolean precisaMaca,
        String observacoesMedicas
) {
}
