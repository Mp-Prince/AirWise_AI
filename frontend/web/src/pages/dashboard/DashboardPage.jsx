import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthProvider.jsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.js';
import PageHeader from '../../components/common/PageHeader.jsx';
import DataFreshnessLabel from '../../components/common/DataFreshnessLabel.jsx';
import ErrorAlert from '../../components/common/ErrorAlert.jsx';
import environmentalApi from '../../services/environmentalApi.js';
import routineService from '../../services/routineService.js';
import recommendationService from '../../services/recommendationService.js';
import impactService from '../../services/impactService.js';
import plantService from '../../services/plantService.js';
import { toLocalIsoDate } from '../../utils/dateUtils.js';
import AQIHero from './components/AQIHero.jsx';
import WeatherCard from './components/WeatherCard.jsx';
import LocationSelector from './components/LocationSelector.jsx';
import TodayRecommendations from './components/TodayRecommendations.jsx';
import TodayRoutinePreview from './components/TodayRoutinePreview.jsx';
import AQITrendSection from './components/AQITrendSection.jsx';
import PlantReminderPreview from './components/PlantReminderPreview.jsx';

/**
 * Dashboard (Phase 9 completed): Location switcher, AQI hero & freshness,
 * weather card, today's recommendations with actions, today's plan preview,
 * weekly impact summary, and historical AQI trend chart.
 */
