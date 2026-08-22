package com.projeto.projeto.repository;

import com.projeto.projeto.model.TratamentoPaciente;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TratamentoPacienteRepository extends JpaRepository<TratamentoPaciente, Long> {
    List<TratamentoPaciente> findByPacienteId(Long pacienteId);
}
