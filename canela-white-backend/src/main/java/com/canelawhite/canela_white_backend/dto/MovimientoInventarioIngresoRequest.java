package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record MovimientoInventarioIngresoRequest(
        @NotNull(message = "El ítem de inventario es obligatorio")
        Long inventarioId,

        @NotNull(message = "La cantidad es obligatoria")
        @Min(value = 1, message = "La cantidad debe ser al menos 1 unidad")
        Integer cantidad,

        @NotNull(message = "El costo unitario es obligatorio")
        @DecimalMin(value = "0.00", inclusive = true, message = "El costo unitario no puede ser negativo")
        BigDecimal costoUnitario,

        @Size(max = 180, message = "El motivo no puede superar 180 caracteres")
        String motivo
) {}