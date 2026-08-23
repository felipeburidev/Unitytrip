package com.projeto.projeto.model;

import com.projeto.projeto.model.enums.PacienteStatusCadastro;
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
@Table(name = "pacientes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Paciente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "empresa_id", nullable = false)
    private Empresa empresa;

    @Column(name = "nome_completo", nullable = false, length = 150)
    private String nomeCompleto;

    @Column(name = "telefone_whatsapp", nullable = false, unique = true, length = 20)
    private String telefoneWhatsapp;

    @Column(name = "cpf_hash_sha256", nullable = false, unique = true, length = 64)
    private String cpfHashSha256;

    @Lob
    @Column(name = "cpf_encrypted", nullable = false, columnDefinition = "TEXT")
    private String cpfEncrypted;

    @Column(name = "cpf_mascarado", nullable = false, length = 14)
    private String cpfMascarado;

    @Column(name = "cartao_sus", nullable = false, unique = true, length = 20)
    private String cartaoSus;

    @Column(name = "data_nascimento", nullable = false)
    private LocalDate dataNascimento;

    @Column(nullable = false, length = 255)
    private String endereco;

    @Column(nullable = false, length = 80)
    private String bairro;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "local_embarque_padrao_id")
    private Local localEmbarquePadrao;

    @Column(name = "precisa_acompanhante", nullable = false)
    private boolean precisaAcompanhante;

    @Column(name = "nome_acompanhante_padrao", length = 150)
    private String nomeAcompanhantePadrao;

    @Column(name = "cpf_acompanhante_padrao", length = 14)
    private String cpfAcompanhantePadrao;

    @Column(name = "precisa_cadeira_rodas", nullable = false)
    private boolean precisaCadeiraRodas;

    @Column(name = "precisa_maca", nullable = false)
    private boolean precisaMaca;

    @Lob
    @Column(name = "observacoes_medicas", columnDefinition = "TEXT")
    private String observacoesMedicas;

    @Enumerated(EnumType.STRING)
    @Column(name = "status_cadastro", nullable = false)
    private PacienteStatusCadastro statusCadastro;

    @Lob
    @Column(name = "motivo_rejeicao_bloqueio", columnDefinition = "TEXT")
    private String motivoRejeicaoBloqueio;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "aprovado_por_usuario_id")
    private Usuario aprovadoPor;

    @Column(name = "data_aprovacao")
    private LocalDateTime dataAprovacao;

    @Column(name = "criado_em", nullable = false, insertable = false, updatable = false)
    private LocalDateTime criadoEm;

    @Column(name = "atualizado_em", nullable = false, insertable = false, updatable = false)
    private LocalDateTime atualizadoEm;
}
