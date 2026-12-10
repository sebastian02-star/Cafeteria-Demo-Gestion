package com.canelawhite.canela_white_backend.controller;

import com.canelawhite.canela_white_backend.dto.CategoriaInventarioRequest;
import com.canelawhite.canela_white_backend.dto.CategoriaInventarioResponse;
import com.canelawhite.canela_white_backend.service.CategoriaInventarioService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/categorias-inventario")
@PreAuthorize("hasAnyRole('SUPERADMIN', 'ADMIN')")
public class CategoriaInventarioController {

    private final CategoriaInventarioService categoriaInventarioService;

    public CategoriaInventarioController(CategoriaInventarioService categoriaInventarioService) {
        this.categoriaInventarioService = categoriaInventarioService;
    }

    @GetMapping
    public List<CategoriaInventarioResponse> listar(
            @RequestParam(name = "incluirInactivas", defaultValue = "false") boolean incluirInactivas) {
        return categoriaInventarioService.listar(incluirInactivas);
    }

    @GetMapping("/{id}")
    public CategoriaInventarioResponse obtener(@PathVariable Long id) {
        return categoriaInventarioService.obtener(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CategoriaInventarioResponse crear(@Valid @RequestBody CategoriaInventarioRequest request) {
        return categoriaInventarioService.crear(request);
    }

    @PutMapping("/{id}")
    public CategoriaInventarioResponse actualizar(@PathVariable Long id,
                                                  @Valid @RequestBody CategoriaInventarioRequest request) {
        return categoriaInventarioService.actualizar(id, request);
    }
}