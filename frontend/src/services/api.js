import axios from 'axios';
import { readSavedUser } from '../utils/currentUser'

export const api = axios.create({
  baseURL: '/api',
});

api.interceptors.request.use((config) => {
  const actorId = readSavedUser()
  if (actorId) config.headers.set('X-Actor-User-Id', actorId)
  return config
})
