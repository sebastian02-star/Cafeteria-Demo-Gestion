package com.canelawhite.canela_white_backend.dao;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface InsumoDao {
    record InsumoRow(
            Integer id,
            String nombre,
            String unidadMedida,
            BigDecimal stockActual,
            BigDecimal stockMinimo,
            boolean activo) {}

    List<InsumoRow> listar(boolean soloActivos);
    Optional<InsumoRow> buscarPorId(Integer id);
    InsumoRow crear(String nombre, String unidadMedida, BigDecimal stockInicial, BigDecimal stockMinimo);
    /** Descuenta stock de forma atómica solo si stock_actual >= cantidad. Retorna filas afectadas. */
    int descontarStockSiDisponible(Integer id, BigDecimal cantidad);
    /** Suma stock (por ejemplo en ENTRADA o reposición). Retorna filas afectadas. */
    int sumarStock(Integer id, BigDecimal cantidad);
    int actualizarActivo(Integer id, boolean activo);
}