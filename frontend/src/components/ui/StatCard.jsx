import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

export default function StatCard({ title, value, subtitle, icon: Icon, trend, color = 'purple', note }) {
  const colorMap = {
    purple: 'bg-lavender-100 text-lavender-600',
    green:  'bg-emerald-100 text-emerald-600',
    red:    'bg-rose-100 text-rose-600',
    orange: 'bg-amber-100 text-amber-600',
    blue:   'bg-blue-100 text-blue-600',
  }
  return (
    <div className="card">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colorMap[color] || colorMap.purple}`}>
          {Icon && <Icon className="w-5 h-5" />}
        </div>
        {trend !== undefined && (
          <span className={`flex items-center gap-1 text-xs font-medium ${trend > 0 ? 'text-emerald-600' : trend < 0 ? 'text-rose-600' : 'text-gray-400'}`}>
            {trend > 0 ? <TrendingUp className="w-3 h-3" /> : trend < 0 ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div>
        <p className="text-xs font-medium text-gray-500 mb-1">{title}</p>
        <p className="text-2xl font-bold text-gray-900 tracking-tight">{value}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
        {note && <p className="text-xs text-amber-700 bg-amber-50 p-1.5 rounded-lg mt-2 font-medium">{note}</p>}
      </div>
    </div>
  )
}
