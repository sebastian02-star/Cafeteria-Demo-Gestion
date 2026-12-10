package com.canelawhite.canela_white_backend.model;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record Pago(
        Long id,
        Long ventaId,
        String metodo,
        BigDecimal montoRecibido,
        BigDecimal vuelto,
        OffsetDateTime fecha) {}