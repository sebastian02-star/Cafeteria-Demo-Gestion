package com.canelawhite.canela_white_backend.dto;

import com.canelawhite.canela_white_backend.dao.ProductoDao.ProductoRow;
import java.math.BigDecimal;

public record ProductoResponse(
        Integer id,
        Integer categoriaId,
        String categoriaNombre,
        String nombre,
        BigDecimal precio,
        boolean activo) {

    public static ProductoResponse from(ProductoRow row) {
        return new ProductoResponse(
                row.id(),
                row.categoriaId(),
                row.categoriaNombre(),
                row.nombre(),
                row.precio(),
                row.activo());
    }
}