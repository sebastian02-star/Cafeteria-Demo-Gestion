package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record ComandaEstadoRequest(
        @NotBlank(message = "El estado es obligatorio")
        @Pattern(regexp = "^(PENDIENTE|EN_PREPARACION|ENTREGADA|CANCELADA)$",
                message = "Estado inválido para comanda") String estado) {}