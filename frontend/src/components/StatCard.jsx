import Icon from './Icon.jsx'

const ICON_COLORS = {
  blue: { fill: 'var(--blue-soft)', color: 'var(--blue)' },
  pink: { fill: 'var(--pink-soft)', color: 'var(--pink)' },
  purple: { fill: 'var(--purple-soft)', color: 'var(--purple)' },
  orange: { fill: 'var(--orange-soft)', color: 'var(--orange)' },
  green: { fill: 'var(--green-soft)', color: 'var(--green)' },
}

export default function StatCard({ title, value, trend, icon, color = 'blue', suffix = '', trendDown = false }) {
  const palette = ICON_COLORS[color] || ICON_COLORS.blue
  return (
    <div className="stat-card">
      <div className="stat-top">
        <div className="stat-icon" style={palette}>
          <Icon name={icon} />
        </div>
        {trend && (
          <span className={`stat-trend ${trendDown ? 'negative' : ''}`}>
            {trendDown ? <Icon name="trendingDown" size={13} /> : <Icon name="trendingUp" size={13} />} {trend}
          </span>
        )}
      </div>
      <div>
        <div className="stat-value">
          {typeof value === 'number' ? value.toLocaleString(undefined, { maximumFractionDigits: 1 }) : value}
          {suffix}
        </div>
        <div className="stat-label">{title}</div>
      </div>
    </div>
  )
}