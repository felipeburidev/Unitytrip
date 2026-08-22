package com.projeto.projeto.dto;

/**
 * Versao minima da Empresa para listagem publica (ex.: dropdown de
 * cadastro de paciente) -- sem CNPJ, valores de repasse/comissao ou
 * contato interno, ja que este endpoint nao exige autenticacao.
 */
public record EmpresaPublicaResponse(
        Long id,
        String nome,
        String tipo,
        String cidade,
        String estado
) {
}
