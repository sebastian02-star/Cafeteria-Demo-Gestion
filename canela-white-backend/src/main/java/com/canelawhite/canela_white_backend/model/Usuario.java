package com.canelawhite.canela_white_backend.model;

import java.time.OffsetDateTime;

public record Usuario(
        Integer id,
        Integer rolId,
        String rolNombre,
        String nombreCompleto,
        String username,
        String passwordHash,
        boolean activo,
        OffsetDateTime fechaCreacion) {}
