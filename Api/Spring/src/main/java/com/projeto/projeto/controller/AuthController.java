package com.projeto.projeto.controller;

import com.projeto.projeto.dto.LoginRequest;
import com.projeto.projeto.dto.LoginResponse;
import com.projeto.projeto.model.Usuario;
import com.projeto.projeto.model.enums.UsuarioStatus;
import com.projeto.projeto.repository.UsuarioRepository;
import com.projeto.projeto.security.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        Usuario usuario = usuarioRepository.findByEmail(request.email())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciais invalidas"));

        if (usuario.getStatus() != UsuarioStatus.ATIVO) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Usuario inativo ou bloqueado");
        }

        if (!passwordEncoder.matches(request.senha(), usuario.getSenhaHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciais invalidas");
        }

        Long empresaId = usuario.getEmpresa() != null ? usuario.getEmpresa().getId() : null;

        Map<String, Object> claims = new HashMap<>();
        claims.put("tipo", "USUARIO");
        claims.put("perfil", usuario.getPerfil().name());
        claims.put("nome", usuario.getNome());
        if (empresaId != null) {
            claims.put("empresaId", empresaId);
        }

        String token = jwtService.generateToken(String.valueOf(usuario.getId()), claims);

        usuario.setUltimoLogin(LocalDateTime.now());
        usuarioRepository.save(usuario);

        return ResponseEntity.ok(new LoginResponse(
                token, "USUARIO", usuario.getId(), usuario.getNome(), usuario.getPerfil().name(), empresaId
        ));
    }
}
