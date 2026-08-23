package com.projeto.projeto.service;

import com.projeto.projeto.dto.SessaoWhatsappResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

/**
 * Cliente HTTP do microservico Baileys (Bot/, Node.js). O Spring proxia
 * inicio de sessao/QR/status/encerramento pra ca, pra o frontend so
 * precisar falar com a API Spring (autenticacao JWT normal, tenant-scoped)
 * em vez de bater direto no Node -- que fica so acessivel a partir do
 * Spring, autenticado pela mesma X-API-Key da integracao WhatsApp.
 */
@Service
public class BotClient {

    private final RestClient restClient;

    public BotClient(@Value("${bot.service.url}") String botServiceUrl,
                      @Value("${integration.whatsapp.api-key}") String apiKey) {
        this.restClient = RestClient.builder()
                .baseUrl(botServiceUrl)
                .defaultHeader("X-API-Key", apiKey)
                .build();
    }

    public SessaoWhatsappResponse iniciarSessao(Long empresaId) {
        return chamar(() -> restClient.post()
                .uri("/sessoes/{empresaId}/iniciar", empresaId)
                .retrieve()
                .body(SessaoWhatsappResponse.class));
    }

    public SessaoWhatsappResponse statusSessao(Long empresaId) {
        return chamar(() -> restClient.get()
                .uri("/sessoes/{empresaId}", empresaId)
                .retrieve()
                .body(SessaoWhatsappResponse.class));
    }

    public SessaoWhatsappResponse encerrarSessao(Long empresaId) {
        return chamar(() -> restClient.post()
                .uri("/sessoes/{empresaId}/encerrar", empresaId)
                .retrieve()
                .body(SessaoWhatsappResponse.class));
    }

    private SessaoWhatsappResponse chamar(java.util.function.Supplier<SessaoWhatsappResponse> chamada) {
        try {
            return chamada.get();
        } catch (RestClientException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Servico de WhatsApp (Bot) indisponivel no momento", e);
        }
    }
}
