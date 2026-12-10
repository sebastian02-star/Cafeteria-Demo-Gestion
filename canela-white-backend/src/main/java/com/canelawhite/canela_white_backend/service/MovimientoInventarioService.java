package com.canelawhite.canela_white_backend.service;

import com.canelawhite.canela_white_backend.dao.InventarioDao;
import com.canelawhite.canela_white_backend.dao.InventarioDao.InventarioRow;
import com.canelawhite.canela_white_backend.dao.MovimientoInventarioDao;
import com.canelawhite.canela_white_backend.dao.MovimientoInventarioDao.MovimientoInventarioRow;
import com.canelawhite.canela_white_backend.dto.MovimientoInventarioEgresoRequest;
import com.canelawhite.canela_white_backend.dto.MovimientoInventarioIngresoRequest;
import com.canelawhite.canela_white_backend.dto.MovimientoInventarioResponse;
import com.canelawhite.canela_white_backend.exception.ApiException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MovimientoInventarioService {

    private final InventarioDao inventarioDao;
    private final MovimientoInventarioDao movimientoInventarioDao;

    public MovimientoInventarioService(
            InventarioDao inventarioDao,
            MovimientoInventarioDao movimientoInventarioDao
    ) {
        this.inventarioDao = inventarioDao;
        this.movimientoInventarioDao = movimientoInventarioDao;
    }

    @Transactional
    public MovimientoInventarioResponse registrarIngreso(
            MovimientoInventarioIngresoRequest req,
            Integer usuarioId
    ) {
        InventarioRow actual = buscarItemActivoOError(req.inventarioId());
        int cantidad = validarCantidadPositiva(req.cantidad());
        BigDecimal costoCompra = moneda(req.costoUnitario());

        int stockAnterior = actual.stockActual();
        int stockResultante = stockAnterior + cantidad;
        String motivoFinal = limpiarMotivo(req.motivo(), "Compra / Ingreso de stock");

        int filas = inventarioDao.actualizar(
                actual.id(),
                actual.codigo(),
                actual.nombre(),
                actual.categoriaId(),
                stockResultante,
                actual.stockMinimo(),
                costoCompra,
                actual.activo(),
                usuarioId);

        if (filas == 0) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "NO_SE_PUDO_ACTUALIZAR_STOCK",
                    "No se pudo actualizar el stock del producto en inventario");
        }

        MovimientoInventarioRow guardado = movimientoInventarioDao.insertar(
                actual.id(),
                "INGRESO",
                cantidad,
                costoCompra,
                stockAnterior,
                stockResultante,
                motivoFinal,
                usuarioId);

        return mapear(guardado);
    }

    @Transactional
    public MovimientoInventarioResponse registrarEgreso(
            MovimientoInventarioEgresoRequest req,
            Integer usuarioId
    ) {
        InventarioRow actual = buscarItemActivoOError(req.inventarioId());
        int cantidad = validarCantidadPositiva(req.cantidad());

        int stockAnterior = actual.stockActual();
        if (cantidad > stockAnterior) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "STOCK_INSUFICIENTE",
                    "Stock insuficiente para '" + actual.nombre() + "'. Disponible: " + stockAnterior + " und.");
        }

        int stockResultante = stockAnterior - cantidad;
        String motivoFinal = limpiarMotivo(req.motivo(), "Salida / Egreso de stock");

        int filas = inventarioDao.actualizar(
                actual.id(),
                actual.codigo(),
                actual.nombre(),
                actual.categoriaId(),
                stockResultante,
                actual.stockMinimo(),
                actual.costoUnitario(),
                actual.activo(),
                usuarioId);

        if (filas == 0) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "NO_SE_PUDO_ACTUALIZAR_STOCK",
                    "No se pudo actualizar el stock del producto en inventario");
        }

        MovimientoInventarioRow guardado = movimientoInventarioDao.insertar(
                actual.id(),
                "EGRESO",
                cantidad,
                null,
                stockAnterior,
                stockResultante,
                motivoFinal,
                usuarioId);

        return mapear(guardado);
    }

    public List<MovimientoInventarioResponse> listarMovimientos(String tipo) {
        return movimientoInventarioDao.listar(tipo).stream()
                .map(this::mapear)
                .toList();
    }

    private InventarioRow buscarItemActivoOError(Long inventarioId) {
        if (inventarioId == null) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "CAMPO_REQUERIDO",
                    "El campo 'inventarioId' es obligatorio");
        }
        InventarioRow item = inventarioDao.buscarPorId(inventarioId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "INVENTARIO_NO_ENCONTRADO",
                        "El producto de inventario no existe"));

        if (!item.activo()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "INVENTARIO_INACTIVO",
                    "El producto de inventario está inactivo");
        }
        return item;
    }

    private int validarCantidadPositiva(Integer cantidad) {
        if (cantidad == null || cantidad <= 0) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "CANTIDAD_INVALIDA",
                    "La cantidad debe ser un entero mayor a cero");
        }
        return cantidad;
    }

    private String limpiarMotivo(String motivo, String defecto) {
        if (motivo == null || motivo.isBlank()) {
            return defecto;
        }
        return motivo.trim();
    }

    private BigDecimal moneda(BigDecimal valor) {
        if (valor == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        if (valor.compareTo(BigDecimal.ZERO) < 0) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "COSTO_INVALIDO",
                    "El costo unitario no puede ser negativo");
        }
        return valor.setScale(2, RoundingMode.HALF_UP);
    }

    private MovimientoInventarioResponse mapear(MovimientoInventarioRow row) {
        BigDecimal costoFormateado = row.costoUnitario() != null
                ? row.costoUnitario().setScale(2, RoundingMode.HALF_UP)
                : null;

        return new MovimientoInventarioResponse(
                row.id(),
                row.inventarioId(),
                row.codigoItem(),
                row.nombreItem(),
                row.categoriaId(),
                row.categoriaNombre(),
                row.tipo(),
                row.cantidad(),
                costoFormateado,
                row.stockAnterior(),
                row.stockResultante(),
                row.motivo(),
                row.usuarioId(),
                row.fechaCreacion());
    }
}