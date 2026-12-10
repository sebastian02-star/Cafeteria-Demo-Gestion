import { type FormEvent, useEffect, useState } from 'react';
import { ModalDialog } from './common/ModalDialog';
import type { Categoria, Producto, ProductoCreateDTO } from '../../types/catalogo';

interface ProductoModalProps {
  isOpen: boolean;
  submitting: boolean;
  categorias: Categoria[];
  producto?: Producto | null;
  onClose: () => void;
  onSave: (dto: ProductoCreateDTO, id?: number | string) => Promise<void>;
}

export function ProductoModal({
  isOpen,
  submitting,
  categorias,
  producto,
  onClose,
  onSave,
}: ProductoModalProps) {
  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [activo, setActivo] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setError(null);
    if (producto) {
      setNombre(producto.nombre);
      setPrecio(String(producto.precio));
      setCategoriaId(producto.categoriaId ? String(producto.categoriaId) : '');
      setDescripcion(producto.descripcion ?? '');
      setActivo(producto.activo !== false);
    } else {
      setNombre('');
      setPrecio('');
      setCategoriaId(categorias[0] ? String(categorias[0].id) : '');
      setDescripcion('');
      setActivo(true);
    }
  }, [producto, categorias, isOpen]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const precioNum = Number(precio.replace(',', '.'));
    if (!nombre.trim()) {
      setError('El nombre del producto es obligatorio.');
      return;
    }
    if (Number.isNaN(precioNum) || precioNum <= 0) {
      setError('Ingresa un precio válido mayor a 0.');
      return;
    }

    const catParsed =
      categoriaId === ''
        ? undefined
        : Number.isNaN(Number(categoriaId))
          ? categoriaId
          : Number(categoriaId);

    await onSave(
      {
        nombre: nombre.trim(),
        precio: precioNum,
        categoriaId: catParsed,
        descripcion: descripcion.trim(),
        activo,
      },
      producto?.id
    );
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      title={producto ? 'Editar producto' : 'Nuevo producto'}
      subtitle={
        producto
          ? 'Modifica precio, categoría o disponibilidad'
          : 'Registra un ítem en la carta del café'
      }
      onClose={onClose}
    >
      {error && <div className="alert alert-danger py-2 small">{error}</div>}
      <form onSubmit={handleSubmit} className="row g-3">
        <div className="col-12 col-sm-8">
          <label className="form-label small fw-semibold">Nombre *</label>
          <input
            type="text"
            className="form-control cw-input"
            placeholder="Ej. Capuccino Canela"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            disabled={submitting}
            autoFocus
          />
        </div>
        <div className="col-12 col-sm-4">
          <label className="form-label small fw-semibold">Precio (S/) *</label>
          <input
            type="number"
            step="0.10"
            min="0.10"
            className="form-control cw-input"
            placeholder="11.00"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            disabled={submitting}
          />
        </div>
        <div className="col-12">
          <label className="form-label small fw-semibold">Categoría</label>
          <select
            className="form-select cw-input"
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
            disabled={submitting}
          >
            <option value="">Sin categoría</option>
            {categorias.map((c) => (
              <option key={String(c.id)} value={String(c.id)}>
                {c.nombre}
              </option>
            ))}
          </select>
        </div>
        <div className="col-12">
          <label className="form-label small fw-semibold">Descripción</label>
          <input
            type="text"
            className="form-control cw-input"
            placeholder="Notas, presentación o ingredientes"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            disabled={submitting}
          />
        </div>
        <div className="col-12">
          <div className="form-check">
            <input
              id="cw-prod-activo"
              type="checkbox"
              className="form-check-input"
              checked={activo}
              onChange={(e) => setActivo(e.target.checked)}
              disabled={submitting}
            />
            <label htmlFor="cw-prod-activo" className="form-check-label small">
              Disponible para venta
            </label>
          </div>
        </div>
        <div className="col-12 d-flex justify-content-end gap-2 pt-2">
          <button
            type="button"
            className="btn cw-btn-soft btn-sm px-3"
            onClick={onClose}
            disabled={submitting}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="btn cw-btn-primary btn-sm px-4"
            disabled={submitting}
          >
            {submitting ? 'Guardando...' : producto ? 'Guardar cambios' : 'Crear producto'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}