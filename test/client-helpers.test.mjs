import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import { addDaysKey, oneMonthBeforeKey } from '../src/core.js'

const source = (await readFile(new URL('../client.js', import.meta.url), 'utf8')).replace(/\r\n/g, '\n')

function readFunction(name) {
  const start = source.indexOf(`    function ${name}(`)
  assert.notEqual(start, -1, `missing client helper ${name}`)
  const end = source.indexOf('\n    }\n', start)
  assert.notEqual(end, -1, `unterminated client helper ${name}`)
  return source.slice(start, end + '\n    }\n'.length)
}

const sandbox = {}
vm.createContext(sandbox)
vm.runInContext(
  [
    readFunction('pad2'),
    readFunction('dateKeyOf'),
    readFunction('parseDateKey'),
    readFunction('addDays'),
    readFunction('weekdayMondayFirst'),
    readFunction('startOfWeek'),
    readFunction('startOfMonthKey'),
    readFunction('endOfMonthKey'),
    readFunction('monthGridKeys'),
    readFunction('addMonthsToKey'),
    readFunction('dateKeyFromJumpFields'),
    readFunction('oneMonthBefore'),
    'this.api = { startOfMonthKey, endOfMonthKey, monthGridKeys, addMonthsToKey, dateKeyFromJumpFields, oneMonthBefore }',
  ].join('\n'),
  sandbox,
)
const { startOfMonthKey, endOfMonthKey, monthGridKeys, addMonthsToKey, dateKeyFromJumpFields, oneMonthBefore } = sandbox.api

function readConst(name) {
  const match = source.match(new RegExp(`^    const ${name} = .*$`, 'm'))
  assert.ok(match, `missing client const ${name}`)
  return match[0]
}

const categorySandbox = {}
vm.createContext(categorySandbox)
vm.runInContext(
  [
    readConst('BASE_CATEGORIES'),
    readConst('CAT_TEXT'),
    readConst('CATEGORY_SWATCHES'),
    readFunction('getCustomCategory'),
    readFunction('categoryName'),
    readFunction('categoryTone'),
    readFunction('categoryChoices'),
    readFunction('nextCategoryColor'),
    'this.categoryApi = { BASE_CATEGORIES, CAT_TEXT, CATEGORY_SWATCHES, categoryName, categoryTone, categoryChoices, nextCategoryColor }',
  ].join('\n'),
  categorySandbox,
)
const { CATEGORY_SWATCHES, categoryName, categoryTone, categoryChoices, nextCategoryColor } = categorySandbox.categoryApi

const conflictSandbox = {}
vm.createContext(conflictSandbox)
vm.runInContext(
  [
    readFunction('timeToMin'),
    readFunction('blockingConflictsFor'),
    'this.conflictApi = { blockingConflictsFor }',
  ].join('\n'),
  conflictSandbox,
)
const { blockingConflictsFor } = conflictSandbox.conflictApi

