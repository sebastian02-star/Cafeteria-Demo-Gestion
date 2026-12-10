package com.canelawhite.canela_white_backend.controller;

import com.canelawhite.canela_white_backend.dto.ActualizarPedidoRequest;
import com.canelawhite.canela_white_backend.dto.CambiarEstadoComandaRequest;
import com.canelawhite.canela_white_backend.dto.ComandaResponse;
import com.canelawhite.canela_white_backend.security.AuthUser;
import com.canelawhite.canela_white_backend.service.ComandaService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/comandas")
@PreAuthorize("hasAnyRole('SUPERADMIN', 'ADMIN', 'BARISTA')")
public class ComandaController {

    private final ComandaService comandaService;

    public ComandaController(ComandaService comandaService) {
        this.comandaService = comandaService;
    }

    @GetMapping
    public List<ComandaResponse> listar(
            @RequestParam(name = "todas", defaultValue = "false") boolean todas) {
        return todas ? comandaService.listarTodas() : comandaService.listarActivas();
    }

    @PutMapping("/{id}/pedido")
    public ComandaResponse actualizarPedido(@PathVariable Long id,
                                          @Valid @RequestBody ActualizarPedidoRequest request,
                                          @AuthenticationPrincipal AuthUser actual) {
        Integer usuarioId = actual != null ? actual.id() : null;
        return comandaService.actualizarPedido(id, request, usuarioId);
    }

    @PatchMapping("/{id}/estado")
    public ComandaResponse actualizarEstado(@PathVariable Long id,
                                          @Valid @RequestBody CambiarEstadoComandaRequest request,
                                          @AuthenticationPrincipal AuthUser actual) {
        Integer usuarioId = actual != null ? actual.id() : null;
        return comandaService.actualizarEstado(id, request, usuarioId);
    }
}