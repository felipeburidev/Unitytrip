package com.projeto.projeto.repository;

import com.projeto.projeto.model.Local;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LocalRepository extends JpaRepository<Local, Long> {
    List<Local> findByCidade(String cidade);
    List<Local> findByAtivoTrue();
}
