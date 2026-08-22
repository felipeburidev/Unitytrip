package com.projeto.projeto.repository;

import com.projeto.projeto.model.Empresa;
import com.projeto.projeto.model.enums.EmpresaStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EmpresaRepository extends JpaRepository<Empresa, Long> {
    Optional<Empresa> findByCnpj(String cnpj);
    List<Empresa> findByStatus(EmpresaStatus status);
}
