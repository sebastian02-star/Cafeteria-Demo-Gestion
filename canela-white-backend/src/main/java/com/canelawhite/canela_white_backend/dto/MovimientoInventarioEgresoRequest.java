package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record MovimientoInventarioEgresoRequest(
        @NotNull(message = "El ítem de inventario es obligatorio")
        Long inventarioId,

        @NotNull(message = "La cantidad es obligatoria")
        @Min(value = 1, message = "La cantidad debe ser al menos 1 unidad")
        Integer cantidad,

        @Size(max = 180, message = "El motivo no puede superar 180 caracteres")
        String motivo
) {}