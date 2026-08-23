package com.projeto.projeto.security;

public record AuthenticatedPrincipal(
        Long id,
        String tipo,
        String perfil,
        Long empresaId
) {
}
