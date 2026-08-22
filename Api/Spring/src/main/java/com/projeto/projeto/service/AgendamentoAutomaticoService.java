package com.projeto.projeto.service;

import com.projeto.projeto.model.Horario;
import com.projeto.projeto.model.Local;
import com.projeto.projeto.model.Motorista;
import com.projeto.projeto.model.PontoTratamento;
import com.projeto.projeto.model.Veiculo;
import com.projeto.projeto.model.Viagem;
import com.projeto.projeto.model.enums.MotoristaStatusAprovacao;
import com.projeto.projeto.model.enums.MotoristaStatusDisponibilidade;
import com.projeto.projeto.model.enums.Turno;
import com.projeto.projeto.model.enums.VeiculoStatus;
import com.projeto.projeto.model.enums.ViagemStatus;
import com.projeto.projeto.repository.HorarioRepository;
import com.projeto.projeto.repository.LocalRepository;
import com.projeto.projeto.repository.MotoristaRepository;
import com.projeto.projeto.repository.ViagemRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Resolve uma viagem para uma solicitacao de transporte (destino + data +
 * turno): primeiro tenta achar uma viagem ja programada com vaga, e so na
 * falta dela tenta montar uma nova sozinho, a partir de motoristas e
 * veiculos disponiveis no marketplace. Mantem o paciente fora da fila de
 * espera manual sempre que a frota permitir atende-lo na hora.
 */
@Service
public class AgendamentoAutomaticoService {

    private final ViagemRepository viagemRepository;
    private final MotoristaRepository motoristaRepository;
    private final LocalRepository localRepository;
    private final HorarioRepository horarioRepository;

    public AgendamentoAutomaticoService(ViagemRepository viagemRepository, MotoristaRepository motoristaRepository,
                                         LocalRepository localRepository, HorarioRepository horarioRepository) {
        this.viagemRepository = viagemRepository;
        this.motoristaRepository = motoristaRepository;
        this.localRepository = localRepository;
        this.horarioRepository = horarioRepository;
    }

    public Optional<Viagem> encontrarOuCriarViagem(PontoTratamento destino, LocalDate data, Turno turno) {
        Optional<Viagem> existente = buscarViagemComVaga(destino, data, turno);
        if (existente.isPresent()) {
            return existente;
        }
        return criarViagemAutomatica(destino, data, turno);
    }

    private Optional<Viagem> buscarViagemComVaga(PontoTratamento destino, LocalDate data, Turno turno) {
        return viagemRepository.findAll().stream()
                .filter(v -> v.getStatus() == ViagemStatus.PROGRAMADA)
                .filter(v -> v.getDataViagem().equals(data))
                .filter(v -> v.getPontoTratamentoDestino().getId().equals(destino.getId()))
                .filter(v -> v.getHorario().getTurno() == turno)
                .filter(v -> v.getVagasOcupadas() < v.getVagasTotais())
                .findFirst();
    }

    private Optional<Viagem> criarViagemAutomatica(PontoTratamento destino, LocalDate data, Turno turno) {
        List<Horario> horarios = horarioRepository.findByTurnoAndAtivoTrue(turno);
        if (horarios.isEmpty()) {
            return Optional.empty();
        }
        Horario horario = horarios.get(0);

        List<Motorista> disponiveis = motoristaRepository.findByStatusAprovacaoAndStatusDisponibilidade(
                        MotoristaStatusAprovacao.APROVADO, MotoristaStatusDisponibilidade.DISPONIVEL).stream()
                .filter(m -> m.getVeiculoPadrao() != null)
                .filter(m -> m.getVeiculoPadrao().getStatus() == VeiculoStatus.DISPONIVEL)
                .filter(m -> semConflitoDeHorario(m, data, horario))
                .sorted(Comparator.comparing(Motorista::getId))
                .toList();

        if (disponiveis.isEmpty()) {
            return Optional.empty();
        }
        Motorista motorista = disponiveis.get(0);
        Veiculo veiculo = motorista.getVeiculoPadrao();

        Optional<Local> localOrigem = localRepository.findByAtivoTrue().stream()
                .max(Comparator.comparing(Local::isPontoDeEncontroPadrao));
        if (localOrigem.isEmpty()) {
            return Optional.empty();
        }

        Viagem viagem = Viagem.builder()
                .codigoViagem(gerarCodigoViagem(data))
                .dataViagem(data)
                .horario(horario)
                .motorista(motorista)
                .veiculo(veiculo)
                .localOrigem(localOrigem.get())
                .pontoTratamentoDestino(destino)
                .vagasTotais(veiculo.getCapacidadePacientes())
                .vagasOcupadas(0)
                .status(ViagemStatus.PROGRAMADA)
                .build();

        return Optional.of(viagemRepository.save(viagem));
    }

    private boolean semConflitoDeHorario(Motorista motorista, LocalDate data, Horario horario) {
        return viagemRepository.findByMotoristaIdAndDataViagem(motorista.getId(), data).stream()
                .filter(v -> v.getStatus() == ViagemStatus.PROGRAMADA || v.getStatus() == ViagemStatus.EM_ANDAMENTO)
                .noneMatch(v -> v.getHorario().getId().equals(horario.getId()));
    }

    private String gerarCodigoViagem(LocalDate data) {
        String base = "VG-" + data.toString().replace("-", "") + "-";
        String codigo;
        do {
            codigo = base + String.format("%04d", ThreadLocalRandom.current().nextInt(0, 10000));
        } while (viagemRepository.findByCodigoViagem(codigo).isPresent());
        return codigo;
    }
}
