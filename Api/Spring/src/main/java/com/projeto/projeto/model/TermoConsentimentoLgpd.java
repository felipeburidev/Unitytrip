package com.projeto.projeto.model;

import com.projeto.projeto.model.enums.CanalConsentimento;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Lob;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "termos_consentimento_lgpd")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TermoConsentimentoLgpd {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paciente_id", nullable = false)
    private Paciente paciente;

    @Column(name = "versao_termo", nullable = false, length = 20)
    private String versaoTermo;

    @Enumerated(EnumType.STRING)
    @Column(name = "canal_consentimento", nullable = false)
    private CanalConsentimento canalConsentimento;

    @Column(name = "ip_origem", length = 45)
    private String ipOrigem;

    @Column(name = "telefone_origem", length = 20)
    private String telefoneOrigem;

    @Lob
    @Column(name = "texto_consentimento", nullable = false, columnDefinition = "TEXT")
    private String textoConsentimento;

    @Column(name = "data_consentimento", nullable = false, insertable = false, updatable = false)
    private LocalDateTime dataConsentimento;
}
