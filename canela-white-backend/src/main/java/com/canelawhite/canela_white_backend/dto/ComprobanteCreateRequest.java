package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record ComprobanteCreateRequest(
        @NotNull(message = "La venta es obligatoria")
        Long ventaId,

        @NotBlank(message = "El tipo de comprobante es obligatorio")
        String tipoComprobante,

        @NotBlank(message = "El formato de salida es obligatorio")
        String formatoSalida,

        Long clienteId,
        String tipoCliente,
        String tipoDocumento,
        String numeroDocumento,
        String nombreRazonSocial,
        String direccion,

        @Valid
        List<ComprobanteItemRequest> items
) {}