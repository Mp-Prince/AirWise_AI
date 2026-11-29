import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthProvider.jsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.js';
import PageHeader from '../../components/common/PageHeader.jsx';
import ErrorAlert from '../../components/common/ErrorAlert.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import plantService from '../../services/plantService.js';
import AddPlantReminderModal from '../plants/components/AddPlantReminderModal.jsx';
import PlantCareMetricCards from './components/PlantCareMetricCards.jsx';
import PlantCareScienceCard from './components/PlantCareScienceCard.jsx';
import PlantCareInventoryList from './components/PlantCareInventoryList.jsx';

/**
 * Plant Care tracker page (Phase 10): counts houseplants, estimates trace VOC support,
 * and tracks exact last-watered timestamps with one-click Water Now actions.
 */
export default function PlantCarePage() {
  const { user } = useAuth();
  const isOnline = useOnlineStatus();

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlant, setEditingPlant] = useState(null);

  const loadCareSummary = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const res = await plantService.getCareSummary();
      setSummary(res);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load Plant Care tracker');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadCareSummary();
  }, [loadCareSummary]);

  const handleSavePlant = async (payload) => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      if (editingPlant) {
        await plantService.updateReminder(editingPlant.id, payload);
        setSuccess(`Updated "${editingPlant.plant_name}".`);
      } else {
        const created = await plantService.createReminder(payload);
        setSuccess(`Added ${created.quantity} pot(s) of "${created.plant_name}" in ${created.room_label}.`);
      }
      setModalOpen(false);
      setEditingPlant(null);
      await loadCareSummary();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save houseplant');
    } finally {
      setSaving(false);
    }
  };

  const handleAdjustQuantity = async (plant, delta) => {
    const nextQty = Math.max(1, Math.min(100, (plant.quantity || 1) + delta));
    setBusyId(plant.id);
    setError(null);
    try {
      await plantService.updateReminder(plant.id, { quantity: nextQty });
      await loadCareSummary();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update plant count');
    } finally {
      setBusyId(null);
    }
  };

  const handleWaterNow = async (plant) => {
    setBusyId(plant.id);
    setError(null);
    try {
      const updated = await plantService.completeReminder(plant.id);
      setSuccess(
        `Logged watering for "${plant.plant_name}". Next watering due ${new Date(
          updated.next_due_at,
        ).toLocaleDateString()}.`,
      );
      await loadCareSummary();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to log watering');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (plant) => {
    if (!window.confirm(`Remove "${plant.plant_name}" from your house inventory?`)) return;
    setBusyId(plant.id);
    setError(null);
    try {
      await plantService.deleteReminder(plant.id);
      await loadCareSummary();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to remove plant');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="container-fluid px-3 px-lg-4">
      <PageHeader
        title="Plant Care"
        subtitle="Count houseplants by room, view estimated VOC support, and track last-watered logs."
        actions={
          <div className="d-flex flex-wrap gap-2">
            <Link to="/plants" className="btn btn-outline-secondary btn-sm">
              <i className="bi bi-flower1 me-1" aria-hidden="true" />
              Browse Suggestions
            </Link>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={!isOnline}
              onClick={() => {
                setEditingPlant(null);
                setModalOpen(true);
              }}
            >
              <i className="bi bi-plus-circle me-1" aria-hidden="true" />
              Add House Plant
            </button>
          </div>
        }
      />

      {error && <ErrorAlert message={error} onDismiss={() => setError(null)} />}
      {success && (
        <div className="alert alert-success alert-dismissible fade show mb-3 small" role="alert">
          {success}
          <button
            type="button"
            className="btn-close"
            onClick={() => setSuccess(null)}
            aria-label="Close"
          />
        </div>
      )}

      {loading ? (
        <div className="text-center py-5">
          <LoadingSpinner size="lg" label="Loading house plant inventory..." />
        </div>
      ) : !summary || summary.total_entries === 0 ? (
        <div className="card shadow-sm">
          <div className="card-body">
            <EmptyState
              icon="bi-droplet-half"
              title="No houseplants tracked yet"
              message="Add your indoor plants here or pick safe recommendations from Plant Advisor to count total pots, estimate VOC support, and track when each plant was last watered."
              action={
                <div className="d-flex flex-wrap justify-content-center gap-2">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={!isOnline}
                    onClick={() => {
                      setEditingPlant(null);
                      setModalOpen(true);
                    }}
                  >
                    Add House Plant
                  </button>
                  <Link to="/plants" className="btn btn-outline-primary btn-sm">
                    Open Plant Advisor
                  </Link>
                </div>
              }
            />
          </div>
        </div>
      ) : (
        <>
          <PlantCareMetricCards summary={summary} />
          <PlantCareScienceCard summary={summary} />
          <PlantCareInventoryList
            plants={summary.plants}
            busyId={busyId}
            onAdjustQuantity={handleAdjustQuantity}
            onWaterNow={handleWaterNow}
            onEdit={(p) => {
              setEditingPlant(p);
              setModalOpen(true);
            }}
            onDelete={handleDelete}
            disabled={!isOnline}
          />
        </>
      )}

      <AddPlantReminderModal
        show={modalOpen}
        initialPlant={null}
        editingReminder={editingPlant}
        onClose={() => {
          setModalOpen(false);
          setEditingPlant(null);
        }}
        onSave={handleSavePlant}
        saving={saving}
      />
    </div>
  );
}
