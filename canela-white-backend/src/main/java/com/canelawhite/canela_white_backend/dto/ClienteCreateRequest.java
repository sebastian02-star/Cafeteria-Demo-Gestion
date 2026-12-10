package com.canelawhite.canela_white_backend.dto;

public record ClienteCreateRequest(
        String tipoCliente,
        String tipoDocumento,
        String numeroDocumento,
        String nombres,
        String apellidos,
        String razonSocial,
        String direccion,
        String telefono,
        String correo
) {}