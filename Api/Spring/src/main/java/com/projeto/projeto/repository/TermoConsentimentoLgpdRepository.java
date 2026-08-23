package com.projeto.projeto.repository;

import com.projeto.projeto.model.TermoConsentimentoLgpd;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TermoConsentimentoLgpdRepository extends JpaRepository<TermoConsentimentoLgpd, Long> {
    List<TermoConsentimentoLgpd> findByPacienteId(Long pacienteId);
}
