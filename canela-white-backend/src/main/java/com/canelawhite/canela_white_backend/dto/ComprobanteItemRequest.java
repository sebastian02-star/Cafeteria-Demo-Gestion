package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record ComprobanteItemRequest(
        @NotNull(message = "El detalle de venta es obligatorio")
        Long detalleVentaId,

        @NotNull(message = "La cantidad es obligatoria")
        @Min(value = 1, message = "La cantidad mínima es 1")
        Integer cantidad
) {}