const modelSandbox = {}
const modelStorage = new Map()
const modelStorageApi = {
  getItem: key => modelStorage.has(key) ? modelStorage.get(key) : null,
  setItem: (key, value) => { modelStorage.set(key, String(value)) },
  removeItem: key => { modelStorage.delete(key) },
}
modelSandbox.window = { localStorage: modelStorageApi }
vm.createContext(modelSandbox)
vm.runInContext(
  [
    readConst('WEEK_LAYOUT_STORAGE_KEY'),
    readConst('DEFAULT_WEEK_LAYOUT'),
    readConst('PREFERENCES_EVENT'),
    readConst('AI_EXAMPLES_STORAGE_KEY'),
    readConst('AI_MODEL_STORAGE_KEY'),
    readConst('AI_REASONING_STORAGE_KEY'),
    readConst('DEFAULT_AI_MODEL_ID'),
    readConst('DEFAULT_AI_EFFORT'),
    readFunction('pad2'),
    readFunction('dateKeyOf'),
    readFunction('parseDateKey'),
    readFunction('addDays'),
    readFunction('weekdayMondayFirst'),
    readFunction('startOfWeek'),
    readFunction('notifyPreferencesChanged'),
    readFunction('normalizeClientReasoning'),
    readFunction('normalizeClientModelCatalog'),
    readFunction('encodeModelOptionValue'),
    readFunction('parseModelOptionValue'),
    readFunction('normalizeStoredModelSelection'),
    readFunction('readStoredModelSelection'),
    readFunction('writeStoredModelSelection'),
    readFunction('normalizeStoredReasoningEffort'),
    readFunction('readStoredReasoningEffort'),
    readFunction('writeStoredReasoningEffort'),
    readFunction('normalizeWeekLayout'),
    readFunction('readStoredWeekLayout'),
    readFunction('writeStoredWeekLayout'),
    readFunction('weekLayoutDays'),
    readFunction('readStoredExamplesDismissed'),
    readFunction('writeStoredExamplesDismissed'),
    readFunction('findCatalogModel'),
    readFunction('hasModelInCatalog'),
    readFunction('modelDisplayName'),
    readFunction('isPreferredDefaultModel'),
    readFunction('defaultCatalogSelection'),
    readFunction('reasoningEfforts'),
    readFunction('resolveClientReasoningEffort'),
    readFunction('reasoningEffortDisplayName'),
    'this.modelApi = { WEEK_LAYOUT_STORAGE_KEY, DEFAULT_WEEK_LAYOUT, PREFERENCES_EVENT, AI_EXAMPLES_STORAGE_KEY, AI_MODEL_STORAGE_KEY, AI_REASONING_STORAGE_KEY, DEFAULT_AI_MODEL_ID, DEFAULT_AI_EFFORT, normalizeClientReasoning, normalizeClientModelCatalog, encodeModelOptionValue, parseModelOptionValue, normalizeStoredModelSelection, readStoredModelSelection, writeStoredModelSelection, normalizeStoredReasoningEffort, readStoredReasoningEffort, writeStoredReasoningEffort, normalizeWeekLayout, readStoredWeekLayout, writeStoredWeekLayout, weekLayoutDays, readStoredExamplesDismissed, writeStoredExamplesDismissed, findCatalogModel, hasModelInCatalog, modelDisplayName, isPreferredDefaultModel, defaultCatalogSelection, reasoningEfforts, resolveClientReasoningEffort, reasoningEffortDisplayName }',
  ].join('\n'),
  modelSandbox,
)
const {
  WEEK_LAYOUT_STORAGE_KEY,
  DEFAULT_WEEK_LAYOUT,
  PREFERENCES_EVENT,
  AI_EXAMPLES_STORAGE_KEY,
  AI_MODEL_STORAGE_KEY,
  AI_REASONING_STORAGE_KEY,
  DEFAULT_AI_MODEL_ID,
  DEFAULT_AI_EFFORT,
  normalizeClientReasoning,
  normalizeClientModelCatalog,
  encodeModelOptionValue,
  parseModelOptionValue,
  normalizeStoredModelSelection,
  readStoredModelSelection,
  writeStoredModelSelection,
  normalizeStoredReasoningEffort,
  readStoredReasoningEffort,
  writeStoredReasoningEffort,
  normalizeWeekLayout,
  readStoredWeekLayout,
  writeStoredWeekLayout,
  weekLayoutDays,
  readStoredExamplesDismissed,
  writeStoredExamplesDismissed,
  findCatalogModel,
  hasModelInCatalog,
  modelDisplayName,
  isPreferredDefaultModel,
  defaultCatalogSelection,
  reasoningEfforts,
  resolveClientReasoningEffort,
  reasoningEffortDisplayName,
} = modelSandbox.modelApi

test('client date-jump validation accepts real dates, normalizes zero padding and rejects impossible dates', () => {
  assert.equal(dateKeyFromJumpFields('2026', '12', '1'), '2026-12-01')
  assert.equal(dateKeyFromJumpFields('2024', '02', '29'), '2024-02-29')
  assert.equal(dateKeyFromJumpFields('2026', ' 4 ', '30'), '2026-04-30')
  assert.equal(dateKeyFromJumpFields('2025', '2', '29'), '')
  assert.equal(dateKeyFromJumpFields('2026', '4', '31'), '')
  assert.equal(dateKeyFromJumpFields('2026', '13', '1'), '')
  assert.equal(dateKeyFromJumpFields('1969', '12', '31'), '')
  assert.equal(dateKeyFromJumpFields('2026', '0', '10'), '')
})

