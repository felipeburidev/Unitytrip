package com.projeto.projeto.controller;

import com.projeto.projeto.crypto.CpfCryptoService;
import com.projeto.projeto.dto.LoginResponse;
import com.projeto.projeto.dto.PacienteLoginRequest;
import com.projeto.projeto.model.Paciente;
import com.projeto.projeto.model.enums.PacienteStatusCadastro;
import com.projeto.projeto.repository.PacienteRepository;
import com.projeto.projeto.security.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.Map;

/**
 * Login do paciente: sem senha, por CPF + data de nascimento -- o mesmo
 * padrao usado em portais de cidadao (ex.: gov.br) para publico que nao
 * necessariamente tem o habito de gerenciar senha. Emite o mesmo formato
 * de token que usuario/motorista (tipo "PACIENTE"), consumido pelas
 * rotas /api/pacientes/me*.
 */
@RestController
@RequestMapping("/api/pacientes/auth")
public class PacienteAuthController {

    private final PacienteRepository pacienteRepository;
    private final CpfCryptoService cpfCryptoService;
    private final JwtService jwtService;

    public PacienteAuthController(PacienteRepository pacienteRepository, CpfCryptoService cpfCryptoService,
                                   JwtService jwtService) {
        this.pacienteRepository = pacienteRepository;
        this.cpfCryptoService = cpfCryptoService;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody PacienteLoginRequest request) {
        String cpfHash = cpfCryptoService.hashSha256(request.cpf());
        Paciente paciente = pacienteRepository.findByCpfHashSha256(cpfHash)
                .filter(p -> p.getDataNascimento().equals(request.dataNascimento()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciais invalidas"));

        if (paciente.getStatusCadastro() != PacienteStatusCadastro.APROVADO) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Cadastro ainda nao aprovado (status atual: " + paciente.getStatusCadastro() + ")");
        }

        Map<String, Object> claims = new HashMap<>();
        claims.put("tipo", "PACIENTE");
        claims.put("nome", paciente.getNomeCompleto());
        claims.put("empresaId", paciente.getEmpresa().getId());

        String token = jwtService.generateToken(String.valueOf(paciente.getId()), claims);

        return ResponseEntity.ok(new LoginResponse(
                token, "PACIENTE", paciente.getId(), paciente.getNomeCompleto(), null, paciente.getEmpresa().getId()
        ));
    }
}
