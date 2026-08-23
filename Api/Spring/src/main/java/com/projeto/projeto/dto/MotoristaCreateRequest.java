package com.projeto.projeto.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record MotoristaCreateRequest(
        @NotBlank String nome,
        @NotBlank @Email String email,
        @NotBlank @Size(min = 8) String senha,
        @NotBlank @Pattern(regexp = "\\d{11}") String cpf,
        @NotBlank String cnh,
        @NotBlank String cnhCategoria,
        @NotNull LocalDate cnhValidade,
        @NotBlank String telefone,
        String chavePix
) {
}
