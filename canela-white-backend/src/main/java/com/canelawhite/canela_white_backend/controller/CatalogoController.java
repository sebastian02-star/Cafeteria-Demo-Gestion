package com.canelawhite.canela_white_backend.controller;

import com.canelawhite.canela_white_backend.dto.CategoriaCreateRequest;
import com.canelawhite.canela_white_backend.dto.CategoriaResponse;
import com.canelawhite.canela_white_backend.dto.ProductoCreateRequest;
import com.canelawhite.canela_white_backend.dto.ProductoResponse;
import com.canelawhite.canela_white_backend.dto.ProductoUpdateRequest;
import com.canelawhite.canela_white_backend.service.CatalogoService;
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
@RequestMapping("/api/catalogo")
public class CatalogoController {

    private final CatalogoService catalogoService;

    public CatalogoController(CatalogoService catalogoService) {
        this.catalogoService = catalogoService;
    }

    @GetMapping("/categorias")
    @PreAuthorize("hasAnyRole('SUPERADMIN', 'ADMIN', 'BARISTA')")
    public List<CategoriaResponse> listarCategorias() {
        return catalogoService.listarCategorias();
    }

    @PostMapping("/categorias")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('SUPERADMIN', 'ADMIN')")
    public CategoriaResponse crearCategoria(@Valid @RequestBody CategoriaCreateRequest request) {
        return catalogoService.crearCategoria(request);
    }

    @GetMapping("/productos")
    @PreAuthorize("hasAnyRole('SUPERADMIN', 'ADMIN', 'BARISTA')")
    public List<ProductoResponse> listarProductos(
            @RequestParam(name = "soloActivos", defaultValue = "false") boolean soloActivos) {
        return catalogoService.listarProductos(soloActivos);
    }

    @GetMapping("/productos/{id}")
    @PreAuthorize("hasAnyRole('SUPERADMIN', 'ADMIN', 'BARISTA')")
    public ProductoResponse obtenerProducto(@PathVariable Integer id) {
        return catalogoService.obtenerProducto(id);
    }

    @PostMapping("/productos")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('SUPERADMIN', 'ADMIN')")
    public ProductoResponse crearProducto(@Valid @RequestBody ProductoCreateRequest request) {
        return catalogoService.crearProducto(request);
    }

    @PutMapping("/productos/{id}")
    @PreAuthorize("hasAnyRole('SUPERADMIN', 'ADMIN')")
    public ProductoResponse actualizarProducto(@PathVariable Integer id,
                                               @Valid @RequestBody ProductoUpdateRequest request) {
        return catalogoService.actualizarProducto(id, request);
    }
}