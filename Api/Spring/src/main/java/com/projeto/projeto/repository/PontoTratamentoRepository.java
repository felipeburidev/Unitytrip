package com.projeto.projeto.repository;

import com.projeto.projeto.model.PontoTratamento;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PontoTratamentoRepository extends JpaRepository<PontoTratamento, Long> {
    List<PontoTratamento> findByCidade(String cidade);
}
