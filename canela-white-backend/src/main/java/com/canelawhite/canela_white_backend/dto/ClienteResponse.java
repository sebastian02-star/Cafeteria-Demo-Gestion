package com.canelawhite.canela_white_backend.dto;

import java.time.OffsetDateTime;

public record ClienteResponse(
        Long id,
        String tipoCliente,
        String tipoDocumento,
        String numeroDocumento,
        String nombres,
        String apellidos,
        String razonSocial,
        String nombreCompletoORazonSocial,
        String direccion,
        String telefono,
        String correo,
        boolean activo,
        OffsetDateTime fechaCreacion,
        OffsetDateTime fechaActualizacion
) {}