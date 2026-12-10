package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AnularVentaRequest(
        @NotBlank(message = "El motivo de anulación es obligatorio")
        @Size(max = 200, message = "Máximo 200 caracteres")
        String motivo,
        @NotNull(message = "Debe indicar si se devolvió el dinero al cliente")
        Boolean dineroDevuelto,
        @Size(max = 300, message = "La descripción del problema no debe superar 300 caracteres")
        String detalleIncidencia) {}