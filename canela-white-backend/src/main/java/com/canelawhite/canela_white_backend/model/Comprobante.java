package com.canelawhite.canela_white_backend.model;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record Comprobante(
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
        OffsetDateTime fechaEmision
) {}