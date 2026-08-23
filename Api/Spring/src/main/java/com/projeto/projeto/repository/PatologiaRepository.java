package com.projeto.projeto.repository;

import com.projeto.projeto.model.Patologia;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PatologiaRepository extends JpaRepository<Patologia, Long> {
    Optional<Patologia> findByCodigoCid10(String codigoCid10);
}
