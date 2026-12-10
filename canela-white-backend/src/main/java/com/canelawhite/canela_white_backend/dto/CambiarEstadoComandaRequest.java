package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CambiarEstadoComandaRequest(
        @NotBlank(message = "El estado destino es obligatorio")
        @Pattern(
                regexp = "^(PENDIENTE|EN_PREPARACION|ENTREGADA|CANCELADA)$",
                message = "Estado inválido. Use PENDIENTE, EN_PREPARACION, ENTREGADA o CANCELADA")
        String estado,
        Boolean dineroDevuelto,
        @Size(max = 300, message = "La descripción del problema no debe superar 300 caracteres")
        String detalleIncidencia) {}