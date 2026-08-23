package com.projeto.projeto.model;

import com.projeto.projeto.model.enums.TipoAcaoAuditoria;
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
@Table(name = "auditoria_acessos_lgpd")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditoriaAcessoLgpd {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_acao", nullable = false)
    private TipoAcaoAuditoria tipoAcao;

    @Column(name = "recurso_afetado", nullable = false, length = 80)
    private String recursoAfetado;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paciente_id_afetado")
    private Paciente pacienteAfetado;

    @Lob
    @Column(name = "detalhes_json", columnDefinition = "JSON")
    private String detalhesJson;

    @Column(name = "ip_origem", nullable = false, length = 45)
    private String ipOrigem;

    @Column(name = "data_hora", nullable = false, insertable = false, updatable = false)
    private LocalDateTime dataHora;
}
