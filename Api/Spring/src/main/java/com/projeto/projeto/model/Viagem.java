package com.projeto.projeto.model;

import com.projeto.projeto.model.enums.ViagemStatus;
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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "viagens")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Viagem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "codigo_viagem", nullable = false, unique = true, length = 20)
    private String codigoViagem;

    @Column(name = "data_viagem", nullable = false)
    private LocalDate dataViagem;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "horario_id", nullable = false)
    private Horario horario;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "motorista_id", nullable = false)
    private Motorista motorista;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "veiculo_id", nullable = false)
    private Veiculo veiculo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "local_origem_id", nullable = false)
    private Local localOrigem;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ponto_tratamento_destino_id", nullable = false)
    private PontoTratamento pontoTratamentoDestino;

    @Column(name = "vagas_totais", nullable = false)
    private Integer vagasTotais;

    @Column(name = "vagas_ocupadas", nullable = false)
    private Integer vagasOcupadas;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ViagemStatus status;

    @Column(name = "quilometragem_inicial", precision = 8, scale = 2)
    private BigDecimal quilometragemInicial;

    @Column(name = "quilometragem_final", precision = 8, scale = 2)
    private BigDecimal quilometragemFinal;

    @Lob
    @Column(columnDefinition = "TEXT")
    private String observacoes;

    @Column(name = "criado_em", nullable = false, insertable = false, updatable = false)
    private LocalDateTime criadoEm;

    @Column(name = "atualizado_em", nullable = false, insertable = false, updatable = false)
    private LocalDateTime atualizadoEm;
}
