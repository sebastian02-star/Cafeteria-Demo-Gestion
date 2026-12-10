package com.canelawhite.canela_white_backend.dao.impl;

import com.canelawhite.canela_white_backend.dao.MovimientoStockDao;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class MovimientoStockDaoImpl implements MovimientoStockDao {

    private static final String SELECT_BASE = """
            SELECT m.id, m.insumo_id, i.nombre AS insumo_nombre, i.unidad_medida,
                   m.tipo, m.cantidad, m.motivo, m.usuario_id, m.fecha
            FROM movimiento_stock m
            JOIN insumo i ON i.id = m.insumo_id
            """;

    private static final RowMapper<MovimientoStockRow> MAPPER = (rs, i) -> new MovimientoStockRow(
            rs.getLong("id"),
            rs.getInt("insumo_id"),
            rs.getString("insumo_nombre"),
            rs.getString("unidad_medida"),
            rs.getString("tipo"),
            rs.getBigDecimal("cantidad"),
            rs.getString("motivo"),
            rs.getInt("usuario_id"),
            rs.getObject("fecha", OffsetDateTime.class));

    private final JdbcTemplate jdbc;

    public MovimientoStockDaoImpl(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<MovimientoStockRow> listarPorInsumo(Integer insumoId) {
        return jdbc.query(SELECT_BASE + " WHERE m.insumo_id = ? ORDER BY m.fecha DESC, m.id DESC",
                MAPPER, insumoId);
    }

    @Override
    public MovimientoStockRow registrar(Integer insumoId, String tipo, BigDecimal cantidad,
                                          String motivo, Integer usuarioId) {
        Long id = jdbc.queryForObject(
                "INSERT INTO movimiento_stock (insumo_id, tipo, cantidad, motivo, usuario_id) "
                        + "VALUES (?, ?, ?, ?, ?) RETURNING id",
                Long.class, insumoId, tipo, cantidad, motivo, usuarioId);
        return jdbc.query(SELECT_BASE + " WHERE m.id = ?", MAPPER, id).stream().findFirst().orElseThrow();
    }
}