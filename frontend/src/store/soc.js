import { create } from 'zustand'
import axios from 'axios'

const API = import.meta.env.VITE_API_URL || ''
const WS_URL = import.meta.env.VITE_WS_URL || ''

export const api = axios.create({ baseURL: `${API}/api` })

export const useSOCStore = create((set, get) => ({
  alerts: [],
  stats: null,
  incidents: [],
  liveFeed: [],
  wsConnected: false,
  ws: null,

  fetchAlerts: async (severity = null) => {
    const params = severity ? `?severity=${severity}` : ''
    const { data } = await api.get(`/alerts${params}`)
    set({ alerts: data.alerts })
  },

  fetchStats: async () => {
    const { data } = await api.get('/alerts/stats')
    set({ stats: data })
  },

  fetchIncidents: async () => {
    const { data } = await api.get('/incidents')
    set({ incidents: data.incidents })
  },

  createIncident: async (payload) => {
    const { data } = await api.post('/incidents', payload)
    set((s) => ({ incidents: [data.incident, ...s.incidents] }))
    return data.incident
  },

  updateIncident: async (id, payload) => {
    const { data } = await api.patch(`/incidents/${id}`, payload)
    set((s) => ({
      incidents: s.incidents.map((i) => (i.id === id ? data.incident : i)),
    }))
  },

  deleteIncident: async (id) => {
    await api.delete(`/incidents/${id}`)
    set((s) => ({ incidents: s.incidents.filter((i) => i.id !== id) }))
  },

  runSampleAnalysis: async () => {
    await api.post('/ingest/sample')
    await get().fetchStats()
    await get().fetchAlerts()
  },

  startStream: async () => {
    await api.post('/stream/start')
  },

  clearData: async () => {
    await api.delete('/alerts')
    set({ alerts: [], stats: null, liveFeed: [] })
    await get().fetchStats()
  },

  connectWS: () => {
    const { ws } = get()
    if (ws) return

    const wsBase = import.meta.env.VITE_WS_URL || 'ws://localhost:8000'
    const socket = new WebSocket(`${wsBase}/api/ws`)

    socket.onopen = () => set({ wsConnected: true })
    socket.onclose = () => set({ wsConnected: false, ws: null })

    socket.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data)

        if (msg.type === 'alert') {
          set((s) => ({
            alerts: [msg.data, ...s.alerts].slice(0, 500),
            liveFeed: [{ ...msg.data, _type: 'alert' }, ...s.liveFeed].slice(
              0,
              200
            ),
          }))
          get().fetchStats()
        } else if (msg.type === 'event') {
          set((s) => ({
            liveFeed: [{ ...msg.data, _type: 'event' }, ...s.liveFeed].slice(
              0,
              200
            ),
          }))
        } else if (msg.type === 'classification') {
          console.log('CLASSIFICATION RECEIVED:', msg.data)
          // Update the alert in-place and add feed entry
          set((s) => ({
            alerts: s.alerts.map((a) =>
              a.id === msg.data.alert_id
                ? { ...a, classification: msg.data.classification }
                : a
            ),
            liveFeed: [
              { ...msg.data, _type: 'classification' },
              ...s.liveFeed,
            ].slice(0, 200),
          }))
          get().fetchStats()
        }
      } catch {}
    }

    set({ ws: socket })
  },

  disconnectWS: () => {
    const { ws } = get()
    if (ws) {
      ws.close()
      set({ ws: null, wsConnected: false })
    }
  },
}))
