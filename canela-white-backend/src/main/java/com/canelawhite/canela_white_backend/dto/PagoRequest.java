package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;

public record PagoRequest(
        @NotBlank(message = "El método de pago es obligatorio")
        @Pattern(regexp = "^(EFECTIVO|TARJETA|YAPE|PLIN)$",
                message = "Método debe ser EFECTIVO, TARJETA, YAPE o PLIN") String metodo,
        @NotNull(message = "El monto recibido es obligatorio")
        @DecimalMin(value = "0.00", inclusive = true, message = "El monto recibido no puede ser negativo")
        @Digits(integer = 10, fraction = 2, message = "Formato numérico inválido") BigDecimal montoRecibido) {}