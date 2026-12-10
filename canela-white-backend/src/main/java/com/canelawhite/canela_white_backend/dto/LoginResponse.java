package com.canelawhite.canela_white_backend.dto;

public record LoginResponse(
        String token,
        String tipo,
        Integer id,
        String username,
        String nombreCompleto,
        String rol,
        long expiraEnMinutos) {}
