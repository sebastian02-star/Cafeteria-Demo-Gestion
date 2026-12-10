package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record ProductoUpdateRequest(
        @NotNull(message = "La categoría es obligatoria") Integer categoriaId,
        @NotBlank(message = "El nombre del producto es obligatorio")
        @Size(max = 100, message = "Máximo 100 caracteres") String nombre,
        @NotNull(message = "El precio es obligatorio")
        @DecimalMin(value = "0.00", inclusive = true, message = "El precio no puede ser negativo")
        @Digits(integer = 8, fraction = 2, message = "Formato de precio inválido") BigDecimal precio,
        @NotNull(message = "El estado activo es obligatorio") Boolean activo) {}
