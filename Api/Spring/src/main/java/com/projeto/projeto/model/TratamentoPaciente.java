package com.projeto.projeto.model;

import com.projeto.projeto.model.enums.TipoFrequenciaTratamento;
import com.projeto.projeto.model.enums.TratamentoStatus;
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
import java.time.LocalTime;

@Entity
@Table(name = "tratamentos_pacientes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TratamentoPaciente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paciente_id", nullable = false)
    private Paciente paciente;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ponto_tratamento_id", nullable = false)
    private PontoTratamento pontoTratamento;

    @Column(name = "tipo_tratamento", nullable = false, length = 100)
    private String tipoTratamento;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_frequencia", nullable = false)
    private TipoFrequenciaTratamento tipoFrequencia;

    @Lob
    @Column(name = "dias_semana_json", nullable = false, columnDefinition = "JSON")
    private String diasSemanaJson;

    @Enumerated(EnumType.STRING)
    @Column(name = "turno_preferencial", nullable = false)
    private Turno turnoPreferencial;

    @Column(name = "horario_inicio_sessao")
    private LocalTime horarioInicioSessao;

    @Column(name = "data_inicio", nullable = false)
    private LocalDate dataInicio;

    @Column(name = "data_fim")
    private LocalDate dataFim;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TratamentoStatus status;

    @Column(name = "criado_em", nullable = false, insertable = false, updatable = false)
    private LocalDateTime criadoEm;

    @Column(name = "atualizado_em", nullable = false, insertable = false, updatable = false)
    private LocalDateTime atualizadoEm;
}
