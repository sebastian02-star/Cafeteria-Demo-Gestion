package com.canelawhite.canela_white_backend.dao;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public interface MovimientoInventarioDao {

    record MovimientoInventarioRow(
            Long id,
            Long inventarioId,
            String codigoItem,
            String nombreItem,
            Long categoriaId,
            String categoriaNombre,
            String tipo,
            int cantidad,
            BigDecimal costoUnitario,
            int stockAnterior,
            int stockResultante,
            String motivo,
            Integer usuarioId,
            OffsetDateTime fechaCreacion
    ) {}

    MovimientoInventarioRow insertar(
            Long inventarioId,
            String tipo,
            int cantidad,
            BigDecimal costoUnitario,
            int stockAnterior,
            int stockResultante,
            String motivo,
            Integer usuarioId
    );

    List<MovimientoInventarioRow> listar(String tipo);
}