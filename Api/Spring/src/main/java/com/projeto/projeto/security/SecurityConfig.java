package com.projeto.projeto.security;

import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private static final Logger log = LoggerFactory.getLogger(SecurityConfig.class);

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final ServiceApiKeyFilter serviceApiKeyFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter, ServiceApiKeyFilter serviceApiKeyFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.serviceApiKeyFilter = serviceApiKeyFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public UserDetailsService userDetailsService() {
        // Autenticacao real acontece via JWT contra usuarios/motoristas (ver AuthController /
        // MotoristaAuthController). Este bean so existe para a auto-configuracao do Spring
        // Security nao gerar um usuario padrao em memoria com senha aleatoria no boot.
        return username -> {
            throw new UsernameNotFoundException("Login por UserDetailsService nao suportado; use /api/auth/login ou /api/motoristas/auth/login");
        };
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        // Liberado para qualquer origem (dev/hackathon: frontend pode estar em qualquer
        // porta/host). Usa allowedOriginPatterns (nao allowedOrigins) porque e o unico jeito
        // de combinar "*" com allowCredentials(true). Restringir a origens especificas antes
        // de ir para producao.
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(List.of("*"));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(
                                "/error",
                                "/ping",
                                "/api/auth/**",
                                "/api/motoristas/auth/**",
                                "/api/pacientes/auth/**",
                                "/api/empresas/publicas"
                        ).permitAll()
                        // Cadastro publico (onboarding): empresa, motorista e paciente se autocadastram
                        // como PENDENTE_APROVACAO; aprovacao exige autenticacao (ver *Controller).
                        .requestMatchers(HttpMethod.POST, "/api/empresas", "/api/motoristas", "/api/pacientes")
                        .permitAll()
                        // /api/integration/whatsapp/** NAO e permitAll: exige X-API-Key
                        // (ServiceApiKeyFilter), ja que quem chama e o microservico Baileys, nao um
                        // usuario com JWT.
                        .anyRequest().authenticated()
                )
                .exceptionHandling(exceptions -> exceptions
                        // Sem essas duas linhas, um 401/403 rejeitado aqui (antes de chegar em
                        // qualquer controller) fica mudo no console — GlobalExceptionHandler nao
                        // alcanca isso, pois nao ha excecao Java propagando ate um @ExceptionHandler.
                        .authenticationEntryPoint((request, response, ex) -> {
                            log.warn("{} {} -> 401 nao autenticado: {}", request.getMethod(), request.getRequestURI(), ex.getMessage());
                            response.sendError(HttpServletResponse.SC_UNAUTHORIZED);
                        })
                        .accessDeniedHandler((request, response, ex) -> {
                            log.warn("{} {} -> 403 acesso negado: {}", request.getMethod(), request.getRequestURI(), ex.getMessage());
                            response.sendError(HttpServletResponse.SC_FORBIDDEN);
                        })
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
                .addFilterBefore(serviceApiKeyFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
