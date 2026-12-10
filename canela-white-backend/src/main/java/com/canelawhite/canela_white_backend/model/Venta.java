package com.canelawhite.canela_white_backend.model;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record Venta(
        Long id,
        OffsetDateTime fecha,
        Integer usuarioId,
        String cajeroUsername,
        BigDecimal igvPorcentaje,
        BigDecimal subtotal,
        BigDecimal igv,
        BigDecimal total,
        String estado,
        Integer anuladaPor,
        String anuladaPorUsername,
        String motivoAnulacion,
        OffsetDateTime fechaAnulacion) {}