package com.projeto.projeto.dto;

import jakarta.validation.constraints.NotBlank;

public record ValidarEmbarqueRequest(
        @NotBlank String codigo
) {
}
