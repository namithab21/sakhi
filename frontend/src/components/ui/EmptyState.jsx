import { PackageOpen } from 'lucide-react'

export default function EmptyState({ icon: Icon = PackageOpen, title, description, action }) {
  return (
    <div className="empty-state">
      <div className="w-16 h-16 bg-lavender-100 rounded-2xl flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-lavender-500" />
      </div>
      <h3 className="text-base font-semibold text-gray-800 mb-1">{title}</h3>
      {description && <p className="text-sm text-gray-500 max-w-sm mb-5">{description}</p>}
      {action}
    </div>
  )
}
