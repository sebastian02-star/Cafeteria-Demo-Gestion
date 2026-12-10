package com.canelawhite.canela_white_backend.service;

import com.canelawhite.canela_white_backend.dao.CategoriaDao;
import com.canelawhite.canela_white_backend.dao.CategoriaDao.CategoriaRow;
import com.canelawhite.canela_white_backend.dao.ProductoDao;
import com.canelawhite.canela_white_backend.dao.ProductoDao.ProductoRow;
import com.canelawhite.canela_white_backend.dto.CategoriaCreateRequest;
import com.canelawhite.canela_white_backend.dto.CategoriaResponse;
import com.canelawhite.canela_white_backend.dto.ProductoCreateRequest;
import com.canelawhite.canela_white_backend.dto.ProductoResponse;
import com.canelawhite.canela_white_backend.dto.ProductoUpdateRequest;
import com.canelawhite.canela_white_backend.exception.ApiException;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CatalogoService {

    private final CategoriaDao categoriaDao;
    private final ProductoDao productoDao;

    public CatalogoService(CategoriaDao categoriaDao, ProductoDao productoDao) {
        this.categoriaDao = categoriaDao;
        this.productoDao = productoDao;
    }

    public List<CategoriaResponse> listarCategorias() {
        return categoriaDao.listar().stream().map(CategoriaResponse::from).toList();
    }

    @Transactional
    public CategoriaResponse crearCategoria(CategoriaCreateRequest req) {
        String nombre = req.nombre().trim();
        if (categoriaDao.buscarPorNombre(nombre).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "CATEGORIA_DUPLICADA", "Ya existe una categoría con ese nombre");
        }
        CategoriaRow creada = categoriaDao.crear(nombre);
        return CategoriaResponse.from(creada);
    }

    public List<ProductoResponse> listarProductos(boolean soloActivos) {
        return productoDao.listar(soloActivos).stream().map(ProductoResponse::from).toList();
    }

    public ProductoResponse obtenerProducto(Integer id) {
        return productoDao.buscarPorId(id).map(ProductoResponse::from)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND,
                        "PRODUCTO_NO_ENCONTRADO", "El producto no existe"));
    }

    @Transactional
    public ProductoResponse crearProducto(ProductoCreateRequest req) {
        if (categoriaDao.buscarPorId(req.categoriaId()).isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "CATEGORIA_INVALIDA", "La categoría indicada no existe");
        }
        ProductoRow creado = productoDao.crear(req.categoriaId(), req.nombre().trim(), req.precio());
        return ProductoResponse.from(creado);
    }

    @Transactional
    public ProductoResponse actualizarProducto(Integer id, ProductoUpdateRequest req) {
        if (categoriaDao.buscarPorId(req.categoriaId()).isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "CATEGORIA_INVALIDA", "La categoría indicada no existe");
        }
        int filas = productoDao.actualizar(
                id, req.categoriaId(), req.nombre().trim(), req.precio(), req.activo());
        if (filas == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND,
                    "PRODUCTO_NO_ENCONTRADO", "El producto no existe");
        }
        return obtenerProducto(id);
    }
}