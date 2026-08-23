package com.projeto.projeto.repository;

import com.projeto.projeto.model.Viagem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ViagemRepository extends JpaRepository<Viagem, Long> {
    Optional<Viagem> findByCodigoViagem(String codigoViagem);
    List<Viagem> findByMotoristaIdAndDataViagem(Long motoristaId, LocalDate dataViagem);
}
