package com.projeto.projeto.repository;

import com.projeto.projeto.model.FaturaEmpresa;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FaturaEmpresaRepository extends JpaRepository<FaturaEmpresa, Long> {
    List<FaturaEmpresa> findByEmpresaId(Long empresaId);
}
