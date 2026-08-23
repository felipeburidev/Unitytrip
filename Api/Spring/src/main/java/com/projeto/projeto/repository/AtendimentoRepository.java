package com.projeto.projeto.repository;

import com.projeto.projeto.model.Atendimento;
import com.projeto.projeto.model.enums.StatusEmbarque;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AtendimentoRepository extends JpaRepository<Atendimento, Long> {
    List<Atendimento> findByViagemId(Long viagemId);
    Optional<Atendimento> findByViagemIdAndCodigoEmbarque(Long viagemId, String codigoEmbarque);
    List<Atendimento> findByValidadoPorIdAndStatusEmbarque(Long motoristaId, StatusEmbarque statusEmbarque);
}
