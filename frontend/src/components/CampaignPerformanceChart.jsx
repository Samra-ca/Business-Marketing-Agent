import { useEffect, useState } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { api } from '../api.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const options = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'top',
      labels: { usePointStyle: true, boxWidth: 8, padding: 18 },
    },
  },
  scales: {
    y: {
      beginAtZero: true,
      ticks: { stepSize: 20 },
      grid: { color: 'rgba(15, 23, 42, 0.06)' },
    },
    x: {
      grid: { display: false },
    },
  },
}

export default function CampaignPerformanceChart({ days = 7, title = 'Campaign Performance' }) {
  const [data, setData] = useState(null)

  useEffect(() => {
    api.dashboard.performanceChart(days).then(setData).catch(() => setData(null))
  }, [days])

  const chartData = data
    ? {
        labels: data.labels,
        datasets: data.datasets,
      }
    : {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [
          { label: 'Reach', data: [0, 0, 0, 0, 0, 0, 0], backgroundColor: '#5B5FFF' },
          { label: 'Engagement', data: [0, 0, 0, 0, 0, 0, 0], backgroundColor: '#FF5B6B' },
        ],
      }

  return (
    <div style={{ height: 300, position: 'relative' }}>
      <Bar data={chartData} options={options} />
    </div>
  )
}