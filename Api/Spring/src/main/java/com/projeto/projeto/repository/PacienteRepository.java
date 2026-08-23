package com.projeto.projeto.repository;

import com.projeto.projeto.model.Paciente;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PacienteRepository extends JpaRepository<Paciente, Long> {
    Optional<Paciente> findByTelefoneWhatsapp(String telefoneWhatsapp);
    Optional<Paciente> findByCpfHashSha256(String cpfHashSha256);
    List<Paciente> findByEmpresaId(Long empresaId);
}
