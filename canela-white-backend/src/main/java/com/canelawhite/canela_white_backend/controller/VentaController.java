package com.canelawhite.canela_white_backend.controller;

import com.canelawhite.canela_white_backend.dto.AnularVentaRequest;
import com.canelawhite.canela_white_backend.dto.VentaCreateRequest;
import com.canelawhite.canela_white_backend.dto.VentaResponse;
import com.canelawhite.canela_white_backend.security.AuthUser;
import com.canelawhite.canela_white_backend.service.VentaService;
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
@RequestMapping("/api/ventas")
@PreAuthorize("hasAnyRole('SUPERADMIN', 'ADMIN')")
public class VentaController {

    private final VentaService ventaService;

    public VentaController(VentaService ventaService) {
        this.ventaService = ventaService;
    }

    @GetMapping
    public List<VentaResponse> listarRecientes(@RequestParam(defaultValue = "30") int limite) {
        return ventaService.listarRecientes(limite);
    }

    @GetMapping("/{id}")
    public VentaResponse obtener(@PathVariable Long id) {
        return ventaService.obtener(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public VentaResponse registrar(@Valid @RequestBody VentaCreateRequest request,
                                   @AuthenticationPrincipal AuthUser actual) {
        return ventaService.registrarVenta(request, actual.id());
    }

    @PatchMapping("/{id}/anular")
    public VentaResponse anular(@PathVariable Long id,
                                @Valid @RequestBody AnularVentaRequest request,
                                @AuthenticationPrincipal AuthUser actual) {
        return ventaService.anular(id, request, actual.id());
    }
}