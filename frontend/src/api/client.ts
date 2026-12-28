// The only file that talks to FastAPI. Screens call the functions below.
import { getToken, signOut } from '../auth/auth'
import type { components } from './types'

export type Schemas = components['schemas']
type ErrorCode = Schemas['ErrorDetail']['code']

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000').replace(/\/$/, '')

/** FastAPI answered, but said no. `code` says why. */
class Refused extends Error {
  code: ErrorCode | undefined
  constructor(code: ErrorCode | undefined) {
    super(`FastAPI said no: ${code}`)
    this.code = code
  }
}

const isUpload = (body: unknown) => body instanceof FormData

/** AI answers need longer. */
const isSlow = (path: string, body: unknown) => isUpload(body) || path.startsWith('/v1/dishes') || path.startsWith('/v1/talk') || path.endsWith('/guess')

function send(method: string, path: string, body: unknown, token: string | null) {
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (body && !isUpload(body)) headers['Content-Type'] = 'application/json'
  return fetch(API_URL + path, {
    method,
    headers,
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : null,
    signal: AbortSignal.timeout(isSlow(path, body) ? 60_000 : 10_000),
  })
}

async function request(method: 'GET' | 'PUT' | 'POST' | 'PATCH' | 'DELETE', path: string, body?: unknown): Promise<Response> {
  let response = await send(method, path, body, await getToken())
  if (response.status === 401) {
    // The login may have just expired. Renew it once before giving up.
    const renewed = await getToken({ renew: true })
    if (renewed) {
      response = await send(method, path, body, renewed)
      if (response.status === 401) await signOut('expired')
    }
  }
  if (!response.ok) {
    const answer = (await response.json().catch(() => null)) as Schemas['ErrorResponse'] | null
    throw new Refused(answer?.error.code)
  }
  return response
}

async function ask<T>(...details: Parameters<typeof request>): Promise<T> {
  const response = await request(...details)
  return (response.status === 204 ? undefined : await response.json()) as T
}

/** Why FastAPI said no. Undefined if it couldn't be reached. */
export const problemCode = (error: unknown) => (error instanceof Refused ? error.code : undefined)

export const getKitchen = () => ask<Schemas['Kitchen']>('GET', '/v1/items')
export const getKnownGroceries = () => ask<Schemas['KnownGroceries']>('GET', '/v1/ingredients')
export const saveItems = (items: Schemas['SaveItems']['items']) => ask<Schemas['ItemList']>('POST', '/v1/items', { items })
/** Turns a recording into a list to check. Nothing is saved. */
export function readSpokenGroceries(clip: Blob) {
  const form = new FormData()
  form.append('audio', clip, 'recording')
  return ask<Schemas['DraftList']>('POST', '/v1/groceries/voice', form)
}
/** Send only what changed. */
export const editItem = (id: string, changes: Partial<Schemas['ItemChanges']>) => ask<Schemas['Item']>('PATCH', `/v1/items/${id}`, changes)
export const finishItem = (id: string) => ask<Schemas['Item']>('POST', `/v1/items/${id}/finish`)
export const throwItem = (id: string) => ask<Schemas['ThrownItem']>('POST', `/v1/items/${id}/throw`)
export const deleteItem = (id: string) => ask<undefined>('DELETE', `/v1/items/${id}`)

/** Up to three dishes. Nothing in the kitchen changes. */
export const suggestDishes = (request: Partial<Schemas['SuggestRequest']>) => ask<Schemas['Suggestions']>('POST', '/v1/dishes/suggest', request)
export const getDish = (id: string) => ask<Schemas['Dish']>('GET', `/v1/dishes/${id}`)
/** The person's own word for its taste. */
export const correctTaste = (id: string, taste: Schemas['Dish']['taste']) => ask<Schemas['Dish']>('PATCH', `/v1/dishes/${id}`, { taste })
/** One step read aloud. `language` is the dish's own. */
export const getStepSound = async (id: string, step: number, language: Schemas['Dish']['language']) =>
  (await request('GET', `/v1/dishes/${id}/steps/${step}/audio?language=${language}`)).blob()
/** A recording or typed words: "next", "repeat", "stop", or a question. Nothing is saved. */
export function askWhileCooking(id: string, step: number, said: Blob | string) {
  const form = new FormData()
  form.append('step', String(step))
  if (typeof said === 'string') form.append('text', said)
  else form.append('audio', said, 'recording')
  return ask<Schemas['Answer']>('POST', `/v1/dishes/${id}/ask`, form)
}
/** Send the same request_id again after a lost connection, and it is saved once. */
export const cookDish = (meal: Schemas['CookRequest']) => ask<Schemas['MealSaved']>('POST', '/v1/meals/cook', meal)
export const guessOutsideFood = (name: string) => ask<Schemas['OutsideGuess']>('POST', '/v1/meals/outside/guess', { name })
export const addOutsideFood = (food: Schemas['OutsideFoodRequest']) => ask<Schemas['MealSaved']>('POST', '/v1/meals/outside', food)
export const undoMeal = (id: string) => ask<Schemas['Today']>('DELETE', `/v1/meals/${id}`)
export const getToday = () => ask<Schemas['Today']>('GET', '/v1/today')
export const finishBasic = (id: number) => ask<Schemas['Basic']>('POST', `/v1/basics/${id}/finish`)
/** It is at home after all. To buy one, save it as an item, so its price counts. */
export const haveBasic = (id: number) => ask<Schemas['Basic']>('POST', `/v1/basics/${id}/have`)
/** One turn of meeting Nanban: a recording, a button, or nothing to start. Nothing is saved. */
export async function talkProfile({ clip, ...turn }: Partial<Omit<Schemas['TalkTurn'], 'audio' | 'audio_type'>> & { clip?: Blob }) {
  const recording = clip && { audio: await asBase64(clip), audio_type: clip.type || 'audio/webm' }
  return ask<Schemas['TalkReply']>('POST', '/v1/talk/profile', { ...turn, ...recording })
}

function asBase64(clip: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(clip)
  })
}

/** Only the words of a recording. Nothing is saved. */
export function voiceToText(clip: Blob) {
  const form = new FormData()
  form.append('audio', clip, 'recording')
  return ask<Schemas['Transcript']>('POST', '/v1/voice/text', form)
}

/** Such as "2026-12". Without a month, this month. */
export const getBudget = (month: string | null) => ask<Schemas['Budget']>('GET', `/v1/budget${month ? `?month=${month}` : ''}`)

/** Pretend groceries, meals and spending, for someone who is just looking. */
export const getSampleKitchen = () => ask<Schemas['SampleKitchen']>('GET', '/v1/sample-kitchen')
export const startSampleKitchen = () => ask<Schemas['SampleKitchen']>('POST', '/v1/sample-kitchen')
/** Removes the samples, and meals cooked with them. */
export const clearSampleKitchen = () => ask<undefined>('DELETE', '/v1/sample-kitchen')
/** Everything goes, for good. Sign out right after it. */
export const deleteAccount = () => ask<undefined>('DELETE', '/v1/account')

/** The saved profile, or null for a new person. */
export async function getProfile(): Promise<Schemas['Profile'] | null> {
  try {
    return await ask<Schemas['Profile']>('GET', '/v1/profile')
  } catch (error) {
    if (problemCode(error) === 'profile_missing') return null
    throw error
  }
}

/** Replaces the whole profile. Anything left out goes back to its default. */
export const saveProfile = (profile: Partial<Schemas['ProfileInput']>) => ask<Schemas['Profile']>('PUT', '/v1/profile', profile)
