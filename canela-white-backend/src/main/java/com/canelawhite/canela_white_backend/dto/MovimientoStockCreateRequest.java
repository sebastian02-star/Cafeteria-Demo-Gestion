package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record MovimientoStockCreateRequest(
        @NotNull(message = "El insumo es obligatorio") Integer insumoId,
        @NotBlank(message = "El tipo de movimiento es obligatorio")
        @Pattern(regexp = "^(ENTRADA|SALIDA_USO|MERMA)$",
                message = "Tipo debe ser ENTRADA, SALIDA_USO o MERMA") String tipo,
        @NotNull(message = "La cantidad es obligatoria")
        @DecimalMin(value = "0.01", inclusive = true, message = "La cantidad debe ser mayor a 0")
        @Digits(integer = 10, fraction = 2, message = "Formato numérico inválido") BigDecimal cantidad,
        @Size(max = 200, message = "Máximo 200 caracteres") String motivo) {}