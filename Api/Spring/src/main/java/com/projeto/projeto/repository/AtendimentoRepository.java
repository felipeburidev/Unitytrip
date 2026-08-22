package com.projeto.projeto.repository;

import com.projeto.projeto.model.Atendimento;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AtendimentoRepository extends JpaRepository<Atendimento, Long> {
    List<Atendimento> findByViagemId(Long viagemId);
    Optional<Atendimento> findByViagemIdAndCodigoEmbarque(Long viagemId, String codigoEmbarque);
}