test('client oneMonthBefore matches the Host calendar-month calculation across leap years and month ends', () => {
  let key = '2019-01-01'
  for (let index = 0; index < 3650; index += 1) {
    assert.equal(oneMonthBefore(key), oneMonthBeforeKey(key), key)
    key = addDaysKey(key, 1)
  }
  assert.equal(oneMonthBefore('2024-03-31'), '2024-02-29')
  assert.equal(oneMonthBefore('2023-03-31'), '2023-02-28')
  assert.equal(oneMonthBefore('2026-01-15'), '2025-12-15')
})

test('month view helpers build complete Monday-first calendar grids and clamp month navigation', () => {
  assert.equal(startOfMonthKey('2026-12-23'), '2026-12-01')
  assert.equal(endOfMonthKey('2024-02-01'), '2024-02-29')
  assert.equal(endOfMonthKey('2026-12-20'), '2026-12-31')

  const december = monthGridKeys('2026-12-20')
  assert.equal(december.length, 35)
  assert.equal(december[0], '2026-11-30')
  assert.equal(december[december.length - 1], '2027-01-03')
  assert.equal(december.includes('2026-12-31'), true)
  assert.equal(december.length % 7, 0)

  const august = monthGridKeys('2026-08-15')
  assert.equal(august.length, 42)
  assert.equal(august[0], '2026-07-27')
  assert.equal(august[august.length - 1], '2026-09-06')
  for (let index = 0; index < august.length; index += 1) {
    const date = new Date(`${august[index]}T12:00:00`)
    assert.equal((date.getDay() + 6) % 7, index % 7)
    if (index > 0) assert.equal(addDaysKey(august[index - 1], 1), august[index])
  }

  assert.equal(addMonthsToKey('2026-01-31', 1), '2026-02-28')
  assert.equal(addMonthsToKey('2024-01-31', 1), '2024-02-29')
  assert.equal(addMonthsToKey('2026-03-31', -1), '2026-02-28')
  assert.equal(addMonthsToKey('2026-12-31', 1), '2027-01-31')
  assert.equal(addMonthsToKey('1970-01-15', -1), '1970-01-15')

  const farFuture = monthGridKeys('9999-12-15')
  assert.equal(farFuture.length, 35)
  assert.equal(farFuture[0], '9999-11-29')
  assert.equal(farFuture[farFuture.length - 1], '10000-01-02')
})

test('category helpers replace legacy other with custom choices, labels and colors', () => {
  const cats = [
    { id: 'cat_read', name: '阅读', color: '#8e4ec6' },
    { id: 'cat_run', name: '跑步', color: '#12a594' },
  ]
  assert.deepEqual([...categoryChoices([], 'work', false)], ['work', 'study', 'life', 'health'])
  assert.deepEqual([...categoryChoices(cats, 'work', false)], ['work', 'study', 'life', 'health', 'cat_read', 'cat_run'])
  assert.equal(categoryChoices([], 'work', false).includes('other'), false)
  assert.equal(categoryChoices([], 'other', false).includes('other'), true)
  assert.equal(categoryChoices(cats, 'work', true).includes('other'), true)
  assert.equal(categoryChoices(cats, 'cat_read', false).filter(id => id === 'cat_read').length, 1)

  assert.equal(categoryTone('cat_read', cats).style['--pc-cat'], '#8e4ec6')
  assert.equal(categoryTone('work', cats).className, 'pc-cat-work')
  assert.equal(categoryTone('unknown', cats).className, 'pc-cat-other')

  const t = key => `zh:${key}`
  assert.equal(categoryName('cat_read', cats, t), '阅读')
  assert.equal(categoryName('life', cats, t), 'zh:生活')
  assert.equal(categoryName('unknown', cats, t), 'zh:其他')

  assert.equal(nextCategoryColor([]), CATEGORY_SWATCHES[0])
  assert.equal(nextCategoryColor([{ color: CATEGORY_SWATCHES[0] }, { color: CATEGORY_SWATCHES[1] }]), CATEGORY_SWATCHES[2])
  assert.equal(nextCategoryColor(CATEGORY_SWATCHES.map(color => ({ color }))), CATEGORY_SWATCHES[0])
})

