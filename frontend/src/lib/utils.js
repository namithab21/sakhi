export function formatCurrency(amount, currency = 'INR') {
  if (amount == null || isNaN(amount)) return '₹0'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

export function transactionTypeLabel(type) {
  const labels = {
    sale: 'Sale',
    purchase: 'Purchase',
    expense: 'Expense',
    production: 'Production',
    customer_payment: 'Payment Received',
    return: 'Return',
    wastage: 'Wastage',
  }
  return labels[type] || type
}

export function transactionTypeColor(type) {
  const colors = {
    sale: 'badge-green',
    purchase: 'badge-purple',
    expense: 'badge-red',
    production: 'badge-purple',
    customer_payment: 'badge-green',
    return: 'badge-yellow',
    wastage: 'badge-red',
  }
  return colors[type] || 'badge-purple'
}
