package com.canelawhite.canela_white_backend.service;

import com.canelawhite.canela_white_backend.dao.InventarioDao;
import com.canelawhite.canela_white_backend.dao.InventarioDao.InventarioRow;
import com.canelawhite.canela_white_backend.dto.InventarioCreateRequest;
import com.canelawhite.canela_white_backend.dto.InventarioResponse;
import com.canelawhite.canela_white_backend.dto.InventarioUpdateRequest;
import com.canelawhite.canela_white_backend.exception.ApiException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InventarioService {

    private final InventarioDao inventarioDao;

    public InventarioService(InventarioDao inventarioDao) {
        this.inventarioDao = inventarioDao;
    }

    public List<InventarioResponse> listar(boolean incluirInactivos) {
        return inventarioDao.listarTodos(incluirInactivos).stream()
                .map(this::mapear)
                .toList();
    }

    public InventarioResponse obtener(Long id) {
        return mapear(buscarOError(id));
    }

    @Transactional
    public InventarioResponse crear(InventarioCreateRequest req, Integer usuarioId) {
        String codigoLimpio = limpiarRequerido(req.codigo(), "código").toUpperCase();
        String nombreLimpio = limpiarRequerido(req.nombre(), "nombre");
        Long categoriaId = validarCategoriaId(req.categoriaId());

        if (inventarioDao.existeCodigo(codigoLimpio, null)) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "CODIGO_INVENTARIO_DUPLICADO",
                    "Ya existe un producto en inventario con el código '" + codigoLimpio + "'");
        }

        int stockActual = req.stockActual() != null ? req.stockActual() : 0;
        int stockMinimo = req.stockMinimo() != null ? req.stockMinimo() : 0;

        InventarioRow creado = inventarioDao.insertar(
                codigoLimpio,
                nombreLimpio,
                categoriaId,
                stockActual,
                stockMinimo,
                moneda(req.costoUnitario()),
                usuarioId);

        return mapear(creado);
    }

    @Transactional
    public InventarioResponse actualizar(Long id, InventarioUpdateRequest req, Integer usuarioId) {
        InventarioRow actual = buscarOError(id);

        String codigoLimpio = limpiarRequerido(req.codigo(), "código").toUpperCase();
        String nombreLimpio = limpiarRequerido(req.nombre(), "nombre");
        Long categoriaId = req.categoriaId() != null ? validarCategoriaId(req.categoriaId()) : actual.categoriaId();

        if (inventarioDao.existeCodigo(codigoLimpio, id)) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "CODIGO_INVENTARIO_DUPLICADO",
                    "Ya existe otro producto en inventario con el código '" + codigoLimpio + "'");
        }

        int stockActual = req.stockActual() != null ? req.stockActual() : actual.stockActual();
        int stockMinimo = req.stockMinimo() != null ? req.stockMinimo() : actual.stockMinimo();
        boolean estadoFinal = req.activo() != null ? req.activo() : actual.activo();

        int filas = inventarioDao.actualizar(
                id,
                codigoLimpio,
                nombreLimpio,
                categoriaId,
                stockActual,
                stockMinimo,
                moneda(req.costoUnitario()),
                estadoFinal,
                usuarioId);

        if (filas == 0) {
            throw new ApiException(
                    HttpStatus.NOT_FOUND,
                    "INVENTARIO_NO_ENCONTRADO",
                    "El producto de inventario no existe");
        }

        return mapear(buscarOError(id));
    }

    @Transactional
    public InventarioResponse cambiarEstado(Long id, boolean activo, Integer usuarioId) {
        buscarOError(id);

        int filas = inventarioDao.cambiarEstado(id, activo, usuarioId);
        if (filas == 0) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "NO_SE_PUDO_ACTUALIZAR_ESTADO",
                    "No se pudo actualizar el estado del producto en inventario");
        }

        return mapear(buscarOError(id));
    }

    private InventarioRow buscarOError(Long id) {
        return inventarioDao.buscarPorId(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "INVENTARIO_NO_ENCONTRADO",
                        "El producto de inventario no existe"));
    }

    private Long validarCategoriaId(Long categoriaId) {
        if (categoriaId == null) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "CAMPO_REQUERIDO",
                    "El campo 'categoría' es obligatorio");
        }
        return categoriaId;
    }

    private String limpiarRequerido(String valor, String campo) {
        if (valor == null || valor.isBlank()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "CAMPO_REQUERIDO",
                    "El campo '" + campo + "' es obligatorio");
        }
        return valor.trim();
    }

    private BigDecimal moneda(BigDecimal valor) {
        BigDecimal seguro = valor != null ? valor : BigDecimal.ZERO;
        return seguro.setScale(2, RoundingMode.HALF_UP);
    }

    private InventarioResponse mapear(InventarioRow row) {
        boolean stockBajo = row.stockActual() <= row.stockMinimo();
        return new InventarioResponse(
                row.id(),
                row.codigo(),
                row.nombre(),
                row.categoriaId(),
                row.categoriaNombre(),
                row.stockActual(),
                row.stockMinimo(),
                moneda(row.costoUnitario()),
                stockBajo,
                row.activo(),
                row.fechaCreacion(),
                row.fechaActualizacion());
    }
}