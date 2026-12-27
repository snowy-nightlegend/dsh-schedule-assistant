import { randomUUID } from 'node:crypto'
import {
  CalendarError,
  CalendarStore,
  MAX_AI_TEXT_LENGTH,
  MAX_BATCH_EVENTS,
  MAX_PLAN_EVENTS,
  buildAiPrompt,
  defaultCalendarFile,
  eventsOverlap,
  findBlockingConflicts,
  isValidDateKey,
  localDateKey,
  oneMonthBeforeKey,
  parseAiPlanReply,
} from './src/core.js'
import {
  catalogHasModel,
  defaultModelSelection,
  loadModelCatalog,
  normalizeModelSelection,
  normalizeReasoningEffort,
  resolveReasoningEffort,
} from './src/models.js'

const API_PREFIX = '/api/personal-calendar'
const AI_TIMEOUT_MS = 65_000
const MAX_BODY_BYTES = 64 * 1024

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asCalendarError(error) {
  if (error instanceof CalendarError) return error
  return new CalendarError('INTERNAL_ERROR', error instanceof Error ? error.message : String(error), 500)
}

async function resolveModel(llm, defaultModel) {
  if (defaultModel !== undefined && defaultModel !== null && typeof defaultModel.currentSelection === 'function') {
    const selection = await defaultModel.currentSelection()
    if (selection !== null && typeof selection === 'object'
      && typeof selection.provider === 'string' && selection.provider !== ''
      && typeof selection.model === 'string' && selection.model !== '') {
      return { provider: selection.provider, model: selection.model }
    }
  }
  if (typeof llm.listProviders === 'function' && typeof llm.listModels === 'function') {
    const providers = await llm.listProviders()
    for (const provider of Array.isArray(providers) ? providers : []) {
      const id = typeof provider === 'string' ? provider : provider?.id
      if (typeof id !== 'string' || id === '') continue
      try {
        const models = await llm.listModels(id)
        for (const item of Array.isArray(models) ? models : []) {
          const model = typeof item === 'string' ? item : (item?.id ?? item?.model)
          if (typeof model === 'string' && model !== '') return { provider: id, model }
        }
      } catch {
        // Try the next registered provider before giving up.
      }
    }
  }
  throw new CalendarError(
    'AI_UNAVAILABLE',
    '尚未配置可用的 AI 模型。请先在 DSH「设置 → 模型」中配置模型并选择默认模型。',
    503,
  )
}

async function openModelStream(llm, call, request, signal) {
  if (typeof llm.prepareCall === 'function') {
    const prepared = await llm.prepareCall(call, signal)
    return await prepared.stream({ ...prepared.config, ...request, signal })
  }
  if (typeof llm.stream === 'function') return await llm.stream({ ...call, ...request, signal })
  throw new CalendarError('AI_UNAVAILABLE', '当前运行环境没有提供可用的模型调用服务。', 503)
}

export class CalendarService {
  constructor(store, options = {}) {
    this.store = store
    this.getLlm = options.getLlm ?? (() => undefined)
    this.getDefaultModel = options.getDefaultModel ?? (() => undefined)
    this.getModelController = options.getModelController ?? (() => undefined)
    this.now = options.now ?? (() => new Date())
    this.aiTimeoutMs = Number.isFinite(options.aiTimeoutMs) && options.aiTimeoutMs > 0
      ? options.aiTimeoutMs
      : AI_TIMEOUT_MS
  }

  async list(options = {}) {
    const from = typeof options.from === 'string' && options.from !== '' ? options.from : undefined
    const to = typeof options.to === 'string' && options.to !== '' ? options.to : undefined
    if (from !== undefined && !isValidDateKey(from)) throw new CalendarError('VALIDATION', 'from 日期格式应为 YYYY-MM-DD。')
    if (to !== undefined && !isValidDateKey(to)) throw new CalendarError('VALIDATION', 'to 日期格式应为 YYYY-MM-DD。')
    if (from !== undefined && to !== undefined && from > to) throw new CalendarError('VALIDATION', 'from 不能晚于 to。')
    const snapshot = await this.store.snapshot()
    const events = snapshot.events.filter(event =>
      (from === undefined || event.date >= from) && (to === undefined || event.date <= to))
    return { events, count: events.length, categories: snapshot.categories }
  }

