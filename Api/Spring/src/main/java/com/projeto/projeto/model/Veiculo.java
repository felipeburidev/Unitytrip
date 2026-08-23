package com.projeto.projeto.model;

import com.projeto.projeto.model.enums.VeiculoStatus;
import com.projeto.projeto.model.enums.VeiculoTipo;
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

@Entity
@Table(name = "veiculos")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Veiculo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 10)
    private String placa;

    @Column(nullable = false, length = 80)
    private String modelo;

    @Column(nullable = false, length = 50)
    private String marca;

    @Column(name = "ano_fabricacao")
    private Integer anoFabricacao;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_veiculo", nullable = false)
    private VeiculoTipo tipoVeiculo;

    @Column(name = "capacidade_pacientes", nullable = false)
    private Integer capacidadePacientes;

    @Column(name = "capacidade_cadeirantes", nullable = false)
    private Integer capacidadeCadeirantes;

    @Column(name = "capacidade_macas", nullable = false)
    private Integer capacidadeMacas;

    @Column(name = "possui_ar_condicionado", nullable = false)
    private boolean possuiArCondicionado;

    @Column(name = "possui_acessibilidade", nullable = false)
    private boolean possuiAcessibilidade;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private VeiculoStatus status;

    @Column(name = "criado_em", nullable = false, insertable = false, updatable = false)
    private LocalDateTime criadoEm;

    @Column(name = "atualizado_em", nullable = false, insertable = false, updatable = false)
    private LocalDateTime atualizadoEm;
}
