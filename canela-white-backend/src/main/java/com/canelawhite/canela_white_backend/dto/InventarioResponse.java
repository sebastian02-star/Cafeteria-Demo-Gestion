package com.canelawhite.canela_white_backend.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record InventarioResponse(
        Long id,
        String codigo,
        String nombre,
        Long categoriaId,
        String categoriaNombre,
        int stockActual,
        int stockMinimo,
        BigDecimal costoUnitario,
        boolean stockBajo,
        boolean activo,
        OffsetDateTime fechaCreacion,
        OffsetDateTime fechaActualizacion
) {}