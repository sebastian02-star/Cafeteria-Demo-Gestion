import { type FormEvent, useState } from 'react';
import { ModalDialog } from './common/ModalDialog';
import type { CategoriaCreateDTO } from '../../types/catalogo';

interface CategoriaModalProps {
  isOpen: boolean;
  submitting: boolean;
  onClose: () => void;
  onSave: (dto: CategoriaCreateDTO) => Promise<void>;
}

export function CategoriaModal({
  isOpen,
  submitting,
  onClose,
  onSave,
}: CategoriaModalProps) {
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [activo, setActivo] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!nombre.trim()) {
      setError('El nombre de la categoría es obligatorio.');
      return;
    }
    await onSave({
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
      activo,
    });
    setNombre('');
    setDescripcion('');
    setActivo(true);
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      title="Nueva categoría"
      subtitle="Agrega una familia de productos para Canela White"
      onClose={onClose}
    >
      {error && <div className="alert alert-danger py-2 small">{error}</div>}
      <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
        <div>
          <label className="form-label small fw-semibold">Nombre *</label>
          <input
            type="text"
            className="form-control cw-input"
            placeholder="Ej. Bebidas calientes"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            disabled={submitting}
            autoFocus
          />
        </div>
        <div>
          <label className="form-label small fw-semibold">Descripción</label>
          <textarea
            rows={2}
            className="form-control cw-input"
            placeholder="Detalle corto de la categoría"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            disabled={submitting}
          />
        </div>
        <div className="form-check">
          <input
            id="cw-cat-activa"
            type="checkbox"
            className="form-check-input"
            checked={activo}
            onChange={(e) => setActivo(e.target.checked)}
            disabled={submitting}
          />
          <label htmlFor="cw-cat-activa" className="form-check-label small">
            Categoría activa
          </label>
        </div>
        <div className="d-flex justify-content-end gap-2 pt-2">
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
            className="btn cw-btn-accent btn-sm px-4"
            disabled={submitting}
          >
            {submitting ? 'Guardando...' : 'Guardar categoría'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}