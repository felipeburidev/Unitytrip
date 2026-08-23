package com.projeto.projeto.repository;

import com.projeto.projeto.model.AuditoriaAcessoLgpd;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditoriaAcessoLgpdRepository extends JpaRepository<AuditoriaAcessoLgpd, Long> {
    List<AuditoriaAcessoLgpd> findByPacienteAfetadoId(Long pacienteId);
}
