import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

/**
 * Daily estimated CO2e usage comparison bar chart using Chart.js (Phase 7).
 * Shows replaced (baseline) mode CO2e with a green border vs chosen (alternative) mode CO2e filled green.
 */
export default function ImpactTrendChart({ trend }) {
  if (!trend || trend.length === 0) {
    return (
      <p className="text-supporting text-center py-4 mb-0">
        Log an activity above to chart how much CO2e your replaced mode would have used vs. your chosen mode.
      </p>
    );
  }

  const labels = trend.map((pt) => pt.date);
  const replacedData = trend.map((pt) =>
    pt.baseline_co2e_kg !== undefined && pt.baseline_co2e_kg !== null
      ? pt.baseline_co2e_kg
      : pt.co2e_kg ?? 0,
  );
  const chosenData = trend.map((pt) => pt.alternative_co2e_kg ?? 0);

  const data = {
    labels,
    datasets: [
      {
        label: 'Replaced mode CO2e (was using)',
        data: replacedData,
        backgroundColor: 'rgba(23, 107, 91, 0.08)',
        borderColor: '#176B5B',
        borderWidth: 2,
        borderSkipped: false,
        borderRadius: 6,
        grouped: false,
        order: 2,
        barPercentage: 0.6,
        categoryPercentage: 0.7,
        maxBarThickness: 140,
      },
      {
        label: 'Chosen mode CO2e (used)',
        data: chosenData,
        backgroundColor: '#176B5B',
        borderColor: '#176B5B',
        borderWidth: 2,
        borderSkipped: false,
        borderRadius: 6,
        grouped: false,
        order: 1,
        barPercentage: 0.6,
        categoryPercentage: 0.7,
        maxBarThickness: 140,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: true, position: 'top' },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.dataset.label}: ${Number(ctx.parsed.y || 0).toFixed(3)} kg CO2e`,
          afterBody: (items) => {
            const idx = items?.[0]?.dataIndex;
            if (idx === undefined) return '';
            const saved = trend[idx]?.co2e_kg ?? 0;
            return `Estimated CO2e avoided: ${Number(saved).toFixed(3)} kg`;
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: { display: true, text: 'kg CO2e (estimated)' },
      },
    },
  };

  return (
    <div style={{ height: '260px' }}>
      <Bar data={data} options={options} />
    </div>
  );
}
