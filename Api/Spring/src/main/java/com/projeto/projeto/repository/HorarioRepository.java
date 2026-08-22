package com.projeto.projeto.repository;

import com.projeto.projeto.model.Horario;
import com.projeto.projeto.model.enums.Turno;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HorarioRepository extends JpaRepository<Horario, Long> {
    List<Horario> findByTurnoAndAtivoTrue(Turno turno);
}
