package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.constraints.NotNull;

public record EstadoRequest(@NotNull(message = "El estado es obligatorio") Boolean activo) {}
