package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record VentaItemRequest(
        @NotNull(message = "El producto es obligatorio") Integer productoId,
        @NotNull(message = "La cantidad es obligatoria")
        @Min(value = 1, message = "La cantidad mínima es 1") Integer cantidad,
        @Size(max = 200, message = "Máximo 200 caracteres en la nota") String nota) {}