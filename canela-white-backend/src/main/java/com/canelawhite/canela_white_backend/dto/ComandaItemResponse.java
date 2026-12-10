package com.canelawhite.canela_white_backend.dto;

import java.math.BigDecimal;

public record ComandaItemResponse(
        Long detalleId,
        Integer productoId,
        String productoNombre,
        int cantidad,
        BigDecimal precioUnitario,
        BigDecimal subtotal,
        String nota) {}