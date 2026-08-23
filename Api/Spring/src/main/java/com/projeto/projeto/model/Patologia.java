package com.projeto.projeto.model;

import com.projeto.projeto.model.enums.GrauPrioridade;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Lob;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "patologias")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Patologia {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "codigo_cid10", nullable = false, unique = true, length = 10)
    private String codigoCid10;

    @Column(nullable = false, length = 150)
    private String nome;

    @Lob
    @Column(columnDefinition = "TEXT")
    private String descricao;

    @Column(name = "requer_acompanhante_obrigatorio", nullable = false)
    private boolean requerAcompanhanteObrigatorio;

    @Column(name = "requer_cadeira_de_rodas", nullable = false)
    private boolean requerCadeiraDeRodas;

    @Column(name = "requer_transporte_deitado_maca", nullable = false)
    private boolean requerTransporteDeitadoMaca;

    @Enumerated(EnumType.STRING)
    @Column(name = "grau_prioridade", nullable = false)
    private GrauPrioridade grauPrioridade;

    @Column(name = "criado_em", nullable = false, insertable = false, updatable = false)
    private LocalDateTime criadoEm;
}
