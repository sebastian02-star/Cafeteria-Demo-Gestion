package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UsuarioUpdateRequest(
        @NotNull(message = "El rol es obligatorio") Integer rolId,
        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 100, message = "Máximo 100 caracteres") String nombreCompleto,
        @NotBlank(message = "El usuario es obligatorio")
        @Size(min = 3, max = 50, message = "Entre 3 y 50 caracteres")
        @Pattern(regexp = "^[a-zA-Z0-9._-]+$", message = "Solo letras, números, punto, guion y guion bajo") String username,
        @Size(max = 72, message = "Máximo 72 caracteres") String password) {}
        