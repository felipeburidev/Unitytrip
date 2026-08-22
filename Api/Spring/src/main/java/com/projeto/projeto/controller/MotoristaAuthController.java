package com.projeto.projeto.controller;

import com.projeto.projeto.dto.LoginRequest;
import com.projeto.projeto.dto.LoginResponse;
import com.projeto.projeto.model.Motorista;
import com.projeto.projeto.model.enums.MotoristaStatusAprovacao;
import com.projeto.projeto.repository.MotoristaRepository;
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

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/motoristas/auth")
public class MotoristaAuthController {

    private final MotoristaRepository motoristaRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public MotoristaAuthController(MotoristaRepository motoristaRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.motoristaRepository = motoristaRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        Motorista motorista = motoristaRepository.findByEmail(request.email())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciais invalidas"));

        if (motorista.getStatusAprovacao() != MotoristaStatusAprovacao.APROVADO) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cadastro de motorista ainda nao aprovado");
        }

        if (!passwordEncoder.matches(request.senha(), motorista.getSenhaHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciais invalidas");
        }

        Map<String, Object> claims = new HashMap<>();
        claims.put("tipo", "MOTORISTA");
        claims.put("nome", motorista.getNome());

        String token = jwtService.generateToken(String.valueOf(motorista.getId()), claims);

        return ResponseEntity.ok(new LoginResponse(
                token, "MOTORISTA", motorista.getId(), motorista.getNome(), null, null
        ));
    }
}
