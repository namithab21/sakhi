import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { useAuthStore } from '../store/authStore'
import toast from 'react-hot-toast'

export function useBusinessId() {
  return useAuthStore((s) => s.business?.id)
}

export function useDashboard() {
  const businessId = useBusinessId()
  return useQuery({
    queryKey: ['dashboard', businessId],
    queryFn: () => api.get(`/businesses/${businessId}/analytics/dashboard`).then((r) => r.data),
    enabled: !!businessId,
    staleTime: 15_000,
  })
}

export function useTransactions(filters = {}) {
  const businessId = useBusinessId()
  return useQuery({
    queryKey: ['transactions', businessId, filters],
    queryFn: () => api.get(`/businesses/${businessId}/transactions/`, { params: filters }).then((r) => r.data),
    enabled: !!businessId,
  })
}

export function useCreateTransaction() {
  const businessId = useBusinessId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => api.post(`/businesses/${businessId}/transactions/`, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions', businessId] })
      qc.invalidateQueries({ queryKey: ['dashboard', businessId] })
      qc.invalidateQueries({ queryKey: ['products', businessId] })
      qc.invalidateQueries({ queryKey: ['raw-materials', businessId] })
      qc.invalidateQueries({ queryKey: ['customers', businessId] })
      toast.success('Transaction saved successfully!')
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to save transaction')
    },
  })
}

export function useDeleteTransaction() {
  const businessId = useBusinessId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (txId) => api.delete(`/businesses/${businessId}/transactions/${txId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions', businessId] })
      qc.invalidateQueries({ queryKey: ['dashboard', businessId] })
      toast.success('Transaction removed')
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to delete transaction')
    },
  })
}

export function useProducts() {
  const businessId = useBusinessId()
  return useQuery({
    queryKey: ['products', businessId],
    queryFn: () => api.get(`/businesses/${businessId}/products/`).then((r) => r.data),
    enabled: !!businessId,
  })
}

export function useCreateProduct() {
  const businessId = useBusinessId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => api.post(`/businesses/${businessId}/products/`, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products', businessId] })
      qc.invalidateQueries({ queryKey: ['dashboard', businessId] })
      toast.success('Product created!')
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to create product'),
  })
}

export function useRawMaterials() {
  const businessId = useBusinessId()
  return useQuery({
    queryKey: ['raw-materials', businessId],
    queryFn: () => api.get(`/businesses/${businessId}/products/raw-materials/`).then((r) => r.data),
    enabled: !!businessId,
  })
}

export function useCreateRawMaterial() {
  const businessId = useBusinessId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => api.post(`/businesses/${businessId}/products/raw-materials/`, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['raw-materials', businessId] })
      qc.invalidateQueries({ queryKey: ['dashboard', businessId] })
      toast.success('Raw material added!')
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to add raw material'),
  })
}

export function useProductionBatches() {
  const businessId = useBusinessId()
  return useQuery({
    queryKey: ['production-batches', businessId],
    queryFn: () => api.get(`/businesses/${businessId}/production/batches/`).then((r) => r.data),
    enabled: !!businessId,
  })
}

export function useCreateProductionBatch() {
  const businessId = useBusinessId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => api.post(`/businesses/${businessId}/production/batches/`, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['production-batches', businessId] })
      qc.invalidateQueries({ queryKey: ['products', businessId] })
      qc.invalidateQueries({ queryKey: ['raw-materials', businessId] })
      qc.invalidateQueries({ queryKey: ['dashboard', businessId] })
      toast.success('Production batch saved and inventory updated!')
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to create production batch'),
  })
}

export function useCustomers() {
  const businessId = useBusinessId()
  return useQuery({
    queryKey: ['customers', businessId],
    queryFn: () => api.get(`/businesses/${businessId}/customers/`).then((r) => r.data),
    enabled: !!businessId,
  })
}

export function useCreateCustomer() {
  const businessId = useBusinessId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => api.post(`/businesses/${businessId}/customers/`, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customers', businessId] })
      toast.success('Customer added!')
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to add customer'),
  })
}

export function useRecordPayment() {
  const businessId = useBusinessId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ customerId, data }) => api.post(`/businesses/${businessId}/customers/${customerId}/payments`, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customers', businessId] })
      qc.invalidateQueries({ queryKey: ['dashboard', businessId] })
      toast.success('Payment recorded and customer balance updated!')
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to record payment'),
  })
}

export function useRevenueTrend(months = 6) {
  const businessId = useBusinessId()
  return useQuery({
    queryKey: ['revenue-trend', businessId, months],
    queryFn: () => api.get(`/businesses/${businessId}/analytics/revenue-trend`, { params: { months } }).then((r) => r.data),
    enabled: !!businessId,
  })
}

export function useVoiceStatus() {
  const businessId = useBusinessId()
  return useQuery({
    queryKey: ['voice-status', businessId],
    queryFn: () => api.get(`/businesses/${businessId}/voice/status`).then((r) => r.data),
    enabled: !!businessId,
  })
}
