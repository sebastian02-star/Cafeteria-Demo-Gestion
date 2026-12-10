package com.canelawhite.canela_white_backend.controller;

import com.canelawhite.canela_white_backend.dto.ClienteRequest;
import com.canelawhite.canela_white_backend.dto.ClienteResponse;
import com.canelawhite.canela_white_backend.service.ClienteService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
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
@RequestMapping("/api/clientes")
@PreAuthorize("hasAnyRole('SUPERADMIN', 'ADMIN')")
public class ClienteController {

    private final ClienteService clienteService;

    public ClienteController(ClienteService clienteService) {
        this.clienteService = clienteService;
    }

    @GetMapping
    public List<ClienteResponse> listar(
            @RequestParam(name = "tipoCliente", required = false) String tipoCliente,
            @RequestParam(name = "buscar", required = false) String buscar,
            @RequestParam(name = "incluirInactivos", defaultValue = "false") boolean incluirInactivos
    ) {
        return clienteService.listar(tipoCliente, buscar, incluirInactivos);
    }

    @GetMapping("/documento/{numeroDocumento}")
    public ClienteResponse buscarPorDocumento(@PathVariable String numeroDocumento) {
        return clienteService.buscarPorDocumento(numeroDocumento);
    }

    @GetMapping("/{id}")
    public ClienteResponse obtenerPorId(@PathVariable Long id) {
        return clienteService.obtenerPorId(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ClienteResponse crear(@RequestBody ClienteRequest request) {
        return clienteService.crear(request);
    }

    @PutMapping("/{id}")
    public ClienteResponse actualizar(
            @PathVariable Long id,
            @RequestBody ClienteRequest request
    ) {
        return clienteService.actualizar(id, request);
    }

    @PatchMapping("/{id}/estado")
    public ClienteResponse cambiarEstado(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> body
    ) {
        boolean activo = body != null && Boolean.TRUE.equals(body.get("activo"));
        return clienteService.cambiarEstado(id, activo);
    }
}