import { useEffect, useState, type FormEvent } from 'react';
import type {
  InventarioCreateDTO,
  InventarioItem,
  InventarioUpdateDTO,
} from '../../types/inventario';

export interface CategoriaOption {
  id: number;
  nombre: string;
}

export interface InventarioModalProps {
  isOpen: boolean;
  submitting?: boolean;
  item?: InventarioItem | null;
  categorias?: CategoriaOption[];
  onClose: () => void;
  onSave: (
    payload: InventarioCreateDTO | InventarioUpdateDTO,
    id?: number | string
  ) => Promise<void> | void;
}

function toTitleCase(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/(^|\s)\S/g, (char) => char.toUpperCase());
}

function getInitialCategoriaId(
  item: InventarioItem | null | undefined,
  categorias: CategoriaOption[]
): string {
  if (item) {
    const anyItem = item as InventarioItem & { categoriaId?: number };
    if (anyItem.categoriaId !== undefined && anyItem.categoriaId !== null) {
      return String(anyItem.categoriaId);
    }
    const matchedByName = categorias.find(
      (c) => c.nombre.toLowerCase() === String(item.categoria ?? '').toLowerCase()
    );
    if (matchedByName) return String(matchedByName.id);
  }
  return categorias[0] ? String(categorias[0].id) : '';
}

