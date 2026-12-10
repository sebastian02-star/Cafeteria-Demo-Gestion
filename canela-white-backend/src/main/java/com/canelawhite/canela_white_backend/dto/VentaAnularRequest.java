package com.canelawhite.canela_white_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record VentaAnularRequest(
        @NotBlank(message = "El motivo de anulación es obligatorio")
        @Size(max = 200, message = "Máximo 200 caracteres") String motivoAnulacion) {}
