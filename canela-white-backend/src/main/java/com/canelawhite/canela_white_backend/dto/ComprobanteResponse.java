package com.canelawhite.canela_white_backend.dto;

import com.canelawhite.canela_white_backend.model.Comprobante;
import com.canelawhite.canela_white_backend.model.ComprobanteDetalle;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public record ComprobanteResponse(
        Long id,
        Long ventaId,
        Long clienteId,
        String tipoComprobante,
        String formatoSalida,
        String serie,
        Integer correlativo,
        String numeroComprobante,
        String tipoCliente,
        String tipoDocumento,
        String numeroDocumento,
        String nombreRazonSocial,
        String direccion,
        BigDecimal subtotal,
        BigDecimal igv,
        BigDecimal total,
        String estado,
        Integer emitidoPor,
        OffsetDateTime fechaEmision,
        List<ComprobanteDetalleResponse> detalles
) {
    public static ComprobanteResponse from(Comprobante c, List<ComprobanteDetalle> detalles) {
        return new ComprobanteResponse(
                c.id(),
                c.ventaId(),
                c.clienteId(),
                c.tipoComprobante(),
                c.formatoSalida(),
                c.serie(),
                c.correlativo(),
                c.numeroComprobante(),
                c.tipoCliente(),
                c.tipoDocumento(),
                c.numeroDocumento(),
                c.nombreRazonSocial(),
                c.direccion(),
                c.subtotal(),
                c.igv(),
                c.total(),
                c.estado(),
                c.emitidoPor(),
                c.fechaEmision(),
                detalles == null
                        ? List.of()
                        : detalles.stream().map(ComprobanteDetalleResponse::from).toList()
        );
    }
}