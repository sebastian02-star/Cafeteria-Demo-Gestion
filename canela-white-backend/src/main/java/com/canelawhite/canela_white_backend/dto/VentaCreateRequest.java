package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public record VentaCreateRequest(
        @Size(max = 60, message = "El nombre del cliente no debe superar 60 caracteres")
        String nombreCliente,
        @NotBlank(message = "El método de pago es obligatorio")
        @Pattern(regexp = "^(EFECTIVO|TARJETA|YAPE|PLIN)$",
                 message = "Método inválido. Use EFECTIVO, TARJETA, YAPE o PLIN")
        String metodoPago,
        @NotNull(message = "El monto recibido es obligatorio")
        @DecimalMin(value = "0.00", inclusive = true, message = "El monto recibido no puede ser negativo")
        @Digits(integer = 10, fraction = 2, message = "Formato de monto inválido")
        BigDecimal montoRecibido,
        @NotEmpty(message = "Debe agregar al menos un producto a la venta")
        List<@Valid VentaItemRequest> items) {}