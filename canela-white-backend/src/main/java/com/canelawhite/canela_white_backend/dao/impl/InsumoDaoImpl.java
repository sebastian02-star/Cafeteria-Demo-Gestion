package com.canelawhite.canela_white_backend.dao.impl;

import com.canelawhite.canela_white_backend.dao.InsumoDao;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class InsumoDaoImpl implements InsumoDao {

    private static final RowMapper<InsumoRow> MAPPER = (rs, i) -> new InsumoRow(
            rs.getInt("id"),
            rs.getString("nombre"),
            rs.getString("unidad_medida"),
            rs.getBigDecimal("stock_actual"),
            rs.getBigDecimal("stock_minimo"),
            rs.getBoolean("activo"));

    private final JdbcTemplate jdbc;

    public InsumoDaoImpl(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<InsumoRow> listar(boolean soloActivos) {
        String sql = soloActivos
                ? "SELECT id, nombre, unidad_medida, stock_actual, stock_minimo, activo FROM insumo WHERE activo = TRUE ORDER BY id"
                : "SELECT id, nombre, unidad_medida, stock_actual, stock_minimo, activo FROM insumo ORDER BY id";
        return jdbc.query(sql, MAPPER);
    }

    @Override
    public Optional<InsumoRow> buscarPorId(Integer id) {
        return jdbc.query(
                "SELECT id, nombre, unidad_medida, stock_actual, stock_minimo, activo FROM insumo WHERE id = ?",
                MAPPER, id).stream().findFirst();
    }

    @Override
    public InsumoRow crear(String nombre, String unidadMedida, BigDecimal stockInicial, BigDecimal stockMinimo) {
        Integer id = jdbc.queryForObject(
                "INSERT INTO insumo (nombre, unidad_medida, stock_actual, stock_minimo) "
                        + "VALUES (?, ?, ?, ?) RETURNING id",
                Integer.class, nombre.trim(), unidadMedida.trim(), stockInicial, stockMinimo);
        return buscarPorId(id).orElseThrow();
    }

    @Override
    public int descontarStockSiDisponible(Integer id, BigDecimal cantidad) {
        return jdbc.update(
                "UPDATE insumo SET stock_actual = stock_actual - ? "
                        + "WHERE id = ? AND activo = TRUE AND stock_actual >= ?",
                cantidad, id, cantidad);
    }

    @Override
    public int sumarStock(Integer id, BigDecimal cantidad) {
        return jdbc.update(
                "UPDATE insumo SET stock_actual = stock_actual + ? WHERE id = ? AND activo = TRUE",
                cantidad, id);
    }

    @Override
    public int actualizarActivo(Integer id, boolean activo) {
        return jdbc.update("UPDATE insumo SET activo = ? WHERE id = ?", activo, id);
    }
}