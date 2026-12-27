import { CalendarError } from './core.js'

const MAX_PROVIDER_ID_LENGTH = 200
const MAX_MODEL_ID_LENGTH = 300
const MAX_DISPLAY_NAME_LENGTH = 200
const MAX_DESCRIPTION_LENGTH = 300
const MAX_EFFORT_ID_LENGTH = 100
const MAX_EFFORT_NAME_LENGTH = 100
const MAX_EFFORT_DESCRIPTION_LENGTH = 300
const MAX_REASONING_EFFORTS = 16

export const DEFAULT_AI_MODEL_ID = 'deepseek-flash'
export const DEFAULT_AI_EFFORT = 'low'

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== ''
}

function displayText(value, fallback, maxLength = MAX_DISPLAY_NAME_LENGTH) {
  return nonEmptyString(value) ? value.slice(0, maxLength) : fallback
}

function sanitizeReasoning(raw) {
  if (!isRecord(raw) || !Array.isArray(raw.efforts)) return undefined
  const efforts = []
  const seen = new Set()
  for (const effort of raw.efforts) {
    if (!isRecord(effort) || !nonEmptyString(effort.id)) continue
    const id = effort.id.trim()
    if (id.length > MAX_EFFORT_ID_LENGTH || seen.has(id)) continue
    seen.add(id)
    const entry = {
      id,
      name: displayText(effort.name, id, MAX_EFFORT_NAME_LENGTH),
    }
    if (nonEmptyString(effort.description)) {
      entry.description = effort.description.slice(0, MAX_EFFORT_DESCRIPTION_LENGTH)
    }
    efforts.push(entry)
    if (efforts.length >= MAX_REASONING_EFFORTS) break
  }
  if (efforts.length === 0) return undefined
  const defaultEffort = nonEmptyString(raw.defaultEffort) && seen.has(raw.defaultEffort.trim())
    ? raw.defaultEffort.trim()
    : undefined
  return defaultEffort === undefined ? { efforts } : { efforts, defaultEffort }
}

function sanitizeProviderGroup(group) {
  if (!isRecord(group) || !nonEmptyString(group.id)) return null
  const id = group.id.slice(0, MAX_PROVIDER_ID_LENGTH)
  const models = []
  const seenModels = new Set()
  for (const item of Array.isArray(group.models) ? group.models : []) {
    const modelId = isRecord(item) ? (item.id ?? item.model) : item
    if (!nonEmptyString(modelId) || modelId.length > MAX_MODEL_ID_LENGTH || seenModels.has(modelId)) continue
    seenModels.add(modelId)
    const name = displayText(isRecord(item) ? item.name : undefined, modelId)
    const description = isRecord(item) && nonEmptyString(item.description)
      ? item.description.slice(0, MAX_DESCRIPTION_LENGTH)
      : undefined
    const reasoning = isRecord(item) ? sanitizeReasoning(item.reasoning) : undefined
    const entry = { id: modelId, name }
    if (description !== undefined) entry.description = description
    if (reasoning !== undefined) entry.reasoning = reasoning
    models.push(entry)
  }
  if (models.length === 0) return null
  return { id, name: displayText(group.name, id), models }
}

export function normalizeModelSelection(input) {
  if (input === undefined || input === null) return undefined
  if (!isRecord(input)) {
    throw new CalendarError('VALIDATION', '所选模型格式无效。')
  }
  if (!nonEmptyString(input.provider) || !nonEmptyString(input.model)) {
    throw new CalendarError('VALIDATION', '所选模型格式无效。')
  }
  const provider = input.provider.trim()
  const model = input.model.trim()
  if (provider.length > MAX_PROVIDER_ID_LENGTH || model.length > MAX_MODEL_ID_LENGTH) {
    throw new CalendarError('VALIDATION', '所选模型格式无效。')
  }
  return { provider, model }
}

export function normalizeReasoningEffort(input) {
  if (input === undefined || input === null) return undefined
  if (typeof input !== 'string' || input.trim() === '' || input.trim().length > MAX_EFFORT_ID_LENGTH) {
    throw new CalendarError('VALIDATION', '所选思考强度格式无效。')
  }
  return input.trim()
}

export function sanitizeModelCatalog(raw) {
  const groups = []
  const seenGroups = new Set()
  for (const group of Array.isArray(raw?.groups) ? raw.groups : []) {
    const sanitized = sanitizeProviderGroup(group)
    if (sanitized === null || seenGroups.has(sanitized.id)) continue
    seenGroups.add(sanitized.id)
    groups.push(sanitized)
  }
  const defaultSelection = isRecord(raw?.default)
    && nonEmptyString(raw.default.provider)
    && nonEmptyString(raw.default.model)
    ? { provider: raw.default.provider, model: raw.default.model }
    : null
  const failures = []
  for (const failure of Array.isArray(raw?.failures) ? raw.failures : []) {
    if (!isRecord(failure) || !nonEmptyString(failure.id)) continue
    failures.push({
      id: failure.id.slice(0, MAX_PROVIDER_ID_LENGTH),
      name: displayText(failure.name, failure.id),
    })
  }
  return { default: defaultSelection, groups, failures }
}

