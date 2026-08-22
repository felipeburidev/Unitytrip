package com.projeto.projeto.model;

import com.projeto.projeto.model.enums.PontoTratamentoTipo;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.time.LocalTime;

@Entity
@Table(name = "pontos_tratamento")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PontoTratamento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String nome;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_unidade", nullable = false)
    private PontoTratamentoTipo tipoUnidade;

    @Column(nullable = false, length = 255)
    private String endereco;

    @Column(length = 80)
    private String bairro;

    @Column(nullable = false, length = 80)
    private String cidade;

    @Column(nullable = false, length = 2)
    private String estado;

    @Column(name = "telefone_contato", length = 20)
    private String telefoneContato;

    @Column(name = "horario_inicio_atendimento")
    private LocalTime horarioInicioAtendimento;

    @Column(name = "horario_fim_atendimento")
    private LocalTime horarioFimAtendimento;

    @Column(nullable = false)
    private boolean ativo;

    @Column(name = "criado_em", nullable = false, insertable = false, updatable = false)
    private LocalDateTime criadoEm;
}
