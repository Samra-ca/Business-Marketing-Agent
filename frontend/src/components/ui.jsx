import Icon from './Icon.jsx'

export function PageHeader({ title, sub, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1 className="page-title">{title}</h1>
        {sub && <div className="page-sub">{sub}</div>}
      </div>
      {actions && <div className="row">{actions}</div>}
    </div>
  )
}

export function StatusBadge({ status }) {
  return <span className={`badge ${status || 'draft'}`}>{status || 'draft'}</span>
}

export function PlatformChip({ name, icon }) {
  return (
    <span className="platform-chip">
      <Icon name={icon} size={15} /> {name}
    </span>
  )
}

export function EmptyState({ message }) {
  return <div className="empty">{message || 'No data yet'}</div>
}

export function Spinner() {
  return <div className="spinner" />
}

export function PageActionsBar({ actions }) {
  return <div className="card mt-3">{actions}</div>
}

export default function QuickActionsNav({ actions = [] }) {
  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Quick Actions</span>
      </div>
      <div className="grid grid-2" style={{ gap: '10px' }}>
        {actions.map((a) => (
          <a key={a.id} href={a.route} className="btn" style={{ justifyContent: 'flex-start' }}>
            <Icon name={a.icon} size={16} /> {a.label}
          </a>
        ))}
      </div>
    </div>
  )
}

export { QuickActionsNav }