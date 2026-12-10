package com.canelawhite.canela_white_backend.dao;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public interface MovimientoStockDao {
    record MovimientoStockRow(
            Long id,
            Integer insumoId,
            String insumoNombre,
            String unidadMedida,
            String tipo,
            BigDecimal cantidad,
            String motivo,
            Integer usuarioId,
            OffsetDateTime fecha) {}

    List<MovimientoStockRow> listarPorInsumo(Integer insumoId);
    MovimientoStockRow registrar(
            Integer insumoId,
            String tipo,
            BigDecimal cantidad,
            String motivo,
            Integer usuarioId);
}