  async listCategories() {
    const snapshot = await this.store.snapshot()
    return { categories: snapshot.categories }
  }

  async listModels() {
    return await loadModelCatalog({
      getModelController: this.getModelController,
      getLlm: this.getLlm,
      getDefaultModel: this.getDefaultModel,
    })
  }

  async resolveRequestedModel(selection) {
    const catalog = await this.listModels()
    if (!catalogHasModel(catalog, selection)) {
      throw new CalendarError('AI_MODEL_UNAVAILABLE', '所选模型已不可用，请重新选择模型。', 400)
    }
    return selection
  }

  async createCategory(input) {
    const category = await this.store.createCategory(input)
    return { category }
  }

  async create(input, source = 'manual', options = {}) {
    const event = await this.store.create(input, { source, confirmConflict: options.confirmConflict === true })
    return { event }
  }

  async update(id, patch, options = {}) {
    const event = await this.store.update(id, patch, { confirmConflict: options.confirmConflict === true })
    return { event }
  }

  async remove(id) {
    await this.store.remove(id)
    return { deleted: true, id }
  }

  async cleanupOld(today) {
    let todayKey
    if (today === undefined || today === null || today === '') {
      const value = this.now()
      const safeNow = value instanceof Date && !Number.isNaN(value.getTime()) ? value : new Date()
      todayKey = localDateKey(safeNow)
    } else if (typeof today === 'string' && isValidDateKey(today.trim())) {
      todayKey = today.trim()
    } else {
      throw new CalendarError('VALIDATION', 'today 日期格式应为 YYYY-MM-DD。')
    }
    const cutoff = oneMonthBeforeKey(todayKey)
    const result = await this.store.removeBefore(cutoff)
    return { deleted: result.deleted, cutoff, today: todayKey }
  }

  async createMany(events, source = 'ai', options = {}) {
    const result = await this.store.createMany(events, { source, confirmConflict: options.confirmConflict === true })
    return { added: result.events, skipped: result.skipped, count: result.events.length }
  }

