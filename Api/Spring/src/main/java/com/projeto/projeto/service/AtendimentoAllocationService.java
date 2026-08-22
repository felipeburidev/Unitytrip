package com.projeto.projeto.service;

import com.projeto.projeto.model.Atendimento;
import com.projeto.projeto.model.Empresa;
import com.projeto.projeto.model.Paciente;
import com.projeto.projeto.model.Viagem;
import com.projeto.projeto.model.enums.StatusEmbarque;
import com.projeto.projeto.repository.AtendimentoRepository;
import com.projeto.projeto.repository.ViagemRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;

/**
 * Ponto unico de alocacao de um paciente em uma viagem: confere vaga,
 * calcula o valor cobrado da empresa e o repasse do motorista (a partir do
 * preco acordado pela empresa e da comissao da plataforma) e gera o codigo
 * de embarque. Usado tanto pelo CRUD de atendimentos quanto pela integracao
 * do bot do WhatsApp, para as duas vias nunca divergirem na regra de negocio.
 */
@Service
public class AtendimentoAllocationService {

    private static final String CODIGO_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int CODIGO_LENGTH = 6;

    private final AtendimentoRepository atendimentoRepository;
    private final ViagemRepository viagemRepository;
    private final SecureRandom random = new SecureRandom();

    public AtendimentoAllocationService(AtendimentoRepository atendimentoRepository, ViagemRepository viagemRepository) {
        this.atendimentoRepository = atendimentoRepository;
        this.viagemRepository = viagemRepository;
    }

    public Atendimento alocar(Viagem viagem, Paciente paciente, StatusEmbarque statusInicial,
                               boolean temAcompanhante, String nomeAcompanhante, String cpfAcompanhante) {
        int vagasNecessarias = temAcompanhante ? 2 : 1;
        if (viagem.getVagasOcupadas() + vagasNecessarias > viagem.getVagasTotais()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Nao ha vagas suficientes nesta viagem");
        }

        Empresa empresa = paciente.getEmpresa();
        BigDecimal valorCobradoEmpresa = empresa.getValorPadraoRepasseMotorista();
        BigDecimal fatorRepasse = BigDecimal.ONE.subtract(
                empresa.getPercentualComissaoPlataforma().divide(new BigDecimal("100")));
        BigDecimal valorRepasseMotorista = valorCobradoEmpresa.multiply(fatorRepasse).setScale(2, RoundingMode.HALF_UP);

        Atendimento atendimento = Atendimento.builder()
                .viagem(viagem)
                .paciente(paciente)
                .empresaPagadora(empresa)
                .codigoEmbarque(gerarCodigoEmbarque(viagem.getId()))
                .temAcompanhante(temAcompanhante)
                .nomeAcompanhante(nomeAcompanhante)
                .cpfAcompanhante(cpfAcompanhante)
                .statusEmbarque(statusInicial)
                .valorCobradoEmpresa(valorCobradoEmpresa)
                .valorRepasseMotorista(valorRepasseMotorista)
                .build();
        atendimento = atendimentoRepository.save(atendimento);

        viagem.setVagasOcupadas(viagem.getVagasOcupadas() + vagasNecessarias);
        viagemRepository.save(viagem);

        return atendimento;
    }

    private String gerarCodigoEmbarque(Long viagemId) {
        String codigo;
        do {
            StringBuilder sb = new StringBuilder(CODIGO_LENGTH);
            for (int i = 0; i < CODIGO_LENGTH; i++) {
                sb.append(CODIGO_CHARS.charAt(random.nextInt(CODIGO_CHARS.length())));
            }
            codigo = sb.toString();
        } while (atendimentoRepository.findByViagemIdAndCodigoEmbarque(viagemId, codigo).isPresent());
        return codigo;
    }
}
