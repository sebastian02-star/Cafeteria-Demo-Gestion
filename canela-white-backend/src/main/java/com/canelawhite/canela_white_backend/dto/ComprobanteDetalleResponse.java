package com.canelawhite.canela_white_backend.dto;

import com.canelawhite.canela_white_backend.model.ComprobanteDetalle;
import java.math.BigDecimal;

public record ComprobanteDetalleResponse(
        Long id,
        Long comprobanteId,
        Long detalleVentaId,
        Integer productoId,
        String productoNombre,
        int cantidad,
        BigDecimal precioUnitario,
        BigDecimal subtotal,
        BigDecimal total
) {
    public static ComprobanteDetalleResponse from(ComprobanteDetalle d) {
        return new ComprobanteDetalleResponse(
                d.id(),
                d.comprobanteId(),
                d.detalleVentaId(),
                d.productoId(),
                d.productoNombre(),
                d.cantidad(),
                d.precioUnitario(),
                d.subtotal(),
                d.total()
        );
    }
}