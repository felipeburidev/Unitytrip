package com.projeto.projeto.model;

import com.projeto.projeto.model.enums.EmpresaStatus;
import com.projeto.projeto.model.enums.EmpresaTipo;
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

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "empresas")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Empresa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String nome;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EmpresaTipo tipo;

    @Column(nullable = false, unique = true, length = 18)
    private String cnpj;

    @Column(nullable = false, length = 80)
    private String cidade;

    @Column(nullable = false, length = 2)
    private String estado;

    @Column(name = "email_contato", length = 150)
    private String emailContato;

    @Column(name = "telefone_contato", length = 20)
    private String telefoneContato;

    @Column(name = "valor_padrao_repasse_motorista", nullable = false, precision = 8, scale = 2)
    private BigDecimal valorPadraoRepasseMotorista;

    @Column(name = "percentual_comissao_plataforma", nullable = false, precision = 5, scale = 2)
    private BigDecimal percentualComissaoPlataforma;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EmpresaStatus status;

    @Column(name = "criado_em", nullable = false, insertable = false, updatable = false)
    private LocalDateTime criadoEm;

    @Column(name = "atualizado_em", nullable = false, insertable = false, updatable = false)
    private LocalDateTime atualizadoEm;
}
