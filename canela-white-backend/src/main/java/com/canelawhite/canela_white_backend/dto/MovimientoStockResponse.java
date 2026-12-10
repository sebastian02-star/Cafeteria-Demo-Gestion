package com.canelawhite.canela_white_backend.dto;

import com.canelawhite.canela_white_backend.dao.MovimientoStockDao.MovimientoStockRow;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record MovimientoStockResponse(
        Long id,
        Integer insumoId,
        String insumoNombre,
        String unidadMedida,
        String tipo,
        BigDecimal cantidad,
        String motivo,
        Integer usuarioId,
        OffsetDateTime fecha) {

    public static MovimientoStockResponse from(MovimientoStockRow row) {
        return new MovimientoStockResponse(
                row.id(),
                row.insumoId(),
                row.insumoNombre(),
                row.unidadMedida(),
                row.tipo(),
                row.cantidad(),
                row.motivo(),
                row.usuarioId(),
                row.fecha());
    }
}