package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.constraints.NotNull;

public record CambiarEstadoInventarioRequest(
        @NotNull(message = "Debe indicar el estado activo")
        Boolean activo
) {}