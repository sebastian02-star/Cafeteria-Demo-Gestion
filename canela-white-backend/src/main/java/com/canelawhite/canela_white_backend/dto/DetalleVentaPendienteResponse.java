package com.canelawhite.canela_white_backend.dto;

import java.math.BigDecimal;

public record DetalleVentaPendienteResponse(
        Long detalleVentaId,
        Long ventaId,
        Integer productoId,
        String productoNombre,
        int cantidadVendida,
        int cantidadFacturada,
        int cantidadDisponible,
        BigDecimal precioUnitario,
        String nota
) {}