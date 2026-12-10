package com.canelawhite.canela_white_backend.controller;

import com.canelawhite.canela_white_backend.dto.EstadoRequest;
import com.canelawhite.canela_white_backend.dto.InventarioCreateRequest;
import com.canelawhite.canela_white_backend.dto.InventarioResponse;
import com.canelawhite.canela_white_backend.dto.InventarioUpdateRequest;
import com.canelawhite.canela_white_backend.security.AuthUser;
import com.canelawhite.canela_white_backend.service.InventarioService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/inventario")
@PreAuthorize("hasAnyRole('SUPERADMIN', 'ADMIN')")
public class InventarioController {

    private final InventarioService inventarioService;

    public InventarioController(InventarioService inventarioService) {
        this.inventarioService = inventarioService;
    }

    @GetMapping
    public List<InventarioResponse> listar(
            @RequestParam(name = "incluirInactivos", defaultValue = "false") boolean incluirInactivos) {
        return inventarioService.listar(incluirInactivos);
    }

    @GetMapping("/{id}")
    public InventarioResponse obtener(@PathVariable Long id) {
        return inventarioService.obtener(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public InventarioResponse crear(@Valid @RequestBody InventarioCreateRequest request,
                                  @AuthenticationPrincipal AuthUser actual) {
        Integer usuarioId = actual != null ? actual.id() : null;
        return inventarioService.crear(request, usuarioId);
    }

    @PutMapping("/{id}")
    public InventarioResponse actualizar(@PathVariable Long id,
                                         @Valid @RequestBody InventarioUpdateRequest request,
                                         @AuthenticationPrincipal AuthUser actual) {
        Integer usuarioId = actual != null ? actual.id() : null;
        return inventarioService.actualizar(id, request, usuarioId);
    }

    @PatchMapping("/{id}/estado")
    public InventarioResponse cambiarEstado(@PathVariable Long id,
                                            @Valid @RequestBody EstadoRequest request,
                                            @AuthenticationPrincipal AuthUser actual) {
        Integer usuarioId = actual != null ? actual.id() : null;
        return inventarioService.cambiarEstado(id, request.activo(), usuarioId);
    }
}