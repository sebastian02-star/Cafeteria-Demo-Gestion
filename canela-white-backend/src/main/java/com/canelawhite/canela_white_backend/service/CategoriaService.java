package com.canelawhite.canela_white_backend.service;

import com.canelawhite.canela_white_backend.dao.CategoriaDao;
import com.canelawhite.canela_white_backend.dao.CategoriaDao.CategoriaRow;
import com.canelawhite.canela_white_backend.dto.CategoriaCreateRequest;
import com.canelawhite.canela_white_backend.dto.CategoriaResponse;
import com.canelawhite.canela_white_backend.exception.ApiException;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoriaService {

    private final CategoriaDao categoriaDao;

    public CategoriaService(CategoriaDao categoriaDao) {
        this.categoriaDao = categoriaDao;
    }

    public List<CategoriaResponse> listar() {
        return categoriaDao.listar().stream()
                .map(CategoriaResponse::from)
                .toList();
    }

    public CategoriaResponse obtener(Integer id) {
        CategoriaRow row = categoriaDao.buscarPorId(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "CATEGORIA_NO_ENCONTRADA",
                        "La categoría no existe"));
        return CategoriaResponse.from(row);
    }

    @Transactional
    public CategoriaResponse crear(CategoriaCreateRequest req) {
        String nombreLimpio = limpiarNombre(req.nombre());

        if (categoriaDao.buscarPorNombre(nombreLimpio).isPresent()) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "CATEGORIA_DUPLICADA",
                    "Ya existe una categoría con el nombre '" + nombreLimpio + "'");
        }

        return CategoriaResponse.from(categoriaDao.crear(nombreLimpio));
    }

    @Transactional
    public CategoriaResponse actualizar(Integer id, CategoriaCreateRequest req) {
        CategoriaRow actual = categoriaDao.buscarPorId(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "CATEGORIA_NO_ENCONTRADA",
                        "La categoría no existe"));

        String nombreLimpio = limpiarNombre(req.nombre());

        categoriaDao.buscarPorNombre(nombreLimpio)
                .filter(existente -> !existente.id().equals(actual.id()))
                .ifPresent(existente -> {
                    throw new ApiException(
                            HttpStatus.CONFLICT,
                            "CATEGORIA_DUPLICADA",
                            "Ya existe otra categoría con el nombre '" + nombreLimpio + "'");
                });

        int filas = categoriaDao.actualizar(id, nombreLimpio);
        if (filas == 0) {
            throw new ApiException(
                    HttpStatus.NOT_FOUND,
                    "CATEGORIA_NO_ENCONTRADA",
                    "La categoría no existe");
        }

        CategoriaRow actualizada = categoriaDao.buscarPorId(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "CATEGORIA_NO_ENCONTRADA",
                        "La categoría no existe"));

        return CategoriaResponse.from(actualizada);
    }

    private String limpiarNombre(String nombre) {
        if (nombre == null || nombre.isBlank()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "CAMPO_REQUERIDO",
                    "El nombre de la categoría es obligatorio");
        }
        return nombre.trim();
    }
}