  async aiPlan(request = {}, signal) {
    const text = typeof request.text === 'string' ? request.text.trim() : ''
    if (text === '') throw new CalendarError('VALIDATION', '请先描述你的安排，例如“明天上午9点项目评审，下午2点写周报”。')
    if (text.length > MAX_AI_TEXT_LENGTH) {
      throw new CalendarError('VALIDATION', `描述不能超过 ${MAX_AI_TEXT_LENGTH} 个字符，请精简后再试。`)
    }
    const requestedModel = normalizeModelSelection(request.model)
    const requestedEffort = normalizeReasoningEffort(request.reasoningEffort)
    const llm = this.getLlm()
    if (llm === undefined || llm === null || (typeof llm.stream !== 'function' && typeof llm.prepareCall !== 'function')) {
      throw new CalendarError('AI_UNAVAILABLE', '当前运行环境没有提供可用的模型服务，暂时无法使用 AI 排程。', 503)
    }
    const nowDate = this.now()
    const safeNow = nowDate instanceof Date && !Number.isNaN(nowDate.getTime()) ? nowDate : new Date()
    const today = isValidDateKey(request.today) ? request.today : localDateKey(safeNow)
    const referenceDate = isValidDateKey(request.referenceDate) ? request.referenceDate : today
    const nowText = typeof request.nowText === 'string' && request.nowText.trim() !== ''
      ? request.nowText.trim().slice(0, 100)
      : safeNow.toLocaleString('zh-CN', { hour12: false })
    const timezone = typeof request.timezone === 'string' && request.timezone.trim() !== ''
      ? request.timezone.trim().slice(0, 80)
      : undefined
    const offsetMinutes = Number.isFinite(request.offsetMinutes) ? Number(request.offsetMinutes) : undefined
    const snapshot = await this.store.snapshot()
    const existing = snapshot.events
    const categories = snapshot.categories
    const prompt = buildAiPrompt({ text, today, referenceDate, nowText, timezone, offsetMinutes, events: existing, categories })
    let catalog
    try {
      catalog = await this.listModels()
    } catch (error) {
      if (requestedModel !== undefined || requestedEffort !== undefined) throw error
      catalog = { default: null, groups: [], failures: [] }
    }
    let model
    if (requestedModel !== undefined) {
      if (!catalogHasModel(catalog, requestedModel)) {
        throw new CalendarError('AI_MODEL_UNAVAILABLE', '所选模型已不可用，请重新选择模型。', 400)
      }
      model = requestedModel
    } else {
      const preferred = defaultModelSelection(catalog)
      model = preferred !== undefined && catalogHasModel(catalog, preferred)
        ? preferred
        : await resolveModel(llm, this.getDefaultModel())
    }
    const reasoningEffort = resolveReasoningEffort(catalog, model, requestedEffort)
    const controller = new AbortController()
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, this.aiTimeoutMs)
    const abortFromCaller = () => controller.abort()
    if (signal !== undefined) {
      if (signal.aborted) controller.abort()
      else signal.addEventListener('abort', abortFromCaller, { once: true })
    }
    try {
      const call = {
        provider: model.provider,
        model: model.model,
        temperature: 0.2,
        maxTokens: 2400,
      }
      if (reasoningEffort !== undefined) call.reasoningEffort = reasoningEffort
      const message = {
        id: randomUUID(),
        role: 'user',
        content: [{ type: 'text', text: prompt.user }],
        source: { kind: 'user' },
      }
      const stream = await openModelStream(
        llm,
        call,
        { system: prompt.system, messages: [message] },
        controller.signal,
      )
      let reply = ''
      for await (const chunk of stream) {
        if (chunk?.type === 'text-delta') {
          reply += typeof chunk.text === 'string' ? chunk.text : ''
        } else if (chunk?.type === 'finish') {
          const kind = chunk.reason?.kind
          if (kind === 'error' || kind === 'aborted') {
            const detail = chunk.reason?.failure?.message || chunk.reason?.failure?.code || '模型没有完成回复'
            throw new CalendarError(
              'AI_REQUEST_FAILED',
              kind === 'aborted' ? `AI 请求被中止：${detail}` : `AI 请求失败：${detail}`,
              502,
            )
          }
        }
      }
      if (reply.trim() === '') {
        throw new CalendarError('AI_EMPTY', 'AI 没有返回内容，请稍后重试。', 502)
      }
      const plan = parseAiPlanReply(reply, categories)
      if (plan.events.length === 0) {
        const hint = plan.warnings.length > 0 ? ` ${plan.warnings.slice(0, 3).join(' ')}` : ''
        throw new CalendarError('AI_NO_EVENTS', `AI 未能生成有效的日程。请补充明确的日期和起止时间后重试。${hint}`, 422)
      }
      const warnings = []
      const events = plan.events.map(event => {
        const exactDuplicate = existing.some(item =>
          item.date === event.date
          && item.start === event.start
          && item.end === event.end
          && item.title === event.title)
        if (exactDuplicate) {
          warnings.push(`“${event.title}”（${event.date} ${event.start}–${event.end}）与已有日程完全相同，添加时会自动跳过。`)
          return { ...event, conflicts: [], duplicate: true }
        }
        const conflicts = findBlockingConflicts(event, existing)
        if (conflicts.length > 0) {
          const names = conflicts.map(item => `“${item.title}”（${item.start}–${item.end}）`).join('、')
          warnings.push(`“${event.title}”（${event.date} ${event.start}–${event.end}）与已有日程${names}时间重叠；已保留你描述的时间，可调整后再添加。`)
        }
        return { ...event, conflicts, duplicate: false }
      })
      warnings.push(...plan.warnings)
      for (let left = 0; left < events.length; left += 1) {
        for (let right = left + 1; right < events.length; right += 1) {
          if (eventsOverlap(events[left], events[right])) {
            warnings.push(`建议项“${events[left].title}”与“${events[right].title}”时间重叠，请确认是否需要调整。`)
          }
        }
      }
      return {
        summary: plan.summary,
        events,
        warnings: [...new Set(warnings)].slice(0, 24),
        meta: {
          provider: model.provider,
          model: model.model,
          ...(reasoningEffort === undefined ? {} : { reasoningEffort }),
        },
      }
    } catch (error) {
      if (timedOut) {
        const seconds = Math.max(1, Math.round(this.aiTimeoutMs / 1000))
        throw new CalendarError('AI_TIMEOUT', `AI 解析超过 ${seconds} 秒仍未完成，请稍后重试。`, 504)
      }
      if (signal?.aborted) throw new CalendarError('AI_ABORTED', 'AI 请求已取消。', 499)
      if (error instanceof CalendarError) throw error
      if (controller.signal.aborted) throw new CalendarError('AI_ABORTED', 'AI 请求已取消。', 499)
      throw new CalendarError(
        'AI_REQUEST_FAILED',
        `AI 解析失败：${error instanceof Error ? error.message : String(error)}`,
        502,
      )
    } finally {
      clearTimeout(timer)
      if (signal !== undefined) signal.removeEventListener('abort', abortFromCaller)
    }
  }

  async handleAction(body) {
    if (!isRecord(body)) throw new CalendarError('VALIDATION', '请求体必须是 JSON 对象。')
    const action = body.action
    if (action === 'list' || action === 'state') return await this.list({ from: body.from, to: body.to })
    if (action === 'create') return await this.create(body.event, 'manual', { confirmConflict: body.confirmConflict === true })
    if (action === 'update') return await this.update(body.id, body.patch ?? body.event, { confirmConflict: body.confirmConflict === true })
    if (action === 'delete') return await this.remove(body.id)
    if (action === 'cleanupOld') return await this.cleanupOld(body.today)
    if (action === 'createMany') return await this.createMany(body.events, 'ai', { confirmConflict: body.confirmConflict === true })
    if (action === 'aiPlan') return await this.aiPlan(body)
    if (action === 'createCategory') {
      return await this.createCategory(body.category ?? { name: body.name, color: body.color })
    }
    throw new CalendarError('VALIDATION', `不支持的 action：${String(action)}`)
  }
}