test('client blocking-conflict helper mirrors allowConflict and half-open interval rules', () => {
  const events = [
    { id: 'a', title: 'A', date: '2026-12-16', start: '09:00', end: '10:00', allowConflict: false },
    { id: 'b', title: 'B', date: '2026-12-16', start: '09:30', end: '10:30', allowConflict: false },
    { id: 'c', title: 'C', date: '2026-12-16', start: '09:15', end: '09:45', allowConflict: true },
    { id: 'd', title: 'D', date: '2026-12-17', start: '09:30', end: '10:30', allowConflict: false },
  ]
  const candidate = { id: 'cand', title: '候选', date: '2026-12-16', start: '09:00', end: '10:00' }
  assert.deepEqual(blockingConflictsFor(candidate, events).map(item => item.id), ['a', 'b'])
  assert.deepEqual({ ...blockingConflictsFor(candidate, events)[0] }, {
    id: 'a', title: 'A', date: '2026-12-16', start: '09:00', end: '10:00',
  })
  assert.equal(blockingConflictsFor({ ...candidate, allowConflict: true }, events).length, 0)
  assert.deepEqual(blockingConflictsFor(candidate, events, 'a').map(item => item.id), ['b'])
  assert.equal(blockingConflictsFor(candidate, [{ ...candidate, allowConflict: false }]).length, 0)
  assert.deepEqual(blockingConflictsFor({ ...candidate, start: '10:00', end: '11:00' }, events).map(item => item.id), ['b'])
  assert.equal(blockingConflictsFor(candidate, events).some(item => item.id === 'c' || item.id === 'd'), false)
  assert.equal(blockingConflictsFor({ ...candidate, start: 'bad' }, events).length, 0)
})

test('client model catalog helpers sanitize groups, dedupe models and ignore malformed entries', () => {
  const catalog = normalizeClientModelCatalog({
    default: { provider: ' p1 ', model: ' m2 ' },
    groups: [
      {
        id: 'p1',
        name: 'Provider One',
        models: [
          { id: 'm1', name: 'Model One', description: 'Fast' },
          { id: 'm2' },
          { id: 'm1', name: 'Duplicate' },
          { id: '' },
          null,
        ],
      },
      { id: 'p2', models: [] },
      { id: 'p3', name: 'P3', models: ['bad', { id: 'm3' }] },
      null,
    ],
    failures: [
      { id: 'p4', name: 'P4', message: 'internal details' },
      { id: 'p4', name: 'Duplicate' },
      null,
    ],
  })
  assert.deepEqual(JSON.parse(JSON.stringify(catalog)), {
    default: { provider: 'p1', model: 'm2' },
    groups: [
      {
        id: 'p1',
        name: 'Provider One',
        models: [
          { id: 'm1', name: 'Model One', description: 'Fast' },
          { id: 'm2', name: 'm2' },
        ],
      },
      { id: 'p3', name: 'P3', models: [{ id: 'm3', name: 'm3' }] },
    ],
    failures: [{ id: 'p4', name: 'P4' }],
  })
  assert.deepEqual(JSON.parse(JSON.stringify(normalizeClientModelCatalog(null))), { default: null, groups: [], failures: [] })
  assert.equal(findCatalogModel(catalog, { provider: 'p3', model: 'm3' }).name, 'm3')
  assert.equal(hasModelInCatalog(catalog, { provider: 'p1', model: 'm2' }), true)
  assert.equal(hasModelInCatalog(catalog, { provider: 'p1', model: 'm3' }), false)
  assert.equal(modelDisplayName(catalog, { provider: 'p1', model: 'm1' }), 'Model One')
  assert.equal(modelDisplayName(catalog, { provider: 'gone', model: 'm9' }), 'm9')
  assert.equal(modelDisplayName(catalog, null), '')
})

