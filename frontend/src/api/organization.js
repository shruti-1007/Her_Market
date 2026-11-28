import api from './client.js'

export const getMyOrganization = () => api.get('/api/organizations/me').then((r) => r.data)
export const updateMyOrganizationProfile = (formData) =>
  api.put('/api/organizations/me', formData).then((r) => r.data)