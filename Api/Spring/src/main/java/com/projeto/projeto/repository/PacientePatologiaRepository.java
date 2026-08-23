package com.projeto.projeto.repository;

import com.projeto.projeto.model.PacientePatologia;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PacientePatologiaRepository extends JpaRepository<PacientePatologia, Long> {
    List<PacientePatologia> findByPacienteId(Long pacienteId);
}
