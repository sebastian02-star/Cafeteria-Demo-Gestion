package com.canelawhite.canela_white_backend.dao.impl;

import com.canelawhite.canela_white_backend.dao.ProductoDao;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class ProductoDaoImpl implements ProductoDao {

    private static final String SELECT_BASE = """
            SELECT p.id, p.categoria_id, c.nombre AS categoria_nombre, p.nombre, p.precio, p.activo
            FROM producto p
            JOIN categoria c ON c.id = p.categoria_id
            """;

    private static final RowMapper<ProductoRow> MAPPER = (rs, i) -> new ProductoRow(
            rs.getInt("id"),
            rs.getInt("categoria_id"),
            rs.getString("categoria_nombre"),
            rs.getString("nombre"),
            rs.getBigDecimal("precio"),
            rs.getBoolean("activo"));

    private final JdbcTemplate jdbc;

    public ProductoDaoImpl(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<ProductoRow> listar(boolean soloActivos) {
        String sql = soloActivos
                ? SELECT_BASE + " WHERE p.activo = TRUE ORDER BY p.id"
                : SELECT_BASE + " ORDER BY p.id";
        return jdbc.query(sql, MAPPER);
    }

    @Override
    public Optional<ProductoRow> buscarPorId(Integer id) {
        return jdbc.query(SELECT_BASE + " WHERE p.id = ?", MAPPER, id).stream().findFirst();
    }

    @Override
    public ProductoRow crear(Integer categoriaId, String nombre, BigDecimal precio) {
        Integer id = jdbc.queryForObject(
                "INSERT INTO producto (categoria_id, nombre, precio) VALUES (?, ?, ?) RETURNING id",
                Integer.class, categoriaId, nombre.trim(), precio);
        return buscarPorId(id).orElseThrow();
    }

    @Override
    public int actualizar(Integer id, Integer categoriaId, String nombre, BigDecimal precio, boolean activo) {
        return jdbc.update(
                "UPDATE producto SET categoria_id = ?, nombre = ?, precio = ?, activo = ? WHERE id = ?",
                categoriaId, nombre.trim(), precio, activo, id);
    }
}