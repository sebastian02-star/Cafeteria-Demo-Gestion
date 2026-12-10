package com.canelawhite.canela_white_backend.dto;

import com.canelawhite.canela_white_backend.dao.InsumoDao.InsumoRow;
import java.math.BigDecimal;

public record InsumoResponse(
        Integer id,
        String nombre,
        String unidadMedida,
        BigDecimal stockActual,
        BigDecimal stockMinimo,
        boolean activo,
        boolean bajoStock) {

    public static InsumoResponse from(InsumoRow row) {
        boolean bajo = row.stockActual().compareTo(row.stockMinimo()) <= 0;
        return new InsumoResponse(
                row.id(),
                row.nombre(),
                row.unidadMedida(),
                row.stockActual(),
                row.stockMinimo(),
                row.activo(),
                bajo);
    }
}