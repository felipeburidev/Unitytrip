package com.projeto.projeto.repository;

import com.projeto.projeto.model.WhatsappCanalEmpresa;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface WhatsappCanalEmpresaRepository extends JpaRepository<WhatsappCanalEmpresa, Long> {
    Optional<WhatsappCanalEmpresa> findByNumeroWhatsapp(String numeroWhatsapp);
    Optional<WhatsappCanalEmpresa> findByEmpresaId(Long empresaId);
    Optional<WhatsappCanalEmpresa> findBySessionId(String sessionId);
}