test('client model option helpers round-trip selections and reject malformed input', () => {
  const selection = { provider: 'p1', model: 'm1:chat' }
  const value = encodeModelOptionValue(selection)
  assert.equal(typeof value, 'string')
  assert.deepEqual(JSON.parse(JSON.stringify(parseModelOptionValue(value))), selection)
  assert.equal(encodeModelOptionValue(null), '')
  for (const input of ['', 'not json', '{}', '["p1"]', '["p1", ""]', '[1, "m1"]', null]) {
    assert.equal(parseModelOptionValue(input), null)
  }
  assert.deepEqual(
    JSON.parse(JSON.stringify(normalizeStoredModelSelection({ provider: ' p1 ', model: ' m1 ' }))),
    { provider: 'p1', model: 'm1' },
  )
  assert.equal(normalizeStoredModelSelection({ provider: ' ', model: 'm1' }), null)
  assert.equal(normalizeStoredModelSelection('p1/m1'), null)
})

test('client reasoning helpers sanitize efforts, pick the preferred default and persist the selection', () => {
  assert.equal(DEFAULT_AI_MODEL_ID, 'deepseek-flash')
  assert.equal(DEFAULT_AI_EFFORT, 'low')
  assert.equal(normalizeClientReasoning(null), null)
  assert.equal(normalizeClientReasoning({ efforts: [] }), null)
  assert.equal(normalizeClientReasoning({ efforts: 'bad' }), null)
  assert.deepEqual(
    JSON.parse(JSON.stringify(normalizeClientReasoning({
      efforts: [
        { id: ' low ', name: ' Low ' },
        { id: 'low', name: 'Duplicate' },
        { id: '', name: 'Invalid' },
        null,
        { id: 'high', description: ' More thinking ' },
        { id: 'x'.repeat(101) },
      ],
      defaultEffort: 'missing',
    }))),
    {
      efforts: [
        { id: 'low', name: 'Low' },
        { id: 'high', name: 'high', description: 'More thinking' },
      ],
    },
  )
  assert.deepEqual(
    JSON.parse(JSON.stringify(normalizeClientReasoning({
      efforts: [{ id: 'low' }, { id: 'high' }],
      defaultEffort: ' high ',
    }))),
    { efforts: [{ id: 'low', name: 'low' }, { id: 'high', name: 'high' }], defaultEffort: 'high' },
  )

  const deepseekReasoning = {
    efforts: [
      { id: 'off', name: 'Off' },
      { id: 'low', name: 'Low' },
      { id: 'high', name: 'High' },
      { id: 'max', name: 'Max' },
    ],
    defaultEffort: 'high',
  }
  const catalog = normalizeClientModelCatalog({
    default: { provider: 'deepseek-account', model: 'deepseek-v4-pro' },
    groups: [
      {
        id: 'deepseek-account',
        name: 'DeepSeek',
        models: [
          { id: 'deepseek-v4-pro', name: 'DeepSeek-V4-Pro', reasoning: deepseekReasoning },
          { id: 'custom-flash', name: 'DeepSeek-V4.1-Flash', reasoning: deepseekReasoning },
          { id: 'plain', name: 'Plain' },
        ],
      },
    ],
    failures: [],
  })
  assert.deepEqual(
    JSON.parse(JSON.stringify(findCatalogModel(catalog, { provider: 'deepseek-account', model: 'custom-flash' }).reasoning)),
    deepseekReasoning,
  )
  assert.equal(findCatalogModel(catalog, { provider: 'deepseek-account', model: 'plain' }).reasoning, null)
  assert.deepEqual(
    JSON.parse(JSON.stringify(defaultCatalogSelection(catalog))),
    { provider: 'deepseek-account', model: 'custom-flash' },
  )
  assert.deepEqual(
    JSON.parse(JSON.stringify(defaultCatalogSelection({
      default: { provider: 'p', model: 'flash' },
      groups: [{ id: 'p', name: 'P', models: [{ id: 'flash', name: 'DeepSeek-V4.1-Flash' }] }],
    }))),
    { provider: 'p', model: 'flash' },
  )
  assert.deepEqual(
    JSON.parse(JSON.stringify(defaultCatalogSelection({
      default: { provider: 'p', model: 'm1' },
      groups: [{ id: 'p', name: 'P', models: [{ id: 'm1', name: 'M1' }] }],
    }))),
    { provider: 'p', model: 'm1' },
  )
  assert.equal(defaultCatalogSelection({ default: null, groups: [] }), null)

  const preferred = findCatalogModel(catalog, { provider: 'deepseek-account', model: 'custom-flash' })
  const plain = findCatalogModel(catalog, { provider: 'deepseek-account', model: 'plain' })
  const limited = { id: 'limited', name: 'Limited', reasoning: { efforts: [{ id: 'medium', name: 'Medium' }, { id: 'high', name: 'High' }], defaultEffort: 'high' } }
  const firstOnly = { id: 'first', name: 'First', reasoning: { efforts: [{ id: 'medium', name: 'Medium' }, { id: 'high', name: 'High' }] } }
  assert.equal(reasoningEfforts(preferred).length, 4)
  assert.deepEqual(JSON.parse(JSON.stringify(reasoningEfforts(plain))), [])
  assert.equal(resolveClientReasoningEffort(preferred, null), 'low')
  assert.equal(resolveClientReasoningEffort(preferred, 'high'), 'high')
  assert.equal(resolveClientReasoningEffort(preferred, 'unsupported'), 'low')
  assert.equal(resolveClientReasoningEffort(limited, 'low'), 'high')
  assert.equal(resolveClientReasoningEffort(limited, 'medium'), 'medium')
  assert.equal(resolveClientReasoningEffort(firstOnly, null), 'medium')
  assert.equal(resolveClientReasoningEffort(plain, 'high'), '')
  assert.equal(reasoningEffortDisplayName(preferred, 'low'), 'Low')
  assert.equal(reasoningEffortDisplayName(preferred, 'missing'), 'missing')
  assert.equal(reasoningEffortDisplayName(plain, 'low'), 'low')

  modelStorage.clear()
  assert.equal(readStoredReasoningEffort(), null)
  writeStoredReasoningEffort(' high ')
  assert.equal(modelStorage.get(AI_REASONING_STORAGE_KEY), 'high')
  assert.equal(readStoredReasoningEffort(), 'high')
  writeStoredReasoningEffort('   ')
  assert.equal(modelStorage.has(AI_REASONING_STORAGE_KEY), false)
  assert.equal(normalizeStoredReasoningEffort('x'.repeat(101)), null)
  assert.equal(normalizeStoredReasoningEffort(12), null)
})

