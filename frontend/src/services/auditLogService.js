import { api } from './api'

export const auditLogService = {
  list: () => api.get('/audit-logs').then((res) => res.data),
}
