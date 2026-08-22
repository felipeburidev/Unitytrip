package com.projeto.projeto.model;

import com.projeto.projeto.model.enums.OrigemSolicitacao;
import com.projeto.projeto.model.enums.SolicitacaoStatus;
import com.projeto.projeto.model.enums.Turno;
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

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "solicitacoes_transporte")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SolicitacaoTransporte {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paciente_id", nullable = false)
    private Paciente paciente;

    @Column(name = "data_pretendida", nullable = false)
    private LocalDate dataPretendida;

    @Enumerated(EnumType.STRING)
    @Column(name = "turno_pretendido", nullable = false)
    private Turno turnoPretendido;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ponto_tratamento_destino_id", nullable = false)
    private PontoTratamento pontoTratamentoDestino;

    @Column(name = "precisa_acompanhante", nullable = false)
    private boolean precisaAcompanhante;

    @Enumerated(EnumType.STRING)
    @Column(name = "origem_solicitacao", nullable = false)
    private OrigemSolicitacao origemSolicitacao;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SolicitacaoStatus status;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "atendimento_gerado_id")
    private Atendimento atendimentoGerado;

    @Lob
    @Column(columnDefinition = "TEXT")
    private String observacoes;

    @Column(name = "criado_em", nullable = false, insertable = false, updatable = false)
    private LocalDateTime criadoEm;
}
