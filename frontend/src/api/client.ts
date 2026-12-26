// The only file that talks to FastAPI. Screens call the functions below.
import type { paths } from './types'

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000').replace(/\/$/, '')

type Health = paths['/health']['get']['responses'][200]['content']['application/json']

async function get<T>(path: string): Promise<T> {
  const response = await fetch(API_URL + path, { signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error(`${path} failed with ${response.status}`)
  return (await response.json()) as T
}

export const getHealth = () => get<Health>('/health')
