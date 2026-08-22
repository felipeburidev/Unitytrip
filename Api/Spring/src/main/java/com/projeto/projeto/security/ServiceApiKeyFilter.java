package com.projeto.projeto.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Autentica chamadas do microservico Baileys (Node.js) em /api/integration/whatsapp/**
 * via header X-API-Key. O bot nao e um "usuario" nem um "motorista" — e um
 * servico de confianca chamando a API, entao usa um mecanismo separado do JWT.
 */
@Component
public class ServiceApiKeyFilter extends OncePerRequestFilter {

    private static final String HEADER = "X-API-Key";
    private static final String PROTECTED_PREFIX = "/api/integration/whatsapp/";

    private final String expectedApiKey;

    public ServiceApiKeyFilter(@Value("${integration.whatsapp.api-key}") String expectedApiKey) {
        this.expectedApiKey = expectedApiKey;
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request, @NonNull HttpServletResponse response,
                                     @NonNull FilterChain filterChain) throws ServletException, IOException {
        if (request.getRequestURI().startsWith(PROTECTED_PREFIX)) {
            String apiKey = request.getHeader(HEADER);
            if (apiKey != null && apiKey.equals(expectedApiKey)) {
                var authentication = new UsernamePasswordAuthenticationToken(
                        "whatsapp-service", null, List.of(new SimpleGrantedAuthority("ROLE_SERVICE_WHATSAPP")));
                SecurityContextHolder.getContext().setAuthentication(authentication);
            }
        }
        filterChain.doFilter(request, response);
    }
}
