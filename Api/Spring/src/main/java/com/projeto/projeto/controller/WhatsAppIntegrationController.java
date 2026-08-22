package com.projeto.projeto.controller;

import com.projeto.projeto.dto.CanalResponse;
import com.projeto.projeto.dto.PacienteStatusResponse;
import com.projeto.projeto.dto.SolicitarTransporteRequest;
import com.projeto.projeto.dto.SolicitarTransporteResponse;
import com.projeto.projeto.model.Atendimento;
import com.projeto.projeto.model.Paciente;
import com.projeto.projeto.model.PontoTratamento;
import com.projeto.projeto.model.SolicitacaoTransporte;
import com.projeto.projeto.model.Viagem;
import com.projeto.projeto.model.WhatsappCanalEmpresa;
import com.projeto.projeto.model.enums.OrigemSolicitacao;
import com.projeto.projeto.model.enums.PacienteStatusCadastro;
import com.projeto.projeto.model.enums.SolicitacaoStatus;
import com.projeto.projeto.model.enums.StatusEmbarque;
import com.projeto.projeto.model.enums.Turno;
import com.projeto.projeto.model.enums.ViagemStatus;
import com.projeto.projeto.repository.PacienteRepository;
import com.projeto.projeto.repository.PontoTratamentoRepository;
import com.projeto.projeto.repository.SolicitacaoTransporteRepository;
import com.projeto.projeto.repository.ViagemRepository;
import com.projeto.projeto.repository.WhatsappCanalEmpresaRepository;
import com.projeto.projeto.service.AtendimentoAllocationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

/**
 * API consumida pelo microservico Baileys (Node.js), autenticada por
 * X-API-Key (ver ServiceApiKeyFilter) — nao por JWT, ja que o bot nao e um
 * usuario nem um motorista do sistema. Implementa o fluxo descrito na
 * secao 4/8 do SCHEMA_E_ARQUITETURA_NEXTTRIP.md: resolver a empresa pelo
 * numero de WhatsApp que recebeu a mensagem, checar status do paciente
 * naquela empresa, e tentar alocar transporte automaticamente.
 */
@RestController
@RequestMapping("/api/integration/whatsapp")
public class WhatsAppIntegrationController {

    private final WhatsappCanalEmpresaRepository canalRepository;
    private final PacienteRepository pacienteRepository;
    private final ViagemRepository viagemRepository;
    private final SolicitacaoTransporteRepository solicitacaoRepository;
    private final PontoTratamentoRepository pontoTratamentoRepository;
    private final AtendimentoAllocationService allocationService;

    public WhatsAppIntegrationController(WhatsappCanalEmpresaRepository canalRepository,
                                          PacienteRepository pacienteRepository,
                                          ViagemRepository viagemRepository,
                                          SolicitacaoTransporteRepository solicitacaoRepository,
                                          PontoTratamentoRepository pontoTratamentoRepository,
                                          AtendimentoAllocationService allocationService) {
        this.canalRepository = canalRepository;
        this.pacienteRepository = pacienteRepository;
        this.viagemRepository = viagemRepository;
        this.solicitacaoRepository = solicitacaoRepository;
        this.pontoTratamentoRepository = pontoTratamentoRepository;
        this.allocationService = allocationService;
    }

    @GetMapping("/canal")
    public CanalResponse canal(@RequestParam String numero) {
        WhatsappCanalEmpresa canal = canalRepository.findByNumeroWhatsapp(numero)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Numero nao vinculado a nenhuma empresa"));
        return new CanalResponse(canal.getEmpresa().getId(), canal.getEmpresa().getNome(), canal.getStatusConexao().name());
    }

    @GetMapping("/pacientes/status")
    public PacienteStatusResponse statusPaciente(@RequestParam String telefone, @RequestParam Long empresaId) {
        Optional<Paciente> pacienteOpt = pacienteRepository.findByTelefoneWhatsapp(telefone);
        if (pacienteOpt.isEmpty()) {
            return new PacienteStatusResponse("NAO_CADASTRADO", null, null, null);
        }

        Paciente paciente = pacienteOpt.get();
        if (!paciente.getEmpresa().getId().equals(empresaId)) {
            // Nao revela em qual empresa o telefone esta cadastrado de fato -- so confirma
            // que nao e a empresa que perguntou. Vazar isso seria um canal de tenant
            // cruzando fronteira (uma empresa descobrindo onde um telefone esta cadastrado).
            return new PacienteStatusResponse("CADASTRADO_OUTRA_EMPRESA", null, null, null);
        }

        return new PacienteStatusResponse(
                paciente.getStatusCadastro().name(), paciente.getId(), paciente.getNomeCompleto(), empresaId);
    }

    @PostMapping("/solicitar-transporte")
    public ResponseEntity<SolicitarTransporteResponse> solicitarTransporte(@Valid @RequestBody SolicitarTransporteRequest request) {
        Paciente paciente = pacienteRepository.findByTelefoneWhatsapp(request.telefonePaciente())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Paciente nao cadastrado"));
        if (paciente.getStatusCadastro() != PacienteStatusCadastro.APROVADO) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Paciente ainda nao aprovado");
        }

        PontoTratamento destino = pontoTratamentoRepository.findById(request.pontoTratamentoDestinoId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ponto de tratamento nao encontrado"));

        Turno turno = parseTurno(request.turnoPretendido());

        Optional<Viagem> viagemCompativel = viagemRepository.findAll().stream()
                .filter(v -> v.getStatus() == ViagemStatus.PROGRAMADA)
                .filter(v -> v.getDataViagem().equals(request.dataPretendida()))
                .filter(v -> v.getPontoTratamentoDestino().getId().equals(destino.getId()))
                .filter(v -> v.getHorario().getTurno() == turno)
                .filter(v -> v.getVagasOcupadas() < v.getVagasTotais())
                .findFirst();

        if (viagemCompativel.isEmpty()) {
            SolicitacaoTransporte solicitacao = SolicitacaoTransporte.builder()
                    .paciente(paciente)
                    .dataPretendida(request.dataPretendida())
                    .turnoPretendido(turno)
                    .pontoTratamentoDestino(destino)
                    .precisaAcompanhante(paciente.isPrecisaAcompanhante())
                    .origemSolicitacao(OrigemSolicitacao.WHATSAPP_BOT)
                    .status(SolicitacaoStatus.PENDENTE)
                    .build();
            solicitacao = solicitacaoRepository.save(solicitacao);

            return ResponseEntity.ok(new SolicitarTransporteResponse(
                    false, null, null, null, null, null, null, solicitacao.getId(),
                    "Nenhuma viagem com vaga disponivel agora. Solicitacao registrada, a equipe vai retornar."
            ));
        }

        Viagem viagem = viagemCompativel.get();
        Atendimento atendimento = allocationService.alocar(
                viagem, paciente, StatusEmbarque.CONFIRMADO_WPP,
                paciente.isPrecisaAcompanhante(), null, null);

        return ResponseEntity.ok(new SolicitarTransporteResponse(
                true,
                atendimento.getCodigoEmbarque(),
                viagem.getId(),
                viagem.getDataViagem(),
                viagem.getHorario().getHoraSaida(),
                viagem.getMotorista().getNome(),
                viagem.getVeiculo().getPlaca(),
                null,
                "Viagem confirmada."
        ));
    }

    private Turno parseTurno(String turno) {
        try {
            return Turno.valueOf(turno);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Turno invalido: " + turno);
        }
    }
}