test('client model selection persistence tolerates missing or broken storage', () => {
  modelStorage.clear()
  assert.equal(readStoredModelSelection(), null)
  writeStoredModelSelection({ provider: 'p2', model: 'm2' })
  assert.equal(modelStorage.get(AI_MODEL_STORAGE_KEY), '{"provider":"p2","model":"m2"}')
  assert.deepEqual(JSON.parse(JSON.stringify(readStoredModelSelection())), { provider: 'p2', model: 'm2' })
  modelStorage.set(AI_MODEL_STORAGE_KEY, '{broken')
  assert.equal(readStoredModelSelection(), null)
  writeStoredModelSelection(null)
  assert.equal(modelStorage.has(AI_MODEL_STORAGE_KEY), false)

  const previousWindow = modelSandbox.window
  modelSandbox.window = {
    localStorage: {
      getItem() { throw new Error('blocked') },
      setItem() { throw new Error('blocked') },
      removeItem() { throw new Error('blocked') },
    },
  }
  try {
    assert.equal(readStoredModelSelection(), null)
    assert.doesNotThrow(() => writeStoredModelSelection({ provider: 'p1', model: 'm1' }))
    assert.doesNotThrow(() => writeStoredModelSelection(null))
  } finally {
    modelSandbox.window = previousWindow
  }
})

