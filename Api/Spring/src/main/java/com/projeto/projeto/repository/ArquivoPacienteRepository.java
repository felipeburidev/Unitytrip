package com.projeto.projeto.repository;

import com.projeto.projeto.model.ArquivoPaciente;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ArquivoPacienteRepository extends JpaRepository<ArquivoPaciente, Long> {
    List<ArquivoPaciente> findByPacienteId(Long pacienteId);
}
