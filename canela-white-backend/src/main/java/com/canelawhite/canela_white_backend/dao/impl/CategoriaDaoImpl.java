package com.canelawhite.canela_white_backend.dao.impl;

import com.canelawhite.canela_white_backend.dao.CategoriaDao;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class CategoriaDaoImpl implements CategoriaDao {

    private static final RowMapper<CategoriaRow> MAPPER = (rs, i) ->
            new CategoriaRow(rs.getInt("id"), rs.getString("nombre"));

    private final JdbcTemplate jdbc;

    public CategoriaDaoImpl(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<CategoriaRow> listar() {
        return jdbc.query("SELECT id, nombre FROM categoria ORDER BY id", MAPPER);
    }

    @Override
    public Optional<CategoriaRow> buscarPorId(Integer id) {
        return jdbc.query("SELECT id, nombre FROM categoria WHERE id = ?", MAPPER, id)
                .stream().findFirst();
    }

    @Override
    public boolean existePorId(Integer id) {
        if (id == null) {
            return false;
        }
        Boolean existe = jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM categoria WHERE id = ?)",
                Boolean.class, id);
        return Boolean.TRUE.equals(existe);
    }

    @Override
    public Optional<CategoriaRow> buscarPorNombre(String nombre) {
        return jdbc.query("SELECT id, nombre FROM categoria WHERE LOWER(nombre) = LOWER(?)", MAPPER, nombre)
                .stream().findFirst();
    }

    @Override
    public CategoriaRow crear(String nombre) {
        Integer id = jdbc.queryForObject(
                "INSERT INTO categoria (nombre) VALUES (?) RETURNING id",
                Integer.class, nombre.trim());
        return buscarPorId(id).orElseThrow();
    }

    @Override
    public int actualizar(Integer id, String nombre) {
        return jdbc.update(
                "UPDATE categoria SET nombre = ? WHERE id = ?",
                nombre.trim(),
                id);
    }
}