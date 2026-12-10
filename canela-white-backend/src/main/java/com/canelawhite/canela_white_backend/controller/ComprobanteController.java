package com.canelawhite.canela_white_backend.controller;

import com.canelawhite.canela_white_backend.dto.ComprobanteCreateRequest;
import com.canelawhite.canela_white_backend.dto.ComprobanteResponse;
import com.canelawhite.canela_white_backend.dto.DetalleVentaPendienteResponse;
import com.canelawhite.canela_white_backend.security.AuthUser;
import com.canelawhite.canela_white_backend.service.ComprobanteService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/comprobantes")
@PreAuthorize("hasAnyRole('SUPERADMIN', 'ADMIN')")
public class ComprobanteController {

    private final ComprobanteService comprobanteService;

    public ComprobanteController(ComprobanteService comprobanteService) {
        this.comprobanteService = comprobanteService;
    }

    @GetMapping
    public List<ComprobanteResponse> listarRecientes(@RequestParam(defaultValue = "30") int limite) {
        return comprobanteService.listarRecientes(limite);
    }

    @GetMapping("/{id}")
    public ComprobanteResponse obtener(@PathVariable Long id) {
        return comprobanteService.obtener(id);
    }

    @GetMapping("/venta/{ventaId}")
    public List<ComprobanteResponse> listarPorVenta(@PathVariable Long ventaId) {
        return comprobanteService.listarPorVenta(ventaId);
    }

    @GetMapping("/venta/{ventaId}/pendientes")
    public List<DetalleVentaPendienteResponse> listarPendientesPorVenta(@PathVariable Long ventaId) {
        return comprobanteService.listarPendientesPorVenta(ventaId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ComprobanteResponse emitir(@Valid @RequestBody ComprobanteCreateRequest request,
                                      @AuthenticationPrincipal AuthUser actual) {
        return comprobanteService.emitir(request, actual.id());
    }

    @PatchMapping("/{id}/anular")
    public ComprobanteResponse anular(@PathVariable Long id) {
        return comprobanteService.anular(id);
    }
}