package com.projeto.projeto.dto;

/**
 * Espelha o JSON que o microservico Node (Bot/) devolve em /sessoes/:empresaId.
 * "qr" ja vem como data URL (base64 PNG) pronta pra <img src="...">.
 */
public record SessaoWhatsappResponse(
        String status,
        String qr,
        String numero
) {
}
