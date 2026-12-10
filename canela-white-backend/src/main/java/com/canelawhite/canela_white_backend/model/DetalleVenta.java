package com.canelawhite.canela_white_backend.model;

import java.math.BigDecimal;

public record DetalleVenta(
        Long id,
        Long ventaId,
        Integer productoId,
        String productoNombre,
        int cantidad,
        BigDecimal precioUnitario,
        BigDecimal subtotal,
        String nota) {}