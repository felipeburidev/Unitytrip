package com.projeto.projeto.repository;

import com.projeto.projeto.model.RepasseMotorista;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RepasseMotoristaRepository extends JpaRepository<RepasseMotorista, Long> {
    List<RepasseMotorista> findByMotoristaId(Long motoristaId);
}
