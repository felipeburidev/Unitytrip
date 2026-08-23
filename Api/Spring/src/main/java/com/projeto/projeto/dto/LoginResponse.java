package com.projeto.projeto.dto;

public record LoginResponse(
        String token,
        String tipo,
        Long id,
        String nome,
        String perfil,
        Long empresaId
) {
}