export default function DashboardPage() {
  const { user } = useAuth();
  const isOnline = useOnlineStatus();

  const [locations, setLocations] = useState([]);
  const [activeLocation, setActiveLocation] = useState(null);
  const [switchingLoc, setSwitchingLoc] = useState(false);
  const [freshness, setFreshness] = useState({ fetchedAt: null, source: null });
  const [trendRefreshKey, setTrendRefreshKey] = useState(0);

  const [todayRoutines, setTodayRoutines] = useState([]);
  const [todayRecs, setTodayRecs] = useState([]);
  const [weeklyImpact, setWeeklyImpact] = useState(null);
  const [plantReminders, setPlantReminders] = useState([]);
  const [plantDueCount, setPlantDueCount] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [actionNotice, setActionNotice] = useState(null);

  const loadLocationsAndSummary = useCallback(async () => {
    if (!user) return;
    const today = toLocalIsoDate();
    const [locRes, routineRes, recRes, impactRes, plantRes] = await Promise.allSettled([
      environmentalApi.getLocations(),
      routineService.listRoutines({ date: today }),
      recommendationService.getTodayRecommendations(),
      impactService.getSummary({ period: 'week' }),
      plantService.listReminders(),
    ]);

    if (locRes.status === 'fulfilled') {
      const locs = locRes.value?.locations || [];
      setLocations(locs);
      setActiveLocation(locs.find((l) => l.is_default) || locs[0] || null);
    }
    if (routineRes.status === 'fulfilled') {
      setTodayRoutines(routineRes.value.routines || []);
    }
    if (recRes.status === 'fulfilled') {
      setTodayRecs((recRes.value.recommendations || []).slice(0, 3));
    }
    if (impactRes.status === 'fulfilled') {
      setWeeklyImpact(impactRes.value);
    }
    if (plantRes.status === 'fulfilled') {
      setPlantReminders(plantRes.value.reminders || []);
      setPlantDueCount(plantRes.value.due_count || 0);
    }
  }, [user]);

  useEffect(() => {
    loadLocationsAndSummary();
  }, [loadLocationsAndSummary]);

  const handleDataLoaded = useCallback(({ reading, synced }) => {
    if (reading) {
      setFreshness({ fetchedAt: reading.measured_at, source: reading.provider });
    }
    if (synced) {
      setTrendRefreshKey((k) => k + 1);
    }
  }, []);

  const handleSelectLocation = async (locationId) => {
    if (!locationId || !isOnline) return;
    setSwitchingLoc(true);
    setActionError(null);
    try {
      await environmentalApi.setDefaultLocation(locationId);
      setFreshness({ fetchedAt: null, source: null });
      await loadLocationsAndSummary();
      setTrendRefreshKey((k) => k + 1);
    } catch (err) {
      setActionError(err.response?.data?.detail || 'Failed to switch default location');
    } finally {
      setSwitchingLoc(false);
    }
  };

  const handleAddToPlanner = async (rec) => {
    setBusyId(rec.id);
    setActionError(null);
    try {
      const today = toLocalIsoDate();
      const routineType =
        rec.category === 'eco'
          ? 'commute'
          : rec.category === 'lifestyle'
          ? 'indoor_air'
          : 'exercise';
      await recommendationService.addToPlanner(rec.id, {
        routine_date: today,
        start_time: '08:00:00',
        end_time: '08:30:00',
        routine_type: routineType,
        reminder_minutes: 15,
      });
      setActionNotice(`Added "${rec.title}" to today's Daily Planner.`);
      await loadLocationsAndSummary();
    } catch (err) {
      setActionError(err.response?.data?.detail || 'Failed to add recommendation to planner');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkRecDone = async (rec) => {
    setBusyId(rec.id);
    setActionError(null);
    try {
      await recommendationService.acceptRecommendation(rec.id);
      setActionNotice(`Marked "${rec.title}" as done.`);
      await loadLocationsAndSummary();
    } catch (err) {
      setActionError(err.response?.data?.detail || 'Failed to update recommendation');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleRoutine = async (ev) => {
    setBusyId(ev.id);
    setActionError(null);
    try {
      const nextStatus = ev.status === 'completed' ? 'planned' : 'completed';
      await routineService.updateStatus(ev.id, nextStatus);
      await loadLocationsAndSummary();
    } catch (err) {
      setActionError(err.response?.data?.detail || 'Failed to update routine status');
    } finally {
      setBusyId(null);
    }
  };

  const handleCompletePlantReminder = async (rem) => {
    setBusyId(rem.id);
    setActionError(null);
    try {
      await plantService.completeReminder(rem.id);
      setActionNotice(`Completed plant care reminder for "${rem.plant_name}".`);
      await loadLocationsAndSummary();
    } catch (err) {
      setActionError(err.response?.data?.detail || 'Failed to complete plant reminder');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="container-fluid px-3 px-lg-4">
      <PageHeader
        title="Dashboard"
        subtitle="Air quality and health guidance for today."
        actions={
          <div className="d-flex flex-wrap align-items-center gap-2">
            <LocationSelector
              locations={locations}
              activeLocation={activeLocation}
              onSelectLocation={handleSelectLocation}
              switching={switchingLoc}
              disabled={!isOnline}
            />
            <DataFreshnessLabel fetchedAt={freshness.fetchedAt} source={freshness.source} />
          </div>
        }
      />

      {actionError && <ErrorAlert message={actionError} onDismiss={() => setActionError(null)} />}
      {actionNotice && (
        <div className="alert alert-success alert-dismissible fade show mb-3 small" role="alert">
          {actionNotice}
          <button
            type="button"
            className="btn-close"
            onClick={() => setActionNotice(null)}
            aria-label="Close"
          />
        </div>
      )}

      <div className="row g-3 g-lg-4">
        <div className="col-12 col-lg-8">
          <AQIHero activeLocation={activeLocation} onDataLoaded={handleDataLoaded} />
          <TodayRecommendations
            recommendations={todayRecs}
            busyId={busyId}
            onAddToPlanner={handleAddToPlanner}
            onMarkDone={handleMarkRecDone}
            disabled={!isOnline}
          />
        </div>
        <div className="col-12 col-lg-4">
          <WeatherCard activeLocation={activeLocation} />
          <TodayRoutinePreview
            routines={todayRoutines}
            busyId={busyId}
            onToggleComplete={handleToggleRoutine}
            disabled={!isOnline}
          />
          <div className="card shadow-sm mt-3">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h2 className="section-heading mb-0">Weekly impact</h2>
                <Link to="/impact" className="small text-decoration-none">
                  Open tracker
                </Link>
              </div>
              <div className="d-flex justify-content-between align-items-baseline">
                <div>
                  <span className="fs-4 fw-bold">
                    {weeklyImpact ? weeklyImpact.total_co2e_avoided_kg.toFixed(2) : '0.00'}
                  </span>{' '}
                  <span className="small text-muted">kg CO2e</span>
                </div>
                <span className="badge text-bg-light border">Estimated</span>
              </div>
              <div className="small text-supporting mt-1">
                {weeklyImpact
                  ? `${weeklyImpact.total_activities} logged action(s) in the last 7 days`
                  : 'Log eco actions in Impact Tracker'}
              </div>
            </div>
          </div>
          <PlantReminderPreview
            reminders={plantReminders}
            dueCount={plantDueCount}
            busyId={busyId}
            onCompleteReminder={handleCompletePlantReminder}
            disabled={!isOnline}
          />
        </div>
      </div>

      <AQITrendSection
        location={activeLocation}
        refreshKey={trendRefreshKey}
        isOffline={!isOnline}
      />
    </div>
  );
}