test('client week layout preference normalizes, persists and builds all three seven-day arrangements', () => {
  assert.equal(DEFAULT_WEEK_LAYOUT, 'natural-week')
  assert.equal(normalizeWeekLayout('today-first'), 'today-first')
  assert.equal(normalizeWeekLayout('today-second'), 'today-second')
  assert.equal(normalizeWeekLayout('natural-week'), 'natural-week')
  assert.equal(normalizeWeekLayout('unknown'), 'natural-week')
  assert.equal(normalizeWeekLayout(null), 'natural-week')

  assert.deepEqual(Array.from(weekLayoutDays('2026-12-30', 'natural-week')), [
    '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
  ])
  assert.deepEqual(Array.from(weekLayoutDays('2026-12-30', 'today-first')), [
    '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05',
  ])
  assert.deepEqual(Array.from(weekLayoutDays('2026-12-30', 'today-second')), [
    '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04',
  ])
  assert.deepEqual(Array.from(weekLayoutDays('2026-12-30', 'broken')), Array.from(weekLayoutDays('2026-12-30', 'natural-week')))

  modelStorage.clear()
  assert.equal(readStoredWeekLayout(), 'natural-week')
  writeStoredWeekLayout('today-first')
  assert.equal(modelStorage.get(WEEK_LAYOUT_STORAGE_KEY), 'today-first')
  assert.equal(readStoredWeekLayout(), 'today-first')
  writeStoredWeekLayout('today-second')
  assert.equal(modelStorage.get(WEEK_LAYOUT_STORAGE_KEY), 'today-second')
  writeStoredWeekLayout('bogus')
  assert.equal(modelStorage.get(WEEK_LAYOUT_STORAGE_KEY), 'natural-week')
  modelStorage.set(WEEK_LAYOUT_STORAGE_KEY, 'broken')
  assert.equal(readStoredWeekLayout(), 'natural-week')

  const previousWindow = modelSandbox.window
  modelSandbox.window = {
    localStorage: {
      getItem() { throw new Error('blocked') },
      setItem() { throw new Error('blocked') },
      removeItem() { throw new Error('blocked') },
    },
  }
  try {
    assert.equal(readStoredWeekLayout(), 'natural-week')
    assert.doesNotThrow(() => writeStoredWeekLayout('today-second'))
  } finally {
    modelSandbox.window = previousWindow
  }
})

test('preference writes notify listeners only when browser events are available', () => {
  const previousWindow = modelSandbox.window
  const previousEvent = modelSandbox.Event
  const events = []
  modelSandbox.Event = class { constructor(type) { this.type = type } }
  modelSandbox.window = {
    localStorage: modelStorageApi,
    dispatchEvent(event) { events.push(event.type); return true },
  }
  try {
    writeStoredWeekLayout('today-second')
    writeStoredReasoningEffort('high')
    writeStoredModelSelection({ provider: 'p1', model: 'm1' })
    assert.deepEqual(Array.from(events), [PREFERENCES_EVENT, PREFERENCES_EVENT, PREFERENCES_EVENT])
  } finally {
    modelSandbox.window = previousWindow
    modelSandbox.Event = previousEvent
  }
})

test('AI quick examples remember dismissal and reveal state and tolerate broken storage', () => {
  modelStorage.clear()
  assert.equal(readStoredExamplesDismissed(), false)
  writeStoredExamplesDismissed()
  assert.equal(modelStorage.get(AI_EXAMPLES_STORAGE_KEY), '1')
  assert.equal(readStoredExamplesDismissed(), true)
  writeStoredExamplesDismissed(false)
  assert.equal(modelStorage.has(AI_EXAMPLES_STORAGE_KEY), false)
  assert.equal(readStoredExamplesDismissed(), false)
  modelStorage.set(AI_EXAMPLES_STORAGE_KEY, '0')
  assert.equal(readStoredExamplesDismissed(), false)

  const previousWindow = modelSandbox.window
  modelSandbox.window = {
    localStorage: {
      getItem() { throw new Error('blocked') },
      setItem() { throw new Error('blocked') },
      removeItem() { throw new Error('blocked') },
    },
  }
  try {
    assert.equal(readStoredExamplesDismissed(), false)
    assert.doesNotThrow(() => writeStoredExamplesDismissed())
    assert.doesNotThrow(() => writeStoredExamplesDismissed(false))
  } finally {
    modelSandbox.window = previousWindow
  }
})

