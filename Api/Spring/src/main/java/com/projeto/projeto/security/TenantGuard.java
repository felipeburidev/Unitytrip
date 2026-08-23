package com.projeto.projeto.security;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class TenantGuard {

    public void requireUsuario(AuthenticatedPrincipal principal) {
        if (principal == null || !"USUARIO".equals(principal.tipo())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acao restrita a usuarios do sistema");
        }
    }

    public void requireMotorista(AuthenticatedPrincipal principal) {
        if (principal == null || !"MOTORISTA".equals(principal.tipo())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acao restrita a motoristas");
        }
    }

    public void requirePaciente(AuthenticatedPrincipal principal) {
        if (principal == null || !"PACIENTE".equals(principal.tipo())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acao restrita a pacientes");
        }
    }

    public boolean isSuperAdmin(AuthenticatedPrincipal principal) {
        return principal != null && "USUARIO".equals(principal.tipo()) && "SUPER_ADMIN".equals(principal.perfil());
    }

    public void requireSuperAdmin(AuthenticatedPrincipal principal) {
        if (!isSuperAdmin(principal)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acao restrita ao super administrador da plataforma");
        }
    }

    /**
     * Garante que o usuario logado so acessa dados da propria empresa,
     * a nao ser que seja SUPER_ADMIN (que enxerga todas as empresas).
     */
    public void requireSameEmpresaOrSuperAdmin(AuthenticatedPrincipal principal, Long empresaId) {
        requireUsuario(principal);
        if (isSuperAdmin(principal)) {
            return;
        }
        if (empresaId == null || principal.empresaId() == null || !principal.empresaId().equals(empresaId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Sem acesso a recursos de outra empresa");
        }
    }
}
