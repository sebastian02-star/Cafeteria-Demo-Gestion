package com.canelawhite.canela_white_backend.dto;

import java.time.OffsetDateTime;

public record CategoriaInventarioResponse(
        Long id,
        String nombre,
        String descripcion,
        boolean activo,
        OffsetDateTime fechaCreacion
) {}