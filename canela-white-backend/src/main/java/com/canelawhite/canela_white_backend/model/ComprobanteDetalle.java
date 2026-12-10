package com.canelawhite.canela_white_backend.model;

import java.math.BigDecimal;

public record ComprobanteDetalle(
        Long id,
        Long comprobanteId,
        Long detalleVentaId,
        Integer productoId,
        String productoNombre,
        int cantidad,
        BigDecimal precioUnitario,
        BigDecimal subtotal,
        BigDecimal total
) {}