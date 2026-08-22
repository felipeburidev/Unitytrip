package com.projeto.projeto.repository;

import com.projeto.projeto.model.SolicitacaoTransporte;
import com.projeto.projeto.model.enums.SolicitacaoStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SolicitacaoTransporteRepository extends JpaRepository<SolicitacaoTransporte, Long> {
    List<SolicitacaoTransporte> findByStatus(SolicitacaoStatus status);
}
