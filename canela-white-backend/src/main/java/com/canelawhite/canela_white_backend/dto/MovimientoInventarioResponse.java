package com.canelawhite.canela_white_backend.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record MovimientoInventarioResponse(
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