package com.projeto.projeto.web;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Loga toda excecao que vira resposta HTTP, para acompanhar em tempo real
 * no terminal enquanto a API roda. Por padrao o Spring so loga excecao com
 * stack trace nos 500 — ResponseStatusException (400/401/403/404/409, a
 * maioria dos erros de negocio deste projeto) passa direto sem deixar
 * rastro no console.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleResponseStatus(ResponseStatusException ex, HttpServletRequest request) {
        HttpStatusCode status = ex.getStatusCode();
        if (status.is5xxServerError()) {
            log.error("{} {} -> {} {}", request.getMethod(), request.getRequestURI(), status.value(), ex.getReason(), ex);
        } else {
            log.warn("{} {} -> {} {}", request.getMethod(), request.getRequestURI(), status.value(), ex.getReason());
        }
        return ResponseEntity.status(status).body(corpoErro(status.value(), ex.getReason(), request));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidacao(MethodArgumentNotValidException ex, HttpServletRequest request) {
        String detalhes = ex.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .collect(Collectors.joining("; "));
        log.warn("{} {} -> 400 validacao invalida: {}", request.getMethod(), request.getRequestURI(), detalhes);

        Map<String, Object> corpo = corpoErro(HttpStatus.BAD_REQUEST.value(), "Dados invalidos", request);
        Map<String, String> campos = new LinkedHashMap<>();
        for (FieldError erro : ex.getBindingResult().getFieldErrors()) {
            campos.put(erro.getField(), erro.getDefaultMessage());
        }
        corpo.put("campos", campos);
        return ResponseEntity.badRequest().body(corpo);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> handleJsonInvalido(HttpMessageNotReadableException ex, HttpServletRequest request) {
        log.warn("{} {} -> 400 corpo da requisicao invalido/JSON malformado: {}", request.getMethod(), request.getRequestURI(), ex.getMessage());
        return ResponseEntity.badRequest()
                .body(corpoErro(HttpStatus.BAD_REQUEST.value(), "Corpo da requisicao invalido ou JSON malformado", request));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, Object>> handleTipoInvalido(MethodArgumentTypeMismatchException ex, HttpServletRequest request) {
        String mensagem = "Parametro '" + ex.getName() + "' com tipo invalido";
        log.warn("{} {} -> 400 {}", request.getMethod(), request.getRequestURI(), mensagem);
        return ResponseEntity.badRequest().body(corpoErro(HttpStatus.BAD_REQUEST.value(), mensagem, request));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleInesperado(Exception ex, HttpServletRequest request) {
        log.error("{} {} -> 500 erro inesperado", request.getMethod(), request.getRequestURI(), ex);
        return ResponseEntity.internalServerError()
                .body(corpoErro(HttpStatus.INTERNAL_SERVER_ERROR.value(), "Erro interno inesperado", request));
    }

    private Map<String, Object> corpoErro(int status, String message, HttpServletRequest request) {
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("timestamp", Instant.now().toString());
        corpo.put("status", status);
        corpo.put("message", message);
        corpo.put("path", request.getRequestURI());
        return corpo;
    }
}
