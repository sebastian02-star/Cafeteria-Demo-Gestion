package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;

public record ActualizarPedidoRequest(
        @Size(max = 60, message = "El nombre del cliente no debe superar 60 caracteres")
        String nombreCliente,
        @NotEmpty(message = "Debe mantener al menos un producto en el pedido")
        List<@Valid VentaItemRequest> items) {}