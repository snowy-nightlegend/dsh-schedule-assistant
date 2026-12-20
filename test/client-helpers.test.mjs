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
