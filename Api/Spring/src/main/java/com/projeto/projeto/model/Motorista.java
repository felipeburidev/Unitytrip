package com.projeto.projeto.model;

import com.projeto.projeto.model.enums.MotoristaStatusAprovacao;
import com.projeto.projeto.model.enums.MotoristaStatusDisponibilidade;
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
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "motoristas")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Motorista {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String nome;

    @Column(nullable = false, unique = true, length = 150)
    private String email;

    @Column(name = "senha_hash", nullable = false, length = 255)
    private String senhaHash;

    @Column(name = "cpf_hash_sha256", nullable = false, unique = true, length = 64)
    private String cpfHashSha256;

    @Column(nullable = false, unique = true, length = 20)
    private String cnh;

    @Column(name = "cnh_categoria", nullable = false, length = 5)
    private String cnhCategoria;

    @Column(name = "cnh_validade", nullable = false)
    private LocalDate cnhValidade;

    @Column(nullable = false, length = 20)
    private String telefone;

    @Column(name = "chave_pix", length = 150)
    private String chavePix;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "veiculo_padrao_id")
    private Veiculo veiculoPadrao;

    @Enumerated(EnumType.STRING)
    @Column(name = "status_aprovacao", nullable = false)
    private MotoristaStatusAprovacao statusAprovacao;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "aprovado_por_usuario_id")
    private Usuario aprovadoPor;

    @Enumerated(EnumType.STRING)
    @Column(name = "status_disponibilidade", nullable = false)
    private MotoristaStatusDisponibilidade statusDisponibilidade;

    @Column(name = "criado_em", nullable = false, insertable = false, updatable = false)
    private LocalDateTime criadoEm;

    @Column(name = "atualizado_em", nullable = false, insertable = false, updatable = false)
    private LocalDateTime atualizadoEm;
}
