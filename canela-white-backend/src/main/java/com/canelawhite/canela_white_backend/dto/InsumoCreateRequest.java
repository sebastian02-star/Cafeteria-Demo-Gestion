package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record InsumoCreateRequest(
        @NotBlank(message = "El nombre del insumo es obligatorio")
        @Size(max = 100, message = "Máximo 100 caracteres") String nombre,
        @NotBlank(message = "La unidad de medida es obligatoria")
        @Size(max = 20, message = "Máximo 20 caracteres") String unidadMedida,
        @NotNull(message = "El stock inicial es obligatorio")
        @DecimalMin(value = "0.00", inclusive = true, message = "El stock inicial no puede ser negativo")
        @Digits(integer = 10, fraction = 2, message = "Formato numérico inválido") BigDecimal stockInicial,
        @NotNull(message = "El stock mínimo es obligatorio")
        @DecimalMin(value = "0.00", inclusive = true, message = "El stock mínimo no puede ser negativo")
        @Digits(integer = 10, fraction = 2, message = "Formato numérico inválido") BigDecimal stockMinimo) {}