function sendJson(res, status, payload) {
  const text = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(text),
  })
  res.end(text)
}

async function readJsonBody(req, limit = MAX_BODY_BYTES) {
  const contentType = String(req.headers?.['content-type'] ?? '').toLowerCase()
  if (!contentType.startsWith('application/json')) {
    throw new CalendarError('UNSUPPORTED_MEDIA', '请求格式必须为 application/json。', 415)
  }
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buffer.length
    if (size > limit) throw new CalendarError('TOO_LARGE', '请求内容过大。', 413)
    chunks.push(buffer)
  }
  const raw = Buffer.concat(chunks).toString('utf8')
  if (raw.trim() === '') throw new CalendarError('VALIDATION', '请求体不能为空。')
  try {
    return JSON.parse(raw)
  } catch {
    throw new CalendarError('VALIDATION', '请求体不是有效的 JSON。')
  }
}

function errorPayload(error) {
  const safe = asCalendarError(error)
  const body = { ok: false, code: safe.code ?? 'ERROR', error: safe.message }
  if (Array.isArray(safe.conflicts)) body.conflicts = safe.conflicts
  return { status: safe.status ?? 500, body }
}

export function makeRoutes(service) {
  return [
    {
      kind: 'exact',
      path: `${API_PREFIX}/state`,
      handler: async (req, res) => {
        if (req.method !== 'GET') {
          sendJson(res, 405, { ok: false, code: 'METHOD_NOT_ALLOWED', error: '该接口仅支持 GET。' })
          return
        }
        try {
          const url = new URL(req.url ?? '/', 'http://localhost')
          const result = await service.list({
            from: url.searchParams.get('from') ?? undefined,
            to: url.searchParams.get('to') ?? undefined,
          })
          sendJson(res, 200, { ok: true, ...result })
        } catch (error) {
          const failure = errorPayload(error)
          sendJson(res, failure.status, failure.body)
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_PREFIX}/action`,
      handler: async (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, code: 'METHOD_NOT_ALLOWED', error: '该接口仅支持 POST。' })
          return
        }
        try {
          const body = await readJsonBody(req)
          const result = await service.handleAction(body)
          sendJson(res, 200, { ok: true, ...result })
        } catch (error) {
          const failure = errorPayload(error)
          sendJson(res, failure.status, failure.body)
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_PREFIX}/models`,
      handler: async (req, res) => {
        if (req.method !== 'GET') {
          sendJson(res, 405, { ok: false, code: 'METHOD_NOT_ALLOWED', error: '该接口仅支持 GET。' })
          return
        }
        try {
          const result = await service.listModels()
          sendJson(res, 200, { ok: true, ...result })
        } catch (error) {
          const failure = errorPayload(error)
          sendJson(res, failure.status, failure.body)
        }
      },
    },
  ]
}

const CATEGORY_DESCRIPTION = '分类 id：内置 work 工作、study 学习、life 生活、health 健康、other 其他；也可传 calendar_list 返回的 categories 中自定义分类的 id。'

function schema(properties, required = []) {
  return {
    type: 'object',
    properties,
    ...(required.length > 0 ? { required } : {}),
    additionalProperties: false,
  }
}

function eventProperties() {
  return {
    title: { type: 'string', description: '日程标题，1–100 个字符。' },
    date: { type: 'string', description: '日期，格式 YYYY-MM-DD。' },
    start: { type: 'string', description: '开始时间，24 小时制 HH:MM，必须早于结束时间。' },
    end: { type: 'string', description: '结束时间，24 小时制 HH:MM；整日结束时可用 24:00。' },
    category: { type: 'string', description: CATEGORY_DESCRIPTION },
    notes: { type: 'string', description: '可选的备注，最多 1000 个字符。' },
    allowConflict: { type: 'boolean', description: '是否允许时间冲突，默认 false。设为 true 后，这条日程与其他日程时间重叠不再需要冲突确认（另一条日程开启了允许时间冲突时同样不提醒）。' },
  }
}

function makeTool(definition) {
  const { name, description, parameters, timeoutMs, run } = definition
  return {
    name,
    description,
    parameters,
    output: {
      schema: {},
      render(_args, value) {
        return [{ type: 'text', text: JSON.stringify(value, null, 2) }]
      },
    },
    ...(timeoutMs === undefined ? {} : { timeoutMs }),
    host: 'independent',
    async execute(args) {
      try {
        return await run(isRecord(args) ? args : {})
      } catch (error) {
        const safe = asCalendarError(error)
        const failure = { ok: false, code: safe.code ?? 'ERROR', error: safe.message }
        if (Array.isArray(safe.conflicts)) failure.conflicts = safe.conflicts
        return failure
      }
    },
  }
}

function patchFromArgs(args) {
  const patch = {}
  for (const field of ['title', 'date', 'start', 'end', 'category', 'notes', 'allowConflict']) {
    if (Object.prototype.hasOwnProperty.call(args, field)) patch[field] = args[field]
  }
  if (Object.keys(patch).length === 0) {
    throw new CalendarError('VALIDATION', '至少提供一个要修改的字段：title、date、start、end、category、notes 或 allowConflict。')
  }
  return patch
}

const CONFIRM_CONFLICT_PROPERTY = {
  type: 'boolean',
  description: '仅当已把时间冲突告知用户并得到“仍然保存”的明确确认后才传 true；默认 false。',
}

export function makeTools(service) {
  return [
    makeTool({
      name: 'calendar_list',
      description: '列出个人日程（可按日期范围过滤）。日期使用 YYYY-MM-DD；不传 from/to 时返回全部日程。结果包含 events（事件 id、标题、日期、开始/结束时间、分类和备注）以及 categories（自定义分类的 id、名称和标志色）。',
      parameters: schema({
        from: { type: 'string', description: '可选，起始日期（含），YYYY-MM-DD。' },
        to: { type: 'string', description: '可选，结束日期（含），YYYY-MM-DD。' },
      }),
      run: async args => ({ ok: true, ...(await service.list({ from: args.from, to: args.to })) }),
    }),
    makeTool({
      name: 'calendar_create',
      description: '在个人日程中创建一条日程并立即保存。设置前先确认日期与起止时间；结束时间必须晚于开始时间。需要修改或删除时使用返回的 event.id。如果与不允许冲突的已有日程时间重叠，会返回 code 为 TIME_CONFLICT 的失败结果并附带 conflicts 列表；此时应把冲突告诉用户，只有得到明确同意后才带 confirmConflict: true 重试。若用户明确要求这条日程允许时间冲突，可传 allowConflict: true。',
      parameters: schema({ ...eventProperties(), confirmConflict: CONFIRM_CONFLICT_PROPERTY }, ['title', 'date', 'start', 'end']),
      run: async args => ({ ok: true, ...(await service.create(args, 'agent', { confirmConflict: args.confirmConflict === true })) }),
    }),
    makeTool({
      name: 'calendar_update',
      description: '修改一条已有日程。先用 calendar_list 找到 event.id，只传需要改动的字段；返回保存后的完整事件。如果修改日期或起止时间后与不允许冲突的已有日程时间重叠，会返回 code 为 TIME_CONFLICT 的失败结果并附带 conflicts 列表；此时应把冲突告诉用户，只有得到明确同意后才带 confirmConflict: true 重试。',
      parameters: schema({
        id: { type: 'string', description: '要修改的日程 id。' },
        title: { type: 'string', description: '新的标题。' },
        date: { type: 'string', description: '新的日期，YYYY-MM-DD。' },
        start: { type: 'string', description: '新的开始时间 HH:MM。' },
        end: { type: 'string', description: '新的结束时间 HH:MM，可用 24:00。' },
        category: { type: 'string', description: `新的${CATEGORY_DESCRIPTION}` },
        notes: { type: 'string', description: '新的备注；传空字符串可清空。' },
        allowConflict: { type: 'boolean', description: '是否允许时间冲突；true 表示允许与已有日程时间重叠，false 表示不允许。' },
        confirmConflict: CONFIRM_CONFLICT_PROPERTY,
      }, ['id']),
      run: async args => ({ ok: true, ...(await service.update(args.id, patchFromArgs(args), { confirmConflict: args.confirmConflict === true })) }),
    }),
    makeTool({
      name: 'calendar_delete',
      description: '永久删除一条个人日程。必须传 calendar_list 返回的 id；删除前确认确实是用户想删的那一条。',
      parameters: schema({ id: { type: 'string', description: '要删除的日程 id。' } }, ['id']),
      run: async args => ({ ok: true, ...(await service.remove(args.id)) }),
    }),
    makeTool({
      name: 'calendar_ai_plan',
      description: '让 AI 把一段自然语言安排解析为结构化的个人日程建议，但不保存。适合处理“明天下午3点开会”“下周一至周五每天上午9点学习两小时”等描述；返回 summary、events 与 warnings（含与已有日程的时间冲突）。把建议展示给用户；只有用户明确要求添加或确认后，才用 calendar_apply_plan 保存。referenceDate 可指定“这一天/当天”所指向的日期，默认今天。',
      parameters: schema({
        text: { type: 'string', description: '用户用自然语言描述的日程安排，最多 4000 字符。' },
        referenceDate: { type: 'string', description: '可选，用户所指的参考日期 YYYY-MM-DD；相对日期（今天/明天/下周几）仍以真实今天为基准。' },
      }, ['text']),
      timeoutMs: AI_TIMEOUT_MS + 5000,
      run: async args => {
        const now = new Date()
        const plan = await service.aiPlan({
          text: args.text,
          referenceDate: args.referenceDate,
          today: localDateKey(now),
          nowText: now.toLocaleString('zh-CN', { hour12: false }),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          offsetMinutes: now.getTimezoneOffset(),
        })
        return { ok: true, ...plan }
      },
    }),
    makeTool({
      name: 'calendar_apply_plan',
      description: `把 calendar_ai_plan 生成（或用户确认后）的日程建议一次性保存到个人日历，来源标记为 ai。每条需要 title、date、start、end，可选 category、notes 与 allowConflict；一次最多 ${MAX_PLAN_EVENTS} 条。完全相同的日程（同日、同起止时间、同标题）会自动跳过。如果与不允许冲突的已有日程时间重叠，会返回 TIME_CONFLICT 与 conflicts 列表；应把冲突告诉用户，得到明确同意后才带 confirmConflict: true 重试。不要用它绕过用户对日程内容的确认。`,
      parameters: schema({
        events: {
          type: 'array',
          description: '要添加的日程数组。',
          items: {
            type: 'object',
            properties: eventProperties(),
            required: ['title', 'date', 'start', 'end'],
            additionalProperties: true,
          },
        },
        confirmConflict: CONFIRM_CONFLICT_PROPERTY,
      }, ['events']),
      run: async args => {
        if (Array.isArray(args.events) && args.events.length > MAX_PLAN_EVENTS) {
          throw new CalendarError('VALIDATION', `一次最多添加 ${MAX_PLAN_EVENTS} 条日程。`)
        }
        return { ok: true, ...(await service.createMany(args.events, 'ai', { confirmConflict: args.confirmConflict === true })) }
      },
    }),
    makeTool({
      name: 'calendar_create_category',
      description: '创建并保存一个个人自定义日程分类，可自定义分类名称与标志色。返回新分类的 id；之后可在 calendar_create / calendar_update 的 category 字段中使用该 id。',
      parameters: schema({
        name: { type: 'string', description: '分类名称，1–20 个字符，不能与已有分类重名。' },
        color: { type: 'string', description: '标志色，格式 #RRGGBB（也接受 #RGB），例如 #8E4EC6。' },
      }, ['name', 'color']),
      run: async args => ({ ok: true, ...(await service.createCategory({ name: args.name, color: args.color })) }),
    }),
  ]
}

export const inject = ['tools', 'webServer']

export function apply(ctx) {
  const store = new CalendarStore(defaultCalendarFile())
  const service = new CalendarService(store, {
    getLlm: () => ctx.get('llm'),
    getDefaultModel: () => ctx.get('agentDefaultModel'),
    getModelController: () => ctx.get('modelController'),
  })
  // Register tools at plugin scope: ToolsService owns their disposers and
  // removes them when this plugin reloads or unloads.
  for (const tool of makeTools(service)) ctx.tools.register(tool)
  ctx.effect(() => {
    const disposers = []
    try {
      for (const route of makeRoutes(service)) disposers.push(ctx.webServer.register(route))
    } catch (error) {
      for (const dispose of disposers.splice(0).reverse()) dispose()
      throw error
    }
    return () => {
      for (const dispose of disposers.splice(0).reverse()) dispose()
    }
  }, 'schedule-assistant: routes')
}
