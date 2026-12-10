package com.canelawhite.canela_white_backend.controller;

import com.canelawhite.canela_white_backend.dto.EstadoRequest;
import com.canelawhite.canela_white_backend.dto.RolResponse;
import com.canelawhite.canela_white_backend.dto.UsuarioCreateRequest;
import com.canelawhite.canela_white_backend.dto.UsuarioResponse;
import com.canelawhite.canela_white_backend.dto.UsuarioUpdateRequest;
import com.canelawhite.canela_white_backend.security.AuthUser;
import com.canelawhite.canela_white_backend.service.UsuarioService;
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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/usuarios")
@PreAuthorize("hasRole('SUPERADMIN')")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @GetMapping
    public List<UsuarioResponse> listar() {
        return usuarioService.listar();
    }

    @GetMapping("/roles")
    public List<RolResponse> roles() {
        return usuarioService.listarRoles();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioResponse crear(@Valid @RequestBody UsuarioCreateRequest request) {
        return usuarioService.crear(request);
    }

    @PatchMapping("/{id}/estado")
    public UsuarioResponse cambiarEstado(@PathVariable Integer id,
                                         @Valid @RequestBody EstadoRequest request,
                                         @AuthenticationPrincipal AuthUser actual) {
        return usuarioService.cambiarEstado(id, request.activo(), actual.id());
    }

    @PutMapping("/{id}")
    public UsuarioResponse actualizar(@PathVariable Integer id,
                                    @Valid @RequestBody UsuarioUpdateRequest request,
                                    @AuthenticationPrincipal AuthUser actual) {
        return usuarioService.actualizar(id, request);
    }
}