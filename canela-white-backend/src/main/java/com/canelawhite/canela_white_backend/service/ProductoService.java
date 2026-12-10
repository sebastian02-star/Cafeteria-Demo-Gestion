package com.canelawhite.canela_white_backend.service;

import com.canelawhite.canela_white_backend.dao.CategoriaDao;
import com.canelawhite.canela_white_backend.dao.ProductoDao;
import com.canelawhite.canela_white_backend.dao.ProductoDao.ProductoRow;
import com.canelawhite.canela_white_backend.dto.ProductoCreateRequest;
import com.canelawhite.canela_white_backend.dto.ProductoResponse;
import com.canelawhite.canela_white_backend.dto.ProductoUpdateRequest;
import com.canelawhite.canela_white_backend.exception.ApiException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductoService {

    private final ProductoDao productoDao;
    private final CategoriaDao categoriaDao;

    public ProductoService(ProductoDao productoDao, CategoriaDao categoriaDao) {
        this.productoDao = productoDao;
        this.categoriaDao = categoriaDao;
    }

    public List<ProductoResponse> listar(boolean soloActivos) {
        return productoDao.listar(soloActivos).stream()
                .map(ProductoResponse::from)
                .toList();
    }

    public ProductoResponse obtener(Integer id) {
        ProductoRow row = productoDao.buscarPorId(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND,
                        "PRODUCTO_NO_ENCONTRADO", "El producto no existe"));
        return ProductoResponse.from(row);
    }

    @Transactional
    public ProductoResponse crear(ProductoCreateRequest req) {
        validarCategoriaExiste(req.categoriaId());
        String nombreLimpio = normalizarNombre(req.nombre());
        BigDecimal precioNormalizado = normalizarPrecio(req.precio());

        ProductoRow creado = productoDao.crear(req.categoriaId(), nombreLimpio, precioNormalizado);
        return ProductoResponse.from(creado);
    }

    @Transactional
    public ProductoResponse actualizar(Integer id, ProductoUpdateRequest req) {
        obtener(id);
        validarCategoriaExiste(req.categoriaId());
        String nombreLimpio = normalizarNombre(req.nombre());
        BigDecimal precioNormalizado = normalizarPrecio(req.precio());

        int filas = productoDao.actualizar(
                id,
                req.categoriaId(),
                nombreLimpio,
                precioNormalizado,
                req.activo());

        if (filas == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND,
                    "PRODUCTO_NO_ENCONTRADO", "El producto no existe");
        }

        return obtener(id);
    }

    private void validarCategoriaExiste(Integer categoriaId) {
        if (!categoriaDao.existePorId(categoriaId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "CATEGORIA_NO_EXISTE", "La categoría seleccionada no existe");
        }
    }

    private String normalizarNombre(String nombre) {
        String limpio = nombre.trim().replaceAll("\\s+", " ");
        if (limpio.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "NOMBRE_INVALIDO", "El nombre del producto no puede estar vacío");
        }
        return limpio;
    }

    private BigDecimal normalizarPrecio(BigDecimal precio) {
        BigDecimal escalado = precio.setScale(2, RoundingMode.HALF_UP);
        if (escalado.compareTo(BigDecimal.ZERO) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "PRECIO_INVALIDO", "El precio no puede ser negativo");
        }
        return escalado;
    }
}