async function readDefaultSelection(defaultModel) {
  if (defaultModel === undefined || defaultModel === null || typeof defaultModel.currentSelection !== 'function') {
    return null
  }
  try {
    const selection = await defaultModel.currentSelection()
    if (isRecord(selection) && nonEmptyString(selection.provider) && nonEmptyString(selection.model)) {
      return { provider: selection.provider, model: selection.model }
    }
  } catch {
    // The catalog is still useful for explicit selection when the default cannot be read.
  }
  return null
}

async function buildFromLlm(llm, defaultModel) {
  const defaultSelection = await readDefaultSelection(defaultModel)
  const groups = []
  const failures = []
  if (llm === undefined || llm === null || typeof llm.listProviders !== 'function') {
    return { default: defaultSelection, groups, failures }
  }
  let providers
  try {
    providers = await llm.listProviders()
  } catch {
    throw new CalendarError('AI_UNAVAILABLE', '暂时无法读取可用模型列表，请稍后重试。', 503)
  }
  for (const provider of Array.isArray(providers) ? providers : []) {
    const id = typeof provider === 'string' ? provider : provider?.id
    if (!nonEmptyString(id) || id.length > MAX_PROVIDER_ID_LENGTH) continue
    const name = displayText(provider?.name, id)
    if (typeof llm.listModels !== 'function') continue
    try {
      const models = await llm.listModels(id)
      const sanitized = sanitizeProviderGroup({ id, name, models })
      if (sanitized !== null) groups.push(sanitized)
    } catch {
      failures.push({ id, name })
    }
  }
  return { default: defaultSelection, groups, failures }
}

export async function loadModelCatalog(options = {}) {
  const { getModelController, getLlm, getDefaultModel } = options
  const modelController = typeof getModelController === 'function' ? getModelController() : getModelController
  if (modelController !== undefined && modelController !== null && typeof modelController.catalog === 'function') {
    try {
      return sanitizeModelCatalog(await modelController.catalog())
    } catch {
      // Fall back to the lower-level provider registry when the host catalog is unavailable.
    }
  }
  const llm = typeof getLlm === 'function' ? getLlm() : getLlm
  const defaultModel = typeof getDefaultModel === 'function' ? getDefaultModel() : getDefaultModel
  return await buildFromLlm(llm, defaultModel)
}

export function catalogHasModel(catalog, selection) {
  return findCatalogModel(catalog, selection) !== null
}

export function findCatalogModel(catalog, selection) {
  if (catalog === null || catalog === undefined || selection === null || selection === undefined) return null
  for (const group of Array.isArray(catalog.groups) ? catalog.groups : []) {
    if (group.id !== selection.provider) continue
    for (const model of group.models) {
      if (model.id === selection.model) return model
    }
  }
  return null
}

function isPreferredDefaultModel(model) {
  if (model.id.toLowerCase() === DEFAULT_AI_MODEL_ID) return true
  const name = typeof model.name === 'string' ? model.name.toLowerCase() : ''
  return /v4\.1[\s_-]*flash/.test(name) || name.replace(/[\s_-]+/g, '').includes('v4.1flash')
}

export function defaultModelSelection(catalog) {
  const candidates = []
  for (const group of Array.isArray(catalog?.groups) ? catalog.groups : []) {
    for (const model of Array.isArray(group.models) ? group.models : []) {
      if (isPreferredDefaultModel(model)) candidates.push({ provider: group.id, model: model.id })
    }
  }
  if (candidates.length > 0) {
    if (catalog.default && candidates.some(item =>
      item.provider === catalog.default.provider && item.model === catalog.default.model)) {
      return { ...catalog.default }
    }
    for (const provider of ['deepseek-account', 'deepseek-official', 'deepseek']) {
      const found = candidates.find(item => item.provider === provider)
      if (found !== undefined) return found
    }
    return candidates[0]
  }
  if (catalog?.default) return { ...catalog.default }
  for (const group of Array.isArray(catalog?.groups) ? catalog.groups : []) {
    if (Array.isArray(group.models) && group.models.length > 0) {
      return { provider: group.id, model: group.models[0].id }
    }
  }
  return undefined
}

export function resolveReasoningEffort(catalog, selection, requested) {
  const model = findCatalogModel(catalog, selection)
  const reasoning = model?.reasoning
  const supported = Array.isArray(reasoning?.efforts) ? reasoning.efforts : []
  if (supported.length === 0) {
    if (requested !== undefined) {
      throw new CalendarError('AI_REASONING_EFFORT_UNAVAILABLE', '所选思考强度不可用，请重新选择。', 400)
    }
    return undefined
  }
  if (requested !== undefined) {
    if (supported.some(effort => effort.id === requested)) return requested
    throw new CalendarError('AI_REASONING_EFFORT_UNAVAILABLE', '所选思考强度不可用，请重新选择。', 400)
  }
  if (supported.some(effort => effort.id === DEFAULT_AI_EFFORT)) return DEFAULT_AI_EFFORT
  if (reasoning.defaultEffort !== undefined && supported.some(effort => effort.id === reasoning.defaultEffort)) {
    return reasoning.defaultEffort
  }
  if (supported.some(effort => effort.id === 'off')) return 'off'
  return supported[0].id
}