test('AI quick examples reveal on empty submit, hide on use and while a plan awaits confirmation', () => {
  assert.match(source, /AI_EXAMPLES_STORAGE_KEY = 'dsh-schedule-assistant:ai-examples-dismissed'/)
  assert.match(source, /const \[examplesDismissed, setExamplesDismissed\] = useState\(\(\) => readStoredExamplesDismissed\(\)\)/)
  assert.match(source, /function writeStoredExamplesDismissed\(dismissed = true\)/)
  assert.match(source, /!examplesDismissed \? h\('div', \{ id: 'pc-ai-examples', className: 'pc-examples' \}/)
  assert.match(source, /onClick: \(\) => \{\s*setAiText\(example\)\s*setAiError\(''\)\s*setExamplesDismissed\(true\)\s*writeStoredExamplesDismissed\(\)\s*\}/)
  assert.match(source, /if \(text === ''\) \{\s*setAiError\(t\('请先描述你的安排。'\)\)\s*setExamplesDismissed\(false\)\s*writeStoredExamplesDismissed\(false\)\s*return\s*\}/)
  assert.match(source, /setExamplesDismissed\(true\)\s*writeStoredExamplesDismissed\(\)\s*aiBusyRef\.current = true/)
  assert.doesNotMatch(source, /生成后可逐项确认/)
  assert.doesNotMatch(source, /或点击一个示例/)
  assert.doesNotMatch(source, /pc-ai-hint/)
  const composerStart = source.indexOf("!aiPlan ? h('div', { className: 'pc-ai-compose' }")
  const textareaAt = source.indexOf("className: 'pc-textarea'", composerStart)
  const composerEnd = source.indexOf("aiPlan ? h('div', { className: 'pc-plan' }", composerStart)
  assert.ok(composerStart !== -1 && textareaAt > composerStart && composerEnd > textareaAt,
    'the AI composer and textarea must be hidden while a plan is awaiting confirmation')
  assert.match(source, /onClick: \(\) => \{ setAiPlan\(null\); setAiError\(''\); setWarningsExpanded\(false\) \}/)
})

test('settings page owns model and reasoning selection while AI panel submits stored preferences', () => {
  assert.match(source, /apiRequest\('models'/)
  assert.match(source, /modelCatalog\.groups\.map\(group => h\('optgroup'/)
  assert.match(source, /function ScheduleSettingsPage\(props\)/)
  assert.match(source, /id: 'pc-settings-model'/)
  assert.match(source, /id: 'pc-settings-reasoning'/)
  assert.match(source, /name: 'pc-settings-week-layout'/)
  assert.match(source, /name: 'settings\.section'/)
  assert.match(source, /id: 'schedule-assistant'/)
  assert.match(source, /weekLayoutDays\(anchorDate, weekLayout\)/)
  assert.doesNotMatch(source, /id: 'pc-ai-model'/)
  assert.doesNotMatch(source, /id: 'pc-ai-reasoning'/)
  assert.match(source, /DEFAULT_AI_EFFORT = 'low'/)
  assert.match(source, /reasoningEffort: effectiveEffort/)
  assert.match(source, /AI_REASONING_EFFORT_UNAVAILABLE: '所选思考强度不可用，请重新选择。'/)
  assert.match(source, /\.\.\.\(effectiveModel \? \{ model: effectiveModel \} : \{\}\)/)
  assert.match(source, /AI_MODEL_UNAVAILABLE: '所选模型已不可用，请重新选择模型。'/)
})
