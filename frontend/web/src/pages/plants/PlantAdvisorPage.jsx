import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthProvider.jsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.js';
import PageHeader from '../../components/common/PageHeader.jsx';
import ErrorAlert from '../../components/common/ErrorAlert.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import plantService from '../../services/plantService.js';
import { toLocalIsoDate } from '../../utils/dateUtils.js';
import PlantSafetyNote from './components/PlantSafetyNote.jsx';
import PlantFilters from './components/PlantFilters.jsx';
import PlantSuggestionCard from './components/PlantSuggestionCard.jsx';
import MyPlantReminders from './components/MyPlantReminders.jsx';
import AddPlantReminderModal from './components/AddPlantReminderModal.jsx';

/**
 * Indoor Plant Advisor & Care Reminders page (Phase 10).
 */
export default function PlantAdvisorPage() {
  const { user } = useAuth();
  const isOnline = useOnlineStatus();
  const navigate = useNavigate();

  const [lightLevel, setLightLevel] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [petSafeOnly, setPetSafeOnly] = useState(null);

  const [suggestionData, setSuggestionData] = useState(null);
  const [remindersData, setRemindersData] = useState({ reminders: [], due_count: 0, overdue_count: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCatalogPlant, setSelectedCatalogPlant] = useState(null);
  const [editingReminder, setEditingReminder] = useState(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (lightLevel) params.light_level = lightLevel;
      if (difficulty) params.difficulty = difficulty;
      if (petSafeOnly !== null) params.pet_safe_only = petSafeOnly;

      const [sugRes, remRes] = await Promise.all([
        plantService.getSuggestions(params),
        plantService.listReminders(),
      ]);
      setSuggestionData(sugRes);
      if (petSafeOnly === null) {
        setPetSafeOnly(Boolean(sugRes.safety_auto_filtered));
      }
      setRemindersData(remRes);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load indoor plant advisor');
    } finally {
      setLoading(false);
    }
  }, [user, lightLevel, difficulty, petSafeOnly]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveReminder = async (payload) => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      if (editingReminder) {
        await plantService.updateReminder(editingReminder.id, payload);
        setSuccess(`Updated reminder for "${editingReminder.plant_name}".`);
      } else {
        const created = await plantService.createReminder(payload);
        setSuccess(`Saved "${created.plant_name}" reminder in ${created.room_label}.`);
      }
      setModalOpen(false);
      setSelectedCatalogPlant(null);
      setEditingReminder(null);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save plant reminder');
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async (rem) => {
    setBusyId(rem.id);
    setError(null);
    try {
      const updated = await plantService.completeReminder(rem.id);
      setSuccess(
        `Completed "${rem.plant_name}". Next reminder scheduled for ${new Date(
          updated.next_due_at,
        ).toLocaleDateString()}.`,
      );
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to complete plant reminder');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddToPlanner = async (rem) => {
    setBusyId(rem.id);
    setError(null);
    try {
      await plantService.addToPlanner(rem.id, {
        routine_date: toLocalIsoDate(),
        start_time: rem.preferred_time,
        duration_minutes: 15,
      });
      setSuccess(`Added "${rem.plant_name}" care to today's Daily Planner.`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to add reminder to planner');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (rem) => {
    if (!window.confirm(`Remove reminder for "${rem.plant_name}"?`)) return;
    setBusyId(rem.id);
    setError(null);
    try {
      await plantService.deleteReminder(rem.id);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to delete plant reminder');
    } finally {
      setBusyId(null);
    }
  };

  const plants = suggestionData?.plants || [];

  return (
    <div className="container-fluid px-3 px-lg-4">
      <PageHeader
        title="Plant Advisor"
        subtitle="Pet- and child-aware indoor plant suggestions paired with recurring care reminders."
        actions={
          <div className="d-flex flex-wrap gap-2">
            {remindersData.due_count > 0 && (
              <span className="badge text-bg-warning">
                <i className="bi bi-bell me-1" aria-hidden="true" />
                {remindersData.due_count} due today
              </span>
            )}
            {suggestionData?.location_name && (
              <span className="badge text-bg-light border">
                {suggestionData.location_name}
                {suggestionData.aqi_value !== null && suggestionData.aqi_value !== undefined
                  ? ` · AQI ${suggestionData.aqi_value}`
                  : ''}
              </span>
            )}
          </div>
        }
      />

      {error && <ErrorAlert message={error} onDismiss={() => setError(null)} />}
      {success && (
        <div className="alert alert-success alert-dismissible fade show mb-3 small" role="alert">
          {success}{' '}
          <button
            type="button"
            className="btn btn-link btn-sm p-0 ms-2"
            onClick={() => navigate('/planner')}
          >
            Open Planner
          </button>
          <button
            type="button"
            className="btn-close"
            onClick={() => setSuccess(null)}
            aria-label="Close"
          />
        </div>
      )}

      {suggestionData && (
        <PlantSafetyNote
          contextAdvisory={suggestionData.context_advisory}
          scienceDisclaimer={suggestionData.science_disclaimer}
          hasChildDependent={suggestionData.has_child_dependent}
        />
      )}

      {loading ? (
        <div className="text-center py-5">
          <LoadingSpinner size="lg" label="Loading plant suggestions & reminders..." />
        </div>
      ) : (
        <>
          <MyPlantReminders
            reminders={remindersData.reminders}
            busyId={busyId}
            onComplete={handleComplete}
            onAddToPlanner={handleAddToPlanner}
            onEdit={(rem) => {
              setSelectedCatalogPlant(null);
              setEditingReminder(rem);
              setModalOpen(true);
            }}
            onDelete={handleDelete}
            disabled={!isOnline}
          />

          <h2 className="section-heading mb-2">Recommended Houseplants</h2>
          <PlantFilters
            lightLevel={lightLevel}
            difficulty={difficulty}
            petSafeOnly={Boolean(petSafeOnly)}
            onLightChange={setLightLevel}
            onDifficultyChange={setDifficulty}
            onPetSafeChange={(val) => setPetSafeOnly(val)}
            onAddCustomPlant={() => {
              setSelectedCatalogPlant(null);
              setEditingReminder(null);
              setModalOpen(true);
            }}
            disabled={!isOnline}
          />

          {plants.length === 0 ? (
            <div className="card shadow-sm">
              <div className="card-body">
                <EmptyState
                  icon="bi-flower1"
                  title="No matching houseplants"
                  message="Try loosening your sunlight or safety filter, or add your own custom plant reminder."
                  action={
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      onClick={() => {
                        setLightLevel('');
                        setDifficulty('');
                      }}
                    >
                      Reset Filters
                    </button>
                  }
                />
              </div>
            </div>
          ) : (
            <div className="row g-3">
              {plants.map((plant) => (
                <div className="col-12 col-md-6 col-xl-4" key={plant.id}>
                  <PlantSuggestionCard
                    plant={plant}
                    disabled={!isOnline}
                    onSavePlant={(p) => {
                      setEditingReminder(null);
                      setSelectedCatalogPlant(p);
                      setModalOpen(true);
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <AddPlantReminderModal
        show={modalOpen}
        initialPlant={selectedCatalogPlant}
        editingReminder={editingReminder}
        onClose={() => {
          setModalOpen(false);
          setSelectedCatalogPlant(null);
          setEditingReminder(null);
        }}
        onSave={handleSaveReminder}
        saving={saving}
      />
    </div>
  );
}
