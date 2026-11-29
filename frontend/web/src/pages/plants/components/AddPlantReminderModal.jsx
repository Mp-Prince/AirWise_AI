import { useEffect, useState } from 'react';
import LoadingSpinner from '../../../components/common/LoadingSpinner.jsx';

/**
 * Modal for saving a catalog or custom indoor plant & configuring reminder interval (Phase 10).
 */
export default function AddPlantReminderModal({
  show,
  initialPlant,
  editingReminder,
  onClose,
  onSave,
  saving,
}) {
  const [form, setForm] = useState({
    plant_name: '',
    room_label: 'Living Room',
    reminder_type: 'water',
    quantity: 1,
    interval_days: 7,
    preferred_time: '09:00',
    notes: '',
  });
  const [validationError, setValidationError] = useState(null);

  useEffect(() => {
    setValidationError(null);
    if (editingReminder) {
      setForm({
        plant_name: editingReminder.plant_name || '',
        room_label: editingReminder.room_label || 'Living Room',
        reminder_type: editingReminder.reminder_type || 'water',
        quantity: editingReminder.quantity || 1,
        interval_days: editingReminder.interval_days || 7,
        preferred_time: String(editingReminder.preferred_time || '09:00').slice(0, 5),
        notes: editingReminder.notes || '',
      });
    } else if (initialPlant) {
      setForm({
        plant_name: initialPlant.common_name,
        room_label: 'Living Room',
        reminder_type: 'water',
        quantity: 1,
        interval_days: initialPlant.water_interval_days || 7,
        preferred_time: '09:00',
        notes: '',
      });
    } else {
      setForm({
        plant_name: '',
        room_label: 'Bedroom',
        reminder_type: 'water',
        quantity: 1,
        interval_days: 7,
        preferred_time: '09:00',
        notes: '',
      });
    }
  }, [initialPlant, editingReminder, show]);

  if (!show) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.plant_name.trim()) {
      setValidationError('Please enter a plant name.');
      return;
    }
    const days = Number(form.interval_days);
    if (!days || days < 1 || days > 90) {
      setValidationError('Interval must be between 1 and 90 days.');
      return;
    }
    const qty = Number(form.quantity);
    if (!qty || qty < 1 || qty > 100) {
      setValidationError('Plant count must be between 1 and 100 pots.');
      return;
    }
    const payload = {
      room_label: form.room_label.trim() || 'Living Room',
      reminder_type: form.reminder_type,
      quantity: qty,
      interval_days: days,
      preferred_time: `${form.preferred_time}:00`,
      notes: form.notes.trim() || null,
    };
    if (!editingReminder) {
      payload.plant_id = initialPlant?.id || null;
      payload.plant_name = form.plant_name.trim();
    } else if (editingReminder.is_custom) {
      payload.plant_name = form.plant_name.trim();
    }
    onSave(payload);
  };

  return (
    <div
      className="modal show d-block"
      tabIndex="-1"
      role="dialog"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <form onSubmit={handleSubmit}>
            <div className="modal-header">
              <h5 className="modal-title">
                {editingReminder
                  ? 'Edit Plant Reminder'
                  : initialPlant
                  ? `Set Reminder · ${initialPlant.common_name}`
                  : 'Add Custom Plant & Reminder'}
              </h5>
              <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
            </div>

            <div className="modal-body">
              {validationError && (
                <div className="alert alert-danger py-2 small">{validationError}</div>
              )}

              <div className="mb-3">
                <label className="form-label small fw-semibold" htmlFor="plant-name-input">
                  Plant Name
                </label>
                <input
                  id="plant-name-input"
                  type="text"
                  className="form-control"
                  value={form.plant_name}
                  onChange={(e) => setForm((f) => ({ ...f, plant_name: e.target.value }))}
                  placeholder="e.g. Tulsi, Areca Palm, Peace Lily"
                  disabled={Boolean(initialPlant) || Boolean(editingReminder && !editingReminder.is_custom)}
                  required
                />
              </div>

              <div className="row g-2 mb-3">
                <div className="col-12 col-sm-6">
                  <label className="form-label small fw-semibold" htmlFor="plant-room-input">
                    Room / Location
                  </label>
                  <input
                    id="plant-room-input"
                    type="text"
                    className="form-control"
                    value={form.room_label}
                    onChange={(e) => setForm((f) => ({ ...f, room_label: e.target.value }))}
                    placeholder="Living Room, Balcony, Bedroom"
                    required
                  />
                </div>
                <div className="col-12 col-sm-6">
                  <label className="form-label small fw-semibold" htmlFor="plant-type-select">
                    Reminder Task
                  </label>
                  <select
                    id="plant-type-select"
                    className="form-select"
                    value={form.reminder_type}
                    onChange={(e) => setForm((f) => ({ ...f, reminder_type: e.target.value }))}
                  >
                    <option value="water">Water plant</option>
                    <option value="wipe_leaves">Wipe dust from leaves</option>
                    <option value="fertilize">Fertilize soil</option>
                    <option value="ventilation_check">Window / indoor air check</option>
                  </select>
                </div>
              </div>

              <div className="row g-2 mb-3">
                <div className="col-4">
                  <label className="form-label small fw-semibold" htmlFor="plant-qty-input">
                    Pots / Count
                  </label>
                  <input
                    id="plant-qty-input"
                    type="number"
                    min={1}
                    max={100}
                    className="form-control"
                    value={form.quantity}
                    onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
                    required
                  />
                </div>
                <div className="col-4">
                  <label className="form-label small fw-semibold" htmlFor="plant-interval-input">
                    Every (days)
                  </label>
                  <input
                    id="plant-interval-input"
                    type="number"
                    min={1}
                    max={90}
                    className="form-control"
                    value={form.interval_days}
                    onChange={(e) => setForm((f) => ({ ...f, interval_days: e.target.value }))}
                    required
                  />
                </div>
                <div className="col-4">
                  <label className="form-label small fw-semibold" htmlFor="plant-time-input">
                    Time
                  </label>
                  <input
                    id="plant-time-input"
                    type="time"
                    className="form-control"
                    value={form.preferred_time}
                    onChange={(e) => setForm((f) => ({ ...f, preferred_time: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="mb-0">
                <label className="form-label small fw-semibold" htmlFor="plant-notes-input">
                  Care Notes (optional)
                </label>
                <textarea
                  id="plant-notes-input"
                  rows={2}
                  className="form-control"
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Check top soil before watering..."
                />
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                {saving ? (
                  <>
                    <LoadingSpinner size="sm" className="me-1" /> Saving...
                  </>
                ) : (
                  'Save Reminder'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
