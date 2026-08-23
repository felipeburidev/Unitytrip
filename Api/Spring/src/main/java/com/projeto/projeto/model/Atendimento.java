package com.projeto.projeto.model;

import com.projeto.projeto.model.enums.StatusEmbarque;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "atendimentos", uniqueConstraints = @UniqueConstraint(name = "uk_viagem_paciente", columnNames = {"viagem_id", "paciente_id"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Atendimento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "viagem_id", nullable = false)
    private Viagem viagem;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paciente_id", nullable = false)
    private Paciente paciente;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "empresa_pagadora_id", nullable = false)
    private Empresa empresaPagadora;

    @Column(name = "codigo_embarque", nullable = false, length = 10)
    private String codigoEmbarque;

    @Column(name = "tem_acompanhante", nullable = false)
    private boolean temAcompanhante;

    @Column(name = "nome_acompanhante", length = 150)
    private String nomeAcompanhante;

    @Column(name = "cpf_acompanhante", length = 14)
    private String cpfAcompanhante;

    @Enumerated(EnumType.STRING)
    @Column(name = "status_embarque", nullable = false)
    private StatusEmbarque statusEmbarque;

    @Column(name = "data_hora_embarque")
    private LocalDateTime dataHoraEmbarque;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "validado_por_motorista_id")
    private Motorista validadoPor;

    @Column(name = "valor_cobrado_empresa", nullable = false, precision = 8, scale = 2)
    private BigDecimal valorCobradoEmpresa;

    @Column(name = "valor_repasse_motorista", nullable = false, precision = 8, scale = 2)
    private BigDecimal valorRepasseMotorista;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fatura_empresa_id")
    private FaturaEmpresa faturaEmpresa;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "repasse_motorista_id")
    private RepasseMotorista repasseMotorista;

    @Column(name = "observacao_embarque", length = 255)
    private String observacaoEmbarque;

    @Column(name = "criado_em", nullable = false, insertable = false, updatable = false)
    private LocalDateTime criadoEm;

    @Column(name = "atualizado_em", nullable = false, insertable = false, updatable = false)
    private LocalDateTime atualizadoEm;
}
