package com.projeto.projeto.controller;

import com.projeto.projeto.dto.UsuarioCreateRequest;
import com.projeto.projeto.dto.UsuarioResponse;
import com.projeto.projeto.model.Empresa;
import com.projeto.projeto.model.Usuario;
import com.projeto.projeto.model.enums.UsuarioPerfil;
import com.projeto.projeto.model.enums.UsuarioStatus;
import com.projeto.projeto.repository.EmpresaRepository;
import com.projeto.projeto.repository.UsuarioRepository;
import com.projeto.projeto.security.AuthenticatedPrincipal;
import com.projeto.projeto.security.TenantGuard;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {

    private final UsuarioRepository usuarioRepository;
    private final EmpresaRepository empresaRepository;
    private final PasswordEncoder passwordEncoder;
    private final TenantGuard tenantGuard;

    public UsuarioController(UsuarioRepository usuarioRepository, EmpresaRepository empresaRepository,
                              PasswordEncoder passwordEncoder, TenantGuard tenantGuard) {
        this.usuarioRepository = usuarioRepository;
        this.empresaRepository = empresaRepository;
        this.passwordEncoder = passwordEncoder;
        this.tenantGuard = tenantGuard;
    }

    @PostMapping
    public ResponseEntity<UsuarioResponse> cadastrar(@Valid @RequestBody UsuarioCreateRequest request,
                                                       @AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireUsuario(principal);

        Long empresaIdAlvo = tenantGuard.isSuperAdmin(principal) ? request.empresaId() : principal.empresaId();
        if (empresaIdAlvo == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "empresaId e obrigatorio");
        }

        if (usuarioRepository.findByEmail(request.email()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail ja cadastrado");
        }

        Empresa empresa = empresaRepository.findById(empresaIdAlvo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Empresa nao encontrada"));

        UsuarioPerfil perfil = parsePerfil(request.perfil());
        boolean chamadorEhSuperAdmin = tenantGuard.isSuperAdmin(principal);
        boolean chamadorEhAdminEmpresa = UsuarioPerfil.ADMIN_EMPRESA.name().equals(principal.perfil());

        if (perfil == UsuarioPerfil.SUPER_ADMIN && !chamadorEhSuperAdmin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Somente super admin pode criar outro super admin");
        }
        // Sem isso, OPERADOR/REGULADOR conseguiam se auto-promover (ou promover terceiros)
        // a ADMIN_EMPRESA -- escalacao de privilegio dentro do proprio tenant.
        if (perfil == UsuarioPerfil.ADMIN_EMPRESA && !chamadorEhSuperAdmin && !chamadorEhAdminEmpresa) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Somente ADMIN_EMPRESA ou super admin podem criar outro ADMIN_EMPRESA");
        }

        Usuario usuario = Usuario.builder()
                .empresa(empresa)
                .nome(request.nome())
                .email(request.email())
                .senhaHash(passwordEncoder.encode(request.senha()))
                .perfil(perfil)
                .status(UsuarioStatus.ATIVO)
                .build();

        usuario = usuarioRepository.save(usuario);
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(usuario));
    }

    @GetMapping
    public List<UsuarioResponse> listar(@AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireUsuario(principal);
        List<Usuario> usuarios = tenantGuard.isSuperAdmin(principal)
                ? usuarioRepository.findAll()
                : usuarioRepository.findByEmpresaId(principal.empresaId());
        return usuarios.stream().map(this::toResponse).toList();
    }

    @GetMapping("/me")
    public UsuarioResponse me(@AuthenticationPrincipal AuthenticatedPrincipal principal) {
        tenantGuard.requireUsuario(principal);
        Usuario usuario = usuarioRepository.findById(principal.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario nao encontrado"));
        return toResponse(usuario);
    }

    private UsuarioPerfil parsePerfil(String perfil) {
        try {
            return UsuarioPerfil.valueOf(perfil);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Perfil invalido: " + perfil);
        }
    }

    private UsuarioResponse toResponse(Usuario usuario) {
        Long empresaId = usuario.getEmpresa() != null ? usuario.getEmpresa().getId() : null;
        return new UsuarioResponse(
                usuario.getId(),
                usuario.getNome(),
                usuario.getEmail(),
                usuario.getPerfil().name(),
                usuario.getStatus().name(),
                empresaId
        );
    }
}
