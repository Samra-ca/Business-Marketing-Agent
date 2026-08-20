const map = {
  dashboard: 'dashboard',
  create: 'add_circle',
  social: 'share',
  email: 'mail',
  whatsapp: 'chat',
  google: 'search',
  analytics: 'bar_chart',
  history: 'history',
  settings: 'settings',
  rocket: 'rocket_launch',
  thumbsUp: 'thumb_up',
  zap: 'bolt',
  users: 'groups',
  plus: 'add',
  send: 'send',
  mail: 'mail',
  messageCircle: 'chat',
  mapPin: 'location_on',
  barChart: 'bar_chart',
  trendingUp: 'trending_up',
  trendingDown: 'trending_down',
  logout: 'logout',
  trash: 'delete',
  globe: 'public',
  instagram: 'photo_camera',
  facebook: 'qr_code_2',
  google_business: 'search',
  search: 'search',
  sparkles: 'auto_awesome',
  smartToy: 'smart_toy',
  insight: 'insight',
  download: 'download',
  preview: 'preview',
  campaign: 'campaign',
  storefront: 'storefront',
  calendar: 'calendar_month',
  image: 'image',
  tune: 'tune',
  list: 'format_list_bulleted',
  eye: 'visibility',
  shield: 'security',
  help: 'help',
  notifications: 'notifications',
  check: 'check_circle',
  info: 'info',
  'plus-circle': 'add_circle',
  'message-circle': 'chat',
  'map-pin': 'location_on',
  'bar-chart': 'bar_chart',
}

export default function Icon({ name, size = 18, filled = false, ...props }) {
  const symbol = map[name] || name || 'circle'
  return (
    <span
      className="material-symbols-outlined"
      style={{ fontSize: size, fontVariationSettings: `'FILL' ${filled ? 1 : 0}` }}
      {...props}
    >
      {symbol}
    </span>
  )
}