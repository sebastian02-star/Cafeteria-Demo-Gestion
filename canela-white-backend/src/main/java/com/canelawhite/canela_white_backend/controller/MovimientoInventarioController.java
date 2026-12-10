package com.canelawhite.canela_white_backend.controller;

import com.canelawhite.canela_white_backend.dto.MovimientoInventarioEgresoRequest;
import com.canelawhite.canela_white_backend.dto.MovimientoInventarioIngresoRequest;
import com.canelawhite.canela_white_backend.dto.MovimientoInventarioResponse;
import com.canelawhite.canela_white_backend.security.AuthUser;
import com.canelawhite.canela_white_backend.service.MovimientoInventarioService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/inventario")
@PreAuthorize("hasAnyRole('SUPERADMIN', 'ADMIN')")
public class MovimientoInventarioController {

    private final MovimientoInventarioService movimientoInventarioService;

    public MovimientoInventarioController(MovimientoInventarioService movimientoInventarioService) {
        this.movimientoInventarioService = movimientoInventarioService;
    }

    @PostMapping("/ingresos")
    @ResponseStatus(HttpStatus.CREATED)
    public MovimientoInventarioResponse registrarIngreso(
            @Valid @RequestBody MovimientoInventarioIngresoRequest request,
            @AuthenticationPrincipal AuthUser actual
    ) {
        Integer usuarioId = actual != null ? actual.id() : null;
        return movimientoInventarioService.registrarIngreso(request, usuarioId);
    }

    @PostMapping("/egresos")
    @ResponseStatus(HttpStatus.CREATED)
    public MovimientoInventarioResponse registrarEgreso(
            @Valid @RequestBody MovimientoInventarioEgresoRequest request,
            @AuthenticationPrincipal AuthUser actual
    ) {
        Integer usuarioId = actual != null ? actual.id() : null;
        return movimientoInventarioService.registrarEgreso(request, usuarioId);
    }

    @GetMapping("/movimientos")
    public List<MovimientoInventarioResponse> listarMovimientos(
            @RequestParam(name = "tipo", required = false) String tipo
    ) {
        return movimientoInventarioService.listarMovimientos(tipo);
    }
}