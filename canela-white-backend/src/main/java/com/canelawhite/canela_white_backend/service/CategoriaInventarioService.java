package com.canelawhite.canela_white_backend.service;

import com.canelawhite.canela_white_backend.dao.CategoriaInventarioDao;
import com.canelawhite.canela_white_backend.dao.CategoriaInventarioDao.CategoriaInventarioRow;
import com.canelawhite.canela_white_backend.dto.CategoriaInventarioRequest;
import com.canelawhite.canela_white_backend.dto.CategoriaInventarioResponse;
import com.canelawhite.canela_white_backend.exception.ApiException;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoriaInventarioService {

    private final CategoriaInventarioDao categoriaInventarioDao;

    public CategoriaInventarioService(CategoriaInventarioDao categoriaInventarioDao) {
        this.categoriaInventarioDao = categoriaInventarioDao;
    }

    public List<CategoriaInventarioResponse> listar(boolean incluirInactivas) {
        return categoriaInventarioDao.listar(incluirInactivas).stream()
                .map(this::mapear)
                .toList();
    }

    public CategoriaInventarioResponse obtener(Long id) {
        return mapear(buscarOError(id));
    }

    @Transactional
    public CategoriaInventarioResponse crear(CategoriaInventarioRequest req) {
        String nombreLimpio = limpiarNombre(req.nombre());
        String descLimpia = req.descripcion() != null && !req.descripcion().isBlank()
                ? req.descripcion().trim()
                : null;

        if (categoriaInventarioDao.existeNombre(nombreLimpio, null)) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "CATEGORIA_INVENTARIO_DUPLICADA",
                    "Ya existe una categoría de inventario con el nombre '" + nombreLimpio + "'"
            );
        }

        return mapear(categoriaInventarioDao.crear(nombreLimpio, descLimpia));
    }

    @Transactional
    public CategoriaInventarioResponse actualizar(Long id, CategoriaInventarioRequest req) {
        CategoriaInventarioRow actual = buscarOError(id);
        String nombreLimpio = limpiarNombre(req.nombre());
        String descLimpia = req.descripcion() != null && !req.descripcion().isBlank()
                ? req.descripcion().trim()
                : null;
        boolean estadoFinal = req.activo() != null ? req.activo() : actual.activo();

        if (categoriaInventarioDao.existeNombre(nombreLimpio, id)) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "CATEGORIA_INVENTARIO_DUPLICADA",
                    "Ya existe otra categoría de inventario con el nombre '" + nombreLimpio + "'"
            );
        }

        int filas = categoriaInventarioDao.actualizar(id, nombreLimpio, descLimpia, estadoFinal);
        if (filas == 0) {
            throw new ApiException(
                    HttpStatus.NOT_FOUND,
                    "CATEGORIA_INVENTARIO_NO_ENCONTRADA",
                    "La categoría de inventario no existe"
            );
        }

        return mapear(buscarOError(id));
    }

    private CategoriaInventarioRow buscarOError(Long id) {
        return categoriaInventarioDao.buscarPorId(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "CATEGORIA_INVENTARIO_NO_ENCONTRADA",
                        "La categoría de inventario no existe"
                ));
    }

    private String limpiarNombre(String valor) {
        if (valor == null || valor.isBlank()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "CAMPO_REQUERIDO",
                    "El campo 'nombre' es obligatorio"
            );
        }
        return valor.trim();
    }

    private CategoriaInventarioResponse mapear(CategoriaInventarioRow row) {
        return new CategoriaInventarioResponse(
                row.id(),
                row.nombre(),
                row.descripcion(),
                row.activo(),
                row.fechaCreacion()
        );
    }
}