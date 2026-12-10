package com.canelawhite.canela_white_backend.dao.impl;

import com.canelawhite.canela_white_backend.dao.RolDao;
import com.canelawhite.canela_white_backend.model.Rol;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class RolDaoImpl implements RolDao {

    private static final RowMapper<Rol> MAPPER = (rs, i) ->
            new Rol(rs.getInt("id"), rs.getString("nombre"), rs.getBoolean("activo"));

    private final JdbcTemplate jdbc;

    public RolDaoImpl(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<Rol> listarActivos() {
        return jdbc.query("SELECT id, nombre, activo FROM rol WHERE activo = TRUE ORDER BY id", MAPPER);
    }

    @Override
    public Optional<Rol> buscarPorId(Integer id) {
        return jdbc.query("SELECT id, nombre, activo FROM rol WHERE id = ?", MAPPER, id)
                .stream().findFirst();
    }

    @Override
    public Optional<Rol> buscarPorNombre(String nombre) {
        return jdbc.query("SELECT id, nombre, activo FROM rol WHERE nombre = ?", MAPPER, nombre)
                .stream().findFirst();
    }
}
