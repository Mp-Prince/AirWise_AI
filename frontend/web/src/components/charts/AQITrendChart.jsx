import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
);

/**
 * Historical AQI line chart using Chart.js (Phase 9).
 * Uses recorded backend readings only; never fabricates data points.
 */
export default function AQITrendChart({ readings, standard }) {
  if (!readings || readings.length === 0) {
    return (
      <p className="text-supporting text-center py-4 mb-0">
        No historical AQI readings stored for this location yet. Refresh air quality to record readings over time.
      </p>
    );
  }

  const ordered = [...readings].sort(
    (a, b) => new Date(a.measured_at).getTime() - new Date(b.measured_at).getTime(),
  );

  const labels = ordered.map((r) =>
    new Date(r.measured_at).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
  );

  const data = {
    labels,
    datasets: [
      {
        label: standard ? `AQI (${standard})` : 'AQI',
        data: ordered.map((r) => r.aqi_value),
        borderColor: '#176B5B',
        backgroundColor: 'rgba(23, 107, 91, 0.14)',
        tension: 0.25,
        fill: true,
        pointRadius: ordered.length <= 3 ? 5 : 3,
        pointHoverRadius: 6,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: true, position: 'top' },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: { display: true, text: standard || 'AQI' },
      },
    },
  };

  return (
    <div style={{ height: '240px' }}>
      <Line data={data} options={options} />
    </div>
  );
}
