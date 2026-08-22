package com.projeto.projeto.dto;

public record UsuarioResponse(
        Long id,
        String nome,
        String email,
        String perfil,
        String status,
        Long empresaId
) {
}
