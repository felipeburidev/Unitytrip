package com.projeto.projeto.repository;

import com.projeto.projeto.model.Motorista;
import com.projeto.projeto.model.enums.MotoristaStatusAprovacao;
import com.projeto.projeto.model.enums.MotoristaStatusDisponibilidade;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MotoristaRepository extends JpaRepository<Motorista, Long> {
    Optional<Motorista> findByEmail(String email);
    Optional<Motorista> findByCpfHashSha256(String cpfHashSha256);
    List<Motorista> findByStatusAprovacaoAndStatusDisponibilidade(
            MotoristaStatusAprovacao statusAprovacao, MotoristaStatusDisponibilidade statusDisponibilidade);
}
