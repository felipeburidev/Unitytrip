package com.projeto.projeto.controller;

import com.projeto.projeto.dto.AtualizarCanalRequest;
import com.projeto.projeto.dto.CanalResponse;
import com.projeto.projeto.dto.PacienteStatusResponse;
import com.projeto.projeto.dto.PontoTratamentoResumoResponse;
import com.projeto.projeto.dto.SolicitarTransporteRequest;
import com.projeto.projeto.dto.SolicitarTransporteResponse;
import com.projeto.projeto.model.Atendimento;
import com.projeto.projeto.model.Empresa;
import com.projeto.projeto.model.Paciente;
import com.projeto.projeto.model.PontoTratamento;
import com.projeto.projeto.model.SolicitacaoTransporte;
import com.projeto.projeto.model.Viagem;
import com.projeto.projeto.model.WhatsappCanalEmpresa;
import com.projeto.projeto.model.enums.OrigemSolicitacao;
import com.projeto.projeto.model.enums.PacienteStatusCadastro;
import com.projeto.projeto.model.enums.SolicitacaoStatus;
import com.projeto.projeto.model.enums.StatusConexaoWhatsapp;
import com.projeto.projeto.model.enums.StatusEmbarque;
import com.projeto.projeto.model.enums.Turno;
import com.projeto.projeto.repository.EmpresaRepository;
import com.projeto.projeto.repository.PacienteRepository;
import com.projeto.projeto.repository.PontoTratamentoRepository;
import com.projeto.projeto.repository.SolicitacaoTransporteRepository;
import com.projeto.projeto.repository.ViagemRepository;
import com.projeto.projeto.repository.WhatsappCanalEmpresaRepository;
import com.projeto.projeto.service.AgendamentoAutomaticoService;
import com.projeto.projeto.service.AtendimentoAllocationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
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
    private final EmpresaRepository empresaRepository;
    private final PacienteRepository pacienteRepository;
    private final ViagemRepository viagemRepository;
    private final SolicitacaoTransporteRepository solicitacaoRepository;
    private final PontoTratamentoRepository pontoTratamentoRepository;
    private final AtendimentoAllocationService allocationService;
    private final AgendamentoAutomaticoService agendamentoAutomaticoService;

    public WhatsAppIntegrationController(WhatsappCanalEmpresaRepository canalRepository,
                                          EmpresaRepository empresaRepository,
                                          PacienteRepository pacienteRepository,
                                          ViagemRepository viagemRepository,
                                          SolicitacaoTransporteRepository solicitacaoRepository,
                                          PontoTratamentoRepository pontoTratamentoRepository,
                                          AtendimentoAllocationService allocationService,
                                          AgendamentoAutomaticoService agendamentoAutomaticoService) {
        this.canalRepository = canalRepository;
        this.empresaRepository = empresaRepository;
        this.pacienteRepository = pacienteRepository;
        this.viagemRepository = viagemRepository;
        this.solicitacaoRepository = solicitacaoRepository;
        this.pontoTratamentoRepository = pontoTratamentoRepository;
        this.allocationService = allocationService;
        this.agendamentoAutomaticoService = agendamentoAutomaticoService;
    }

    @GetMapping("/pontos-tratamento")
    public List<PontoTratamentoResumoResponse> pontosTratamento() {
        return pontoTratamentoRepository.findAll().stream()
                .filter(PontoTratamento::isAtivo)
                .map(p -> new PontoTratamentoResumoResponse(p.getId(), p.getNome(), p.getCidade()))
                .toList();
    }

    @GetMapping("/canal")
    public CanalResponse canal(@RequestParam String numero) {
        WhatsappCanalEmpresa canal = canalRepository.findByNumeroWhatsapp(numero)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Numero nao vinculado a nenhuma empresa"));
        return new CanalResponse(canal.getEmpresa().getId(), canal.getEmpresa().getNome(), canal.getStatusConexao().name());
    }

    /**
     * Chamado pelo microservico Baileys quando o estado da sessao muda
     * (pareou, caiu, desconectou de vez). So exige numeroWhatsapp/sessionId
     * na primeira chamada (quando o canal ainda nao existe) -- o QR em si
     * nunca passa por aqui, fica so em memoria no Node (ver Bot/README.md).
     */
    @PutMapping("/canais/{empresaId}")
    public CanalResponse atualizarCanal(@PathVariable Long empresaId, @RequestBody AtualizarCanalRequest request) {
        Empresa empresa = empresaRepository.findById(empresaId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Empresa nao encontrada"));

        Optional<WhatsappCanalEmpresa> existente = canalRepository.findByEmpresaId(empresaId);
        if (existente.isEmpty() && (request.numeroWhatsapp() == null || request.sessionId() == null)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Canal ainda nao foi pareado (numeroWhatsapp/sessionId obrigatorios na primeira chamada)");
        }

        WhatsappCanalEmpresa canal = existente.orElseGet(() -> WhatsappCanalEmpresa.builder()
                .empresa(empresa)
                .nomeExibicao(empresa.getNome())
                .build());

        if (request.numeroWhatsapp() != null) {
            canal.setNumeroWhatsapp(request.numeroWhatsapp());
        }
        if (request.sessionId() != null) {
            canal.setSessionId(request.sessionId());
        }
        if (request.statusConexao() != null) {
            canal.setStatusConexao(parseStatusConexao(request.statusConexao()));
        }
        canal.setUltimaConexaoEm(LocalDateTime.now());

        canal = canalRepository.save(canal);
        return new CanalResponse(empresa.getId(), empresa.getNome(), canal.getStatusConexao().name());
    }

    @GetMapping("/pacientes/status")
    public PacienteStatusResponse statusPaciente(@RequestParam String telefone, @RequestParam Long empresaId) {
        Optional<Paciente> pacienteOpt = buscarPacientePorTelefone(telefone);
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
        Paciente paciente = buscarPacientePorTelefone(request.telefonePaciente())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Paciente nao cadastrado"));
        if (paciente.getStatusCadastro() != PacienteStatusCadastro.APROVADO) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Paciente ainda nao aprovado");
        }

        PontoTratamento destino = pontoTratamentoRepository.findById(request.pontoTratamentoDestinoId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ponto de tratamento nao encontrado"));

        Turno turno = parseTurno(request.turnoPretendido());

        Optional<Viagem> viagemCompativel = agendamentoAutomaticoService.encontrarOuCriarViagem(
                destino, request.dataPretendida(), turno);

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

            Optional<LocalDate> dataSugerida = agendamentoAutomaticoService.sugerirProximaDataDisponivel(
                    destino, request.dataPretendida(), turno);
            String mensagem = dataSugerida.isPresent()
                    ? "Nao ha vaga para a data pedida. Sua solicitacao ficou registrada, mas ja adiantamos: ha vaga em "
                        + dataSugerida.get() + " para o mesmo periodo."
                    : "Nenhuma viagem com vaga disponivel agora. Solicitacao registrada, a equipe vai retornar.";

            return ResponseEntity.ok(new SolicitarTransporteResponse(
                    false, null, null, null, null, null, null, solicitacao.getId(), mensagem, dataSugerida.orElse(null)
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
                "Viagem confirmada.",
                null
        ));
    }

    /**
     * Numeros brasileiros de celular oscilam entre 12 e 13 digitos (com/sem
     * o "nono digito") dependendo de como a operadora ou o proprio WhatsApp
     * normaliza o numero no JID -- o mesmo paciente pode chegar como
     * 5575999185880 ou 557599185880. Tenta o valor exato primeiro e, se nao
     * achar, tenta a variante alternando esse digito antes de desistir.
     */
    private Optional<Paciente> buscarPacientePorTelefone(String telefone) {
        Optional<Paciente> direto = pacienteRepository.findByTelefoneWhatsapp(telefone);
        if (direto.isPresent()) {
            return direto;
        }
        String variante = variarNonoDigito(telefone);
        if (variante == null) {
            return Optional.empty();
        }
        return pacienteRepository.findByTelefoneWhatsapp(variante);
    }

    private String variarNonoDigito(String telefone) {
        if (telefone == null || !telefone.startsWith("55")) {
            return null;
        }
        String restante = telefone.substring(2);
        if (restante.length() < 10 || restante.length() > 11) {
            return null;
        }
        String ddd = restante.substring(0, 2);
        String numeroLocal = restante.substring(2);
        if (numeroLocal.length() == 9 && numeroLocal.charAt(0) == '9') {
            return "55" + ddd + numeroLocal.substring(1);
        }
        if (numeroLocal.length() == 8) {
            return "55" + ddd + "9" + numeroLocal;
        }
        return null;
    }

    private Turno parseTurno(String turno) {
        try {
            return Turno.valueOf(turno);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Turno invalido: " + turno);
        }
    }

    private StatusConexaoWhatsapp parseStatusConexao(String status) {
        try {
            return StatusConexaoWhatsapp.valueOf(status);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status de conexao invalido: " + status);
        }
    }
}