export function InventarioModal({
  isOpen,
  submitting = false,
  item = null,
  categorias = [],
  onClose,
  onSave,
}: InventarioModalProps) {
  const isEditing = Boolean(item);

  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [stockActual, setStockActual] = useState<string>('0');
  const [stockMinimo, setStockMinimo] = useState<string>('0');
  const [costoUnitario, setCostoUnitario] = useState<string>('0.00');
  const [activo, setActivo] = useState<boolean>(true);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    const nextCatId = getInitialCategoriaId(item, categorias);

    Promise.resolve().then(() => {
      if (cancelled) return;
      setFormError(null);

      if (item) {
        setCodigo(item.codigo);
        setNombre(toTitleCase(item.nombre));
        setCategoriaId(nextCatId);
        setStockActual(String(item.stockActual));
        setStockMinimo(String(item.stockMinimo));
        setCostoUnitario(Number(item.costoUnitario ?? 0).toFixed(2));
        setActivo(Boolean(item.activo));
      } else {
        setCodigo('');
        setNombre('');
        setCategoriaId(nextCatId);
        setStockActual('0');
        setStockMinimo('0');
        setCostoUnitario('0.00');
        setActivo(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isOpen, item, categorias]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const codigoLimpio = codigo.trim().toUpperCase();
    const nombreFormateado = toTitleCase(nombre);
    const parsedCategoriaId = Number(categoriaId);

    const parsedActual = Number(stockActual);
    const parsedMinimo = Number(stockMinimo);
    const parsedCosto = Number(costoUnitario);

    if (!codigoLimpio) {
      setFormError('Ingresa un código para el ítem.');
      return;
    }
    if (!nombreFormateado) {
      setFormError('Ingresa el nombre del ítem.');
      return;
    }
    if (!Number.isInteger(parsedCategoriaId) || parsedCategoriaId <= 0) {
      setFormError('Selecciona una categoría válida para el ítem.');
      return;
    }
    if (!Number.isInteger(parsedActual) || parsedActual < 0) {
      setFormError('El stock actual debe ser un número entero mayor o igual a 0.');
      return;
    }
    if (!Number.isInteger(parsedMinimo) || parsedMinimo < 0) {
      setFormError('El stock mínimo debe ser un número entero mayor o igual a 0.');
      return;
    }
    if (Number.isNaN(parsedCosto) || parsedCosto < 0) {
      setFormError('El costo unitario debe ser mayor o igual a 0.00.');
      return;
    }

    const categoriaSeleccionada = categorias.find((c) => c.id === parsedCategoriaId);

    const basePayload = {
      codigo: codigoLimpio,
      nombre: nombreFormateado,
      categoriaId: parsedCategoriaId,
      categoria: categoriaSeleccionada?.nombre ?? '',
      stockActual: parsedActual,
      stockMinimo: parsedMinimo,
      costoUnitario: Number(parsedCosto.toFixed(2)),
    } as unknown as InventarioCreateDTO;

    if (isEditing && item) {
      const updatePayload = {
        ...basePayload,
        activo,
      } as unknown as InventarioUpdateDTO;
      await onSave(updatePayload, item.id);
    } else {
      await onSave(basePayload);
    }
  };

  return (
    <div
      className="cw-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inventarioModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="cw-modal-panel">
        <div className="cw-modal-header">
          <div>
            <h2 id="inventarioModalTitle" className="h6 fw-bold cw-text-espresso mb-1">
              {isEditing ? `Editar ítem #${item?.id}` : 'Nuevo ítem de inventario'}
            </h2>
            <p className="small cw-text-muted mb-0">
              Registra cantidades enteras por unidad (sin decimales de medida).
            </p>
          </div>
          <button
            type="button"
            className="btn-close"
            aria-label="Cerrar"
            disabled={submitting}
            onClick={onClose}
          />
        </div>

        <form onSubmit={handleSubmit} className="cw-modal-body">
          {formError && (
            <div className="alert alert-danger py-2 small mb-3">{formError}</div>
          )}

          <div className="row g-3">
            <div className="col-12 col-sm-5">
              <label htmlFor="invCodigo" className="form-label small fw-semibold cw-text-espresso">
                Código *
              </label>
              <input
                id="invCodigo"
                type="text"
                className="form-control form-control-sm cw-input text-uppercase"
                maxLength={30}
                placeholder="Ej. JAR-GOMA-01"
                value={codigo}
                disabled={submitting}
                onChange={(e) => setCodigo(e.target.value)}
              />
            </div>

            <div className="col-12 col-sm-7">
              <label htmlFor="invCategoria" className="form-label small fw-semibold cw-text-espresso">
                Categoría *
              </label>
              <select
                id="invCategoria"
                className="form-select form-select-sm cw-input"
                value={categoriaId}
                disabled={submitting || categorias.length === 0}
                onChange={(e) => setCategoriaId(e.target.value)}
              >
                {categorias.length === 0 ? (
                  <option value="">Crea una categoría primero</option>
                ) : (
                  categorias.map((cat) => (
                    <option key={cat.id} value={String(cat.id)}>
                      {cat.nombre}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="col-12">
              <label htmlFor="invNombre" className="form-label small fw-semibold cw-text-espresso">
                Nombre del producto / insumo *
              </label>
              <input
                id="invNombre"
                type="text"
                className="form-control form-control-sm cw-input"
                maxLength={120}
                placeholder="Ej. Jarabe de goma"
                value={nombre}
                disabled={submitting}
                onChange={(e) => setNombre(e.target.value)}
                onBlur={(e) => setNombre(toTitleCase(e.target.value))}
              />
            </div>

            <div className="col-12 col-sm-4">
              <label htmlFor="invStockActual" className="form-label small fw-semibold cw-text-espresso">
                Stock actual (und.) *
              </label>
              <input
                id="invStockActual"
                type="number"
                step={1}
                min={0}
                className="form-control form-control-sm cw-input"
                value={stockActual}
                disabled={submitting}
                onChange={(e) => setStockActual(e.target.value)}
              />
            </div>

            <div className="col-12 col-sm-4">
              <label htmlFor="invStockMinimo" className="form-label small fw-semibold cw-text-espresso">
                Stock mínimo (und.) *
              </label>
              <input
                id="invStockMinimo"
                type="number"
                step={1}
                min={0}
                className="form-control form-control-sm cw-input"
                value={stockMinimo}
                disabled={submitting}
                onChange={(e) => setStockMinimo(e.target.value)}
              />
            </div>

            <div className="col-12 col-sm-4">
              <label htmlFor="invCostoUnitario" className="form-label small fw-semibold cw-text-espresso">
                Costo unitario (S/) *
              </label>
              <input
                id="invCostoUnitario"
                type="number"
                step="0.01"
                min={0}
                className="form-control form-control-sm cw-input"
                value={costoUnitario}
                disabled={submitting}
                onChange={(e) => setCostoUnitario(e.target.value)}
              />
            </div>

            {isEditing && (
              <div className="col-12">
                <div className="form-check">
                  <input
                    id="invActivo"
                    type="checkbox"
                    className="form-check-input"
                    checked={activo}
                    disabled={submitting}
                    onChange={(e) => setActivo(e.target.checked)}
                  />
                  <label htmlFor="invActivo" className="form-check-label small cw-text-espresso">
                    Ítem activo en inventario
                  </label>
                </div>
              </div>
            )}
          </div>

          <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
            <button
              type="button"
              className="btn cw-btn-soft btn-sm px-3"
              disabled={submitting}
              onClick={onClose}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn cw-btn-primary btn-sm px-3"
              disabled={submitting || categorias.length === 0}
            >
              {submitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-1" aria-hidden="true" />
                  Guardando...
                </>
              ) : isEditing ? (
                'Guardar cambios'
              ) : (
                'Registrar ítem'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}