import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import {
  CalendarError,
  CalendarStore,
  MAX_AI_TEXT_LENGTH,
  MAX_CATEGORY_NAME_LENGTH,
  MAX_CUSTOM_CATEGORIES,
  addDaysKey,
  buildAiPrompt,
  defaultCalendarFile,
  eventsOverlap,
  findConflicts,
  findBlockingConflicts,
  isValidDateKey,
  normalizeCategoryLoose,
  normalizeCategoryInput,
  normalizeDateLoose,
  normalizeEventInput,
  normalizeTimeLoose,
  oneMonthBeforeKey,
  parseAiPlanReply,
  startOfWeekKey,
  timeToMinutes,
  weekdayNameZh,
} from '../src/core.js'
import { CalendarService, makeRoutes, makeTools } from '../index.js'

const NOW = new Date('2026-12-15T02:30:00.000Z')

function event(overrides = {}) {
  return {
    title: '项目评审',
    date: '2026-12-16',
    start: '09:00',
    end: '10:30',
    category: 'work',
    notes: '',
    ...overrides,
  }
}

async function withStore(run, options = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-schedule-assistant-'))
  try {
    let sequence = 0
    const store = new CalendarStore(join(dir, 'events.json'), {
      now: () => NOW,
      idFactory: () => `evt_test_${++sequence}`,
      ...options,
    })
    await run(store, dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

test('date, weekday and time helpers handle local calendar values', () => {
  assert.equal(isValidDateKey('2026-12-15'), true)
  assert.equal(isValidDateKey('2026-02-30'), false)
  assert.equal(isValidDateKey('2026-2-3'), false)
  assert.equal(addDaysKey('2026-12-31', 1), '2027-01-01')
  assert.equal(addDaysKey('2026-03-01', -1), '2026-02-28')
  assert.equal(startOfWeekKey('2026-12-16'), '2026-12-14')
  assert.equal(weekdayNameZh('2026-12-15', true), '周二')
  assert.equal(timeToMinutes('09:30'), 570)
  assert.equal(timeToMinutes('24:00'), 1440)
  assert.equal(timeToMinutes('24:15'), null)
  assert.equal(timeToMinutes('9:5'), null)
  assert.equal(normalizeDateLoose('2026/12/5'), '2026-12-05')
  assert.equal(normalizeDateLoose('2026年1月9日'), '2026-01-09')
  assert.equal(normalizeTimeLoose('9:05'), '09:05')
  assert.equal(normalizeTimeLoose('下午3点半'), '15:30')
  assert.equal(normalizeTimeLoose('晚上8点'), '20:00')
  assert.equal(normalizeTimeLoose('12:00'), '12:00')
  assert.equal(normalizeCategoryLoose('工作'), 'work')
  assert.equal(normalizeCategoryLoose('运动健康'), 'health')
  assert.equal(normalizeCategoryLoose('unknown'), 'other')
})

test('oneMonthBeforeKey subtracts a calendar month and clamps month-end dates', () => {
  assert.equal(oneMonthBeforeKey('2026-12-20'), '2026-11-20')
  assert.equal(oneMonthBeforeKey('2026-01-15'), '2025-12-15')
  assert.equal(oneMonthBeforeKey('2026-03-31'), '2026-02-28')
  assert.equal(oneMonthBeforeKey('2024-03-31'), '2024-02-29')
  assert.equal(oneMonthBeforeKey('2026-05-31'), '2026-04-30')
  assert.equal(oneMonthBeforeKey('2026-12-31'), '2026-11-30')
  assert.equal(oneMonthBeforeKey('1970-01-31'), '1970-01-01')
  assert.throws(
    () => oneMonthBeforeKey('2026-02-30'),
    error => error instanceof CalendarError && error.code === 'VALIDATION',
  )
})

test('normalizeEventInput validates and normalizes events', () => {
  assert.deepEqual(normalizeEventInput({
    title: '  晨会  ',
    date: '2026-12-16',
    start: '9:00',
    end: '24:00',
    category: 'work',
    notes: '  准备周报  ',
  }), {
    title: '晨会',
    date: '2026-12-16',
    start: '09:00',
    end: '24:00',
    category: 'work',
    notes: '准备周报',
    allowConflict: false,
  })
  assert.equal(normalizeEventInput(event({ category: 'not-a-category' })).category, 'other')
  for (const bad of [
    event({ title: '   ' }),
    event({ title: 'x'.repeat(101) }),
    event({ date: '2026-02-30' }),
    event({ start: '10:00', end: '10:00' }),
    event({ start: '11:00', end: '10:00' }),
    event({ start: '24:00', end: '24:00' }),
    event({ start: '25:00' }),
    event({ notes: 'x'.repeat(1001) }),
  ]) {
    assert.throws(() => normalizeEventInput(bad), error => error instanceof CalendarError && error.code === 'VALIDATION')
  }
})

test('normalizeCategoryInput validates custom category names and hex colors', () => {
  assert.deepEqual(
    normalizeCategoryInput({ name: '  读书   计划 ', color: '#AbC' }),
    { name: '读书 计划', color: '#aabbcc' },
  )
  assert.equal(normalizeCategoryInput({ name: 'Reading', color: ' #8E4EC6 ' }).color, '#8e4ec6')
  for (const bad of [
    null,
    {},
    { name: '   ', color: '#112233' },
    { name: 'x'.repeat(MAX_CATEGORY_NAME_LENGTH + 1), color: '#112233' },
    { name: '工作', color: '#112233' },
    { name: 'WORK', color: '#112233' },
    { name: 'Other', color: '#112233' },
    { name: '阅读', color: 'red' },
    { name: '阅读', color: '#12345' },
  ]) {
    assert.throws(
      () => normalizeCategoryInput(bad),
      error => error instanceof CalendarError && error.code === 'VALIDATION',
      JSON.stringify(bad),
    )
  }
  assert.throws(
    () => normalizeCategoryInput(
      { name: '阅读', color: '#112233' },
      [{ id: 'cat_1', name: '阅读', color: '#000000' }],
    ),
    error => error instanceof CalendarError && error.code === 'VALIDATION',
  )
})

test('custom category ids are accepted by event validation only when the category exists', () => {
  const categories = [{ id: 'cat_read', name: '阅读', color: '#8e4ec6' }]
  assert.equal(normalizeEventInput(event({ category: 'cat_read' }), categories).category, 'cat_read')
  assert.equal(normalizeEventInput(event({ category: 'cat_missing' }), categories).category, 'other')
  assert.equal(normalizeEventInput(event({ category: 'cat_read' })).category, 'other')
  assert.equal(normalizeCategoryLoose('阅读', categories), 'cat_read')
  assert.equal(normalizeCategoryLoose('CAT_READ', categories), 'cat_read')
  assert.equal(normalizeCategoryLoose('cat_read', categories), 'cat_read')
  assert.equal(normalizeCategoryLoose('运动', categories), 'health')
})

test('all-day and workday quick time presets are valid full-day events', () => {
  const allDay = normalizeEventInput({ title: '全天安排', date: '2026-12-16', start: '00:00', end: '24:00', category: 'work' })
  assert.equal(allDay.start, '00:00')
  assert.equal(allDay.end, '24:00')
  assert.equal(timeToMinutes(allDay.end) - timeToMinutes(allDay.start), 1440)
  const workHours = normalizeEventInput({ title: '工作时间', date: '2026-12-16', start: '09:00', end: '17:00', category: 'work' })
  assert.equal(workHours.start, '09:00')
  assert.equal(workHours.end, '17:00')
  assert.equal(timeToMinutes(workHours.end) - timeToMinutes(workHours.start), 480)
  assert.throws(
    () => normalizeEventInput({ title: '空全天', date: '2026-12-16', start: '00:00', end: '00:00' }),
    error => error instanceof CalendarError && error.code === 'VALIDATION',
  )
})

test('conflict detection uses half-open intervals on the same date', () => {
  const first = event({ id: 'a', start: '09:00', end: '10:00' })
  const second = event({ id: 'b', start: '09:30', end: '11:00', title: '写周报' })
  const adjacent = event({ id: 'c', start: '10:00', end: '11:00', title: '紧邻' })
  const otherDay = event({ id: 'd', date: '2026-12-17', start: '09:00', end: '10:00' })
  assert.equal(eventsOverlap(first, second), true)
  assert.equal(eventsOverlap(first, adjacent), false)
  assert.equal(eventsOverlap(first, otherDay), false)
  assert.deepEqual(findConflicts(first, [first, second, adjacent, otherDay]).map(item => item.id), ['b'])
  assert.deepEqual(findConflicts(first, [first, second], 'a').map(item => item.id), ['b'])
})

test('allowConflict marks permitted overlaps and only blocking conflicts need confirmation', () => {
  const candidate = event({ id: 'a', start: '09:00', end: '10:00' })
  const blocking = event({ id: 'b', start: '09:30', end: '11:00', title: '写周报' })
  const allowed = event({ id: 'c', start: '09:15', end: '09:45', title: '允许旁听', allowConflict: true })

  assert.equal(normalizeEventInput(event()).allowConflict, false)
  assert.equal(normalizeEventInput(event({ allowConflict: true })).allowConflict, true)
  assert.equal(normalizeEventInput(event({ allowConflict: null })).allowConflict, false)
  assert.throws(
    () => normalizeEventInput(event({ allowConflict: 'yes' })),
    error => error instanceof CalendarError && error.code === 'VALIDATION',
  )

  const all = findConflicts(candidate, [candidate, blocking, allowed])
  assert.equal(all.length, 2)
  assert.equal(all.find(item => item.id === 'b').allowConflict, false)
  assert.equal(all.find(item => item.id === 'c').allowConflict, true)
  assert.deepEqual(findBlockingConflicts(candidate, [candidate, blocking, allowed]).map(item => item.id), ['b'])
  assert.deepEqual(findBlockingConflicts({ ...candidate, allowConflict: true }, [candidate, blocking, allowed]), [])
  assert.deepEqual(findBlockingConflicts(candidate, [candidate, allowed]), [])
  assert.deepEqual(findBlockingConflicts(candidate, [candidate, blocking], 'a').map(item => item.id), ['b'])
})

test('store persists CRUD atomically and keeps a corrupt file untouched', async () => {
  await withStore(async (store, dir) => {
    const created = await store.create(event(), { source: 'manual' })
    assert.equal(created.id, 'evt_test_1')
    assert.equal(created.source, 'manual')
    assert.equal(created.createdAt, NOW.toISOString())

    const raw = JSON.parse(await readFile(join(dir, 'events.json'), 'utf8'))
    assert.equal(raw.version, 1)
    assert.equal(raw.events.length, 1)

    const reloaded = new CalendarStore(join(dir, 'events.json'))
    assert.equal((await reloaded.list()).length, 1)

    const updated = await store.update(created.id, { title: '项目评审（改期）', start: '10:00', end: '11:00' })
    assert.equal(updated.title, '项目评审（改期）')
    assert.equal(updated.start, '10:00')
    assert.equal(updated.createdAt, created.createdAt)
    assert.equal(updated.updatedAt, NOW.toISOString())

    await assert.rejects(store.update('missing', { title: 'x' }), error => error.code === 'NOT_FOUND' && error.status === 404)
    await assert.rejects(store.remove('missing'), error => error.code === 'NOT_FOUND')

    const removed = await store.remove(created.id)
    assert.equal(removed.id, created.id)
    assert.deepEqual(await store.list(), [])

    const file = join(dir, 'events.json')
    await writeFile(file, '{broken json', 'utf8')
    await assert.rejects(store.list(), error => error.code === 'DATA_CORRUPT')
    assert.equal(await readFile(file, 'utf8'), '{broken json')
    await assert.rejects(store.create(event()), error => error.code === 'DATA_CORRUPT')
    assert.equal(await readFile(file, 'utf8'), '{broken json')
  })
})

test('store serializes concurrent writes and createMany skips duplicates', async () => {
  await withStore(async store => {
    await Promise.all([
      store.create(event({ start: '09:00', end: '10:00', title: 'A' })),
      store.create(event({ start: '10:00', end: '11:00', title: 'B' })),
      store.create(event({ start: '11:00', end: '12:00', title: 'C' })),
    ])
    assert.deepEqual((await store.list()).map(item => item.title), ['A', 'B', 'C'])
    const result = await store.createMany([
      event({ start: '09:00', end: '10:00', title: 'A' }),
      event({ start: '13:00', end: '14:00', title: 'D' }),
      event({ start: '13:00', end: '14:00', title: 'D' }),
    ], { source: 'ai' })
    assert.equal(result.events.length, 1)
    assert.equal(result.events[0].title, 'D')
    assert.equal(result.events[0].source, 'ai')
    assert.equal(result.skipped, 2)
    assert.equal((await store.list()).length, 4)
  })
})

test('store.create rejects blocking overlaps with TIME_CONFLICT unless confirmed', async () => {
  await withStore(async (store, dir) => {
    const existing = await store.create(event({ title: '已有安排', start: '09:00', end: '10:00' }))
    const file = join(dir, 'events.json')
    const before = await readFile(file, 'utf8')
    await assert.rejects(
      store.create(event({ title: '冲突安排', start: '09:30', end: '10:30' })),
      error => {
        assert.equal(error.code, 'TIME_CONFLICT')
        assert.equal(error.status, 409)
        assert.deepEqual(error.conflicts.map(item => item.id), [existing.id])
        assert.equal(error.conflicts[0].title, '已有安排')
        assert.equal(error.conflicts[0].allowConflict, false)
        return true
      },
    )
    assert.equal(await readFile(file, 'utf8'), before)
    assert.equal((await store.list()).length, 1)
    const confirmed = await store.create(
      event({ title: '冲突安排', start: '09:30', end: '10:30' }),
      { confirmConflict: true },
    )
    assert.equal(confirmed.start, '09:30')
    assert.equal(confirmed.allowConflict, false)
    assert.equal((await store.list()).length, 2)
  })
})

test('store skips conflict confirmation when either overlapping event allows conflict', async () => {
  await withStore(async (store, dir) => {
    await store.create(event({ title: '允许冲突的旧安排', start: '09:00', end: '10:00', allowConflict: true }))
    const first = await store.create(event({ title: '新安排一', start: '09:30', end: '10:30' }))
    assert.equal(first.allowConflict, false)
    const second = await store.create(event({
      title: '允许冲突的新安排',
      start: '09:45',
      end: '10:45',
      allowConflict: true,
    }))
    assert.equal(second.allowConflict, true)
    assert.equal((await store.list()).length, 3)
    const raw = JSON.parse(await readFile(join(dir, 'events.json'), 'utf8'))
    assert.deepEqual(raw.events.map(item => item.allowConflict), [true, false, true])
  })
})

test('store.update only asks about conflicts when the time window changes', async () => {
  await withStore(async (store, dir) => {
    const a = await store.create(event({ title: 'A', start: '09:00', end: '10:00' }))
    const b = await store.create(event({ title: 'B', start: '11:00', end: '12:00' }))
    const file = join(dir, 'events.json')
    const before = await readFile(file, 'utf8')
    await assert.rejects(
      store.update(b.id, { start: '09:30', end: '10:30' }),
      error => error.code === 'TIME_CONFLICT' && error.conflicts[0].id === a.id,
    )
    assert.equal(await readFile(file, 'utf8'), before)
    assert.equal((await store.list()).find(item => item.id === b.id).start, '11:00')
    const moved = await store.update(b.id, { start: '09:30', end: '10:30' }, { confirmConflict: true })
    assert.equal(moved.start, '09:30')
    const notesOnly = await store.update(b.id, { notes: '只改备注不再询问' })
    assert.equal(notesOnly.notes, '只改备注不再询问')
    await assert.rejects(store.update(b.id, { start: '09:45' }), error => error.code === 'TIME_CONFLICT')
    const allowed = await store.update(b.id, { allowConflict: true })
    assert.equal(allowed.allowConflict, true)
    const movedAgain = await store.update(b.id, { start: '09:45' })
    assert.equal(movedAgain.start, '09:45')
    assert.equal((await store.update(a.id, { allowConflict: true })).allowConflict, true)
  })
})

test('store.createMany reports blocking conflicts before writing and accepts confirmConflict', async () => {
  await withStore(async (store, dir) => {
    const existing = await store.create(event({ title: '已有', start: '09:00', end: '10:00' }))
    const candidates = [
      event({ title: '已有', start: '09:00', end: '10:00' }),
      event({ title: '冲突一', start: '09:30', end: '10:00' }),
      event({ title: '冲突二', start: '09:45', end: '10:30' }),
      event({ title: '下午', start: '14:00', end: '15:00', allowConflict: true }),
    ]
    const file = join(dir, 'events.json')
    const before = await readFile(file, 'utf8')
    await assert.rejects(store.createMany(candidates), error => {
      assert.equal(error.code, 'TIME_CONFLICT')
      assert.deepEqual(error.conflicts.map(item => item.id), [existing.id])
      return true
    })
    assert.equal(await readFile(file, 'utf8'), before)
    assert.equal((await store.list()).length, 1)
    const result = await store.createMany(candidates, { confirmConflict: true })
    assert.equal(result.skipped, 1)
    assert.equal(result.events.length, 3)
    assert.equal(result.events[2].allowConflict, true)
    assert.equal((await store.list()).length, 4)
  })
})

test('store removeBefore deletes only dates strictly before the cutoff in one atomic pass', async () => {
  await withStore(async (store, dir) => {
    await store.create(event({ title: '旧日程一', date: '2026-11-18' }), { source: 'manual' })
    await store.create(event({ title: '旧日程二', date: '2026-11-19', category: 'study' }), { source: 'ai' })
    await store.create(event({
      title: '截止日当天保留',
      date: '2026-11-20',
      start: '11:00',
      end: '12:00',
      category: 'health',
      notes: '不能误删',
    }), { source: 'agent' })
    await store.create(event({ title: '更晚的日程', date: '2026-12-25' }), { source: 'manual' })

    const before = await store.list()
    const result = await store.removeBefore('2026-11-20')
    assert.equal(result.deleted, 2)
    assert.deepEqual(result.events.map(item => item.title), ['旧日程一', '旧日程二'])
    assert.deepEqual(await store.list(), before.filter(item => item.date >= '2026-11-20'))

    const raw = JSON.parse(await readFile(join(dir, 'events.json'), 'utf8'))
    assert.equal(raw.version, 1)
    assert.deepEqual(raw.events.map(item => item.date), ['2026-11-20', '2026-12-25'])
    assert.equal(raw.events[0].source, 'agent')
    assert.equal(raw.events[0].notes, '不能误删')

    const again = await store.removeBefore('2026-11-20')
    assert.equal(again.deleted, 0)
    assert.equal((await store.list()).length, 2)
    await assert.rejects(store.removeBefore('2026-11-31'), error => error.code === 'VALIDATION')

    await writeFile(join(dir, 'events.json'), '{broken', 'utf8')
    await assert.rejects(store.removeBefore('2026-12-01'), error => error.code === 'DATA_CORRUPT')
    assert.equal(await readFile(join(dir, 'events.json'), 'utf8'), '{broken')
  })
})

test('store persists custom categories and lets events reference them across reloads', async () => {
  let categorySequence = 0
  await withStore(async (store, dir) => {
    const category = await store.createCategory({ name: '阅读', color: '#8E4EC6' })
    assert.equal(category.id, 'cat_test_1')
    assert.equal(category.name, '阅读')
    assert.equal(category.color, '#8e4ec6')
    assert.equal(category.createdAt, NOW.toISOString())

    const created = await store.create(event({ category: category.id }))
    assert.equal(created.category, 'cat_test_1')
    const file = join(dir, 'events.json')
    const raw = JSON.parse(await readFile(file, 'utf8'))
    assert.equal(raw.version, 1)
    assert.equal(raw.categories.length, 1)
    assert.equal(raw.categories[0].name, '阅读')
    assert.equal(raw.events[0].category, 'cat_test_1')

    const reloaded = new CalendarStore(file)
    const snapshot = await reloaded.snapshot()
    assert.equal(snapshot.categories[0].id, 'cat_test_1')
    assert.equal(snapshot.events[0].category, 'cat_test_1')
    assert.deepEqual(await reloaded.listCategories(), snapshot.categories)
    await reloaded.update(snapshot.events[0].id, { category: 'study' })
    assert.equal((await reloaded.snapshot()).events[0].category, 'study')
    await reloaded.update(snapshot.events[0].id, { category: 'cat_test_1' })
    assert.equal((await reloaded.snapshot()).events[0].category, 'cat_test_1')
    await reloaded.createMany([event({ title: '批量阅读', category: 'cat_test_1' })], { confirmConflict: true })
    assert.equal((await reloaded.snapshot()).events.find(item => item.title === '批量阅读').category, 'cat_test_1')
    const unknown = await reloaded.create(event({ title: '未知分类', date: '2026-12-17', category: 'cat_missing' }))
    assert.equal(unknown.category, 'other')

    await assert.rejects(store.createCategory({ name: '阅读', color: '#123456' }), error => error.code === 'VALIDATION')
    await assert.rejects(store.createCategory({ name: '新分类', color: 'not-a-color' }), error => error.code === 'VALIDATION')
  }, { categoryIdFactory: () => `cat_test_${++categorySequence}` })
})

test('v1.0.2 handles old files without categories and refuses corrupt category data untouched', async () => {
  await withStore(async (store, dir) => {
    const file = join(dir, 'events.json')
    await writeFile(file, JSON.stringify({ version: 1, events: [event()] }), 'utf8')
    const snapshot = await store.snapshot()
    assert.deepEqual(snapshot.categories, [])
    assert.equal(snapshot.events.length, 1)
    assert.equal(snapshot.events[0].allowConflict, false)
    const created = await store.createCategory({ name: '阅读', color: '#8e4ec6' })
    assert.equal(created.name, '阅读')
    assert.equal(JSON.parse(await readFile(file, 'utf8')).events.length, 1)

    await writeFile(file, JSON.stringify({
      version: 1,
      categories: [{ id: 'cat_bad', name: '阅读', color: 'red' }],
      events: [],
    }), 'utf8')
    const bad = await readFile(file, 'utf8')
    await assert.rejects(store.snapshot(), error => error.code === 'DATA_CORRUPT')
    await assert.rejects(store.createCategory({ name: 'x', color: '#112233' }), error => error.code === 'DATA_CORRUPT')
    assert.equal(await readFile(file, 'utf8'), bad)

    await writeFile(file, JSON.stringify({ version: 1, categories: 'nope', events: [] }), 'utf8')
    await assert.rejects(store.snapshot(), error => error.code === 'DATA_CORRUPT')
  })
})

test('concurrent category creation with the same name admits one category only', async () => {
  await withStore(async store => {
    const results = await Promise.allSettled([
      store.createCategory({ name: '阅读', color: '#8e4ec6' }),
      store.createCategory({ name: '阅读', color: '#0091ff' }),
    ])
    assert.equal(results.filter(item => item.status === 'fulfilled').length, 1)
    const rejected = results.find(item => item.status === 'rejected')
    assert.equal(rejected.reason.code, 'VALIDATION')
    assert.equal((await store.listCategories()).length, 1)
  })
})

test('custom category count is capped', async () => {
  await withStore(async (store, dir) => {
    const categories = Array.from({ length: MAX_CUSTOM_CATEGORIES }, (_, index) => ({
      id: `cat_limit_${index}`,
      name: `分类${index}`,
      color: '#8e4ec6',
      createdAt: NOW.toISOString(),
    }))
    await writeFile(join(dir, 'events.json'), JSON.stringify({ version: 1, categories, events: [] }), 'utf8')
    assert.equal((await store.listCategories()).length, MAX_CUSTOM_CATEGORIES)
    await assert.rejects(
      store.createCategory({ name: '再一个', color: '#8e4ec6' }),
      error => error.code === 'VALIDATION',
    )
  })
})

test('v1.0.1 reads a v1.0.0 events.json directly and cleanup leaves unaffected records intact', async () => {
  await withStore(async (store, dir) => {
    const legacyEvents = [
      event({
        id: 'evt_v100_old_sep',
        title: '九月旧日程',
        date: '2026-09-10',
        source: 'ai',
        createdAt: '2026-09-01T08:00:00.000Z',
        updatedAt: '2026-09-01T08:00:00.000Z',
      }),
      event({
        id: 'evt_v100_old_boundary_minus_one',
        title: '截止日前一天',
        date: '2026-11-19',
        category: 'life',
        notes: '旧版本写入的备注',
        source: 'agent',
        createdAt: '2026-11-01T08:00:00.000Z',
        updatedAt: '2026-11-02T08:00:00.000Z',
      }),
      event({
        id: 'evt_v100_keep_boundary',
        title: '截止日当天',
        date: '2026-11-20',
        start: '00:00',
        end: '24:00',
        category: 'study',
        notes: '保留原始字段',
        source: 'manual',
        createdAt: '2026-11-10T08:00:00.000Z',
        updatedAt: '2026-11-11T08:00:00.000Z',
      }),
      event({
        id: 'evt_v100_keep_future',
        title: '十二月安排',
        date: '2026-12-25',
        category: 'work',
        notes: '照常营业',
        source: 'ai',
        createdAt: '2026-12-01T08:00:00.000Z',
        updatedAt: '2026-12-01T08:00:00.000Z',
      }),
    ]
    await writeFile(
      join(dir, 'events.json'),
      `${JSON.stringify({ version: 1, events: legacyEvents }, null, 2)}\n`,
      'utf8',
    )

    const normalizedLegacy = legacyEvents.map(item => ({ ...item, allowConflict: false }))
    assert.deepEqual(await store.list(), normalizedLegacy)
    const service = new CalendarService(store, { now: () => NOW })
    const result = await service.cleanupOld('2026-12-20')
    assert.deepEqual(result, { deleted: 2, cutoff: '2026-11-20', today: '2026-12-20' })

    const remaining = await store.list()
    assert.deepEqual(remaining, normalizedLegacy.slice(2))
    const raw = JSON.parse(await readFile(join(dir, 'events.json'), 'utf8'))
    assert.equal(raw.version, 1)
    assert.deepEqual(raw.events, normalizedLegacy.slice(2))
  })
})

test('CalendarService.cleanupOld derives the cutoff from today, validates input and deletes only old events', async () => {
  await withStore(async (store, dir) => {
    const service = new CalendarService(store, { now: () => new Date(2026, 11, 15, 12, 0, 0) })
    await store.create(event({ title: '默认截止日前', date: '2026-11-14' }))
    await store.create(event({ title: '默认截止日当天', date: '2026-11-15' }))
    await store.create(event({ title: '最近安排', date: '2026-12-15' }))
    const fromNow = await service.cleanupOld()
    assert.deepEqual(fromNow, { deleted: 1, cutoff: '2026-11-15', today: '2026-12-15' })
    assert.deepEqual((await store.list()).map(item => item.title), ['默认截止日当天', '最近安排'])

    await store.create(event({ title: '显式日期前旧项', date: '2026-11-19' }))
    await store.create(event({ title: '显式日期边界项', date: '2026-11-20' }))
    const explicit = await service.cleanupOld('2026-12-20')
    assert.deepEqual(explicit, { deleted: 2, cutoff: '2026-11-20', today: '2026-12-20' })
    assert.deepEqual((await store.list()).map(item => item.title), ['显式日期边界项', '最近安排'])
    await assert.rejects(service.cleanupOld('2026-02-30'), error => error.code === 'VALIDATION')
    await assert.rejects(service.cleanupOld(123), error => error.code === 'VALIDATION')
  })
})

test('parseAiPlanReply tolerates fences, repairs normalized fields, and reports invalid items', () => {
  const reply = [
    'Here is the plan:',
    '```json',
    JSON.stringify({
      summary: ' 明天两项安排 ',
      events: [
        { title: '项目评审', date: '2026/12/16', start: '上午9:00', end: '10:30', category: '工作', notes: '' },
        { title: '写周报', date: '2026-12-16', start: '14:00', end: '15:00', category: 'study', notes: '整理本周进度' },
        { title: '项目评审', date: '2026-12-16', start: '09:00', end: '10:30', category: 'work' },
        { title: '', date: '2026-12-16', start: '16:00', end: '17:00' },
        { title: '坏时间', date: '2026-12-16', start: '18:00', end: '17:00' },
      ],
      warnings: ['其中一项时间不明确'],
    }),
    '```',
  ].join('\n')
  const plan = parseAiPlanReply(reply)
  assert.equal(plan.summary, '明天两项安排')
  assert.equal(plan.events.length, 2)
  assert.deepEqual(plan.events[0], {
    title: '项目评审',
    date: '2026-12-16',
    start: '09:00',
    end: '10:30',
    category: 'work',
    notes: '',
    allowConflict: false,
  })
  assert.equal(plan.events[1].notes, '整理本周进度')
  assert.equal(plan.warnings[0], '其中一项时间不明确')
  assert.ok(plan.warnings.some(item => item.includes('第 4 条建议已忽略')))
  assert.ok(plan.warnings.some(item => item.includes('第 5 条建议已忽略')))

  const arrayPlan = parseAiPlanReply('[{"title":"午餐","date":"2026-12-16","start":"12:00","end":"13:00","category":"生活"}]')
  assert.equal(arrayPlan.events.length, 1)
  assert.equal(arrayPlan.events[0].category, 'life')

  assert.throws(() => parseAiPlanReply('not json'), error => error instanceof CalendarError && error.code === 'AI_BAD_JSON')
  assert.throws(() => parseAiPlanReply('{"summary":"x"}'), error => error.code === 'AI_BAD_JSON')
})

test('buildAiPrompt includes today, reference date, date table, existing events and user text', () => {
  const prompt = buildAiPrompt({
    text: '明天上午9点评审',
    today: '2026-12-15',
    referenceDate: '2026-12-16',
    nowText: '2026/12/15 10:30:00',
    timezone: 'Asia/Shanghai',
    offsetMinutes: -480,
    events: [event({ title: '健身', date: '2026-12-16', start: '19:00', end: '20:00', category: 'health' })],
  })
  assert.match(prompt.system, /只输出一个 JSON 对象/)
  assert.match(prompt.system, /24:00/)
  assert.match(prompt.user, /今天：2026-12-15 周二/)
  assert.match(prompt.user, /所选参考日：2026-12-16 周三/)
  assert.match(prompt.user, /2026-12-16 周三 所选参考日/)
  assert.match(prompt.user, /2026-12-16 19:00-20:00 \[health\] 健身/)
  assert.match(prompt.user, /UTC\+08:00/)
  assert.match(prompt.user, /明天上午9点评审/)
})

test('custom categories flow through the AI prompt, parser and aiPlan service', async () => {
  await withStore(async store => {
    const category = await store.createCategory({ name: '阅读', color: '#8e4ec6' })
    await store.create(event({ title: '看书', category: category.id }))
    const categories = await store.listCategories()
    const prompt = buildAiPrompt({
      text: '明天早上读书',
      today: '2026-12-15',
      referenceDate: '2026-12-16',
      events: await store.list(),
      categories,
    })
    assert.match(prompt.system, new RegExp(category.id))
    assert.match(prompt.system, /阅读/)
    assert.match(prompt.user, /\[阅读\] 看书/)

    const parsed = parseAiPlanReply(JSON.stringify({
      summary: '晨读',
      events: [{ title: '晨读', date: '2026-12-16', start: '08:00', end: '09:00', category: '阅读', notes: '' }],
      warnings: [],
    }), categories)
    assert.equal(parsed.events[0].category, category.id)

    const llm = fakeLlm(jsonReply({
      summary: '晨读安排',
      events: [{ title: '晨读', date: '2026-12-16', start: '08:00', end: '09:00', category: '阅读', notes: '' }],
      warnings: [],
    }))
    const service = new CalendarService(store, {
      getLlm: () => llm,
      getDefaultModel: () => ({ currentSelection: () => ({ provider: 'fake', model: 'fake-1' }) }),
      now: () => NOW,
    })
    const plan = await service.aiPlan({ text: '明早八点晨读', today: '2026-12-15', referenceDate: '2026-12-16' })
    assert.equal(plan.events[0].category, category.id)
    assert.match(llm.calls[0].options.system, /阅读/)
    const listed = await service.list()
    assert.equal(listed.categories[0].id, category.id)
  })
})

function jsonReply(value) {
  return JSON.stringify(value)
}

function fakeLlm(reply) {
  const calls = []
  const llm = {
    calls,
    async prepareCall(config, signal) {
      return {
        config: { ...config },
        async *stream(options) {
          calls.push({ config, options })
          const text = typeof reply === 'function' ? reply(options) : reply
          yield { type: 'text-delta', index: 0, text }
          yield { type: 'finish', reason: { kind: 'stop' } }
        },
      }
    },
  }
  return llm
}

test('CalendarService.aiPlan calls the default model, parses and flags conflicts', async () => {
  await withStore(async store => {
    await store.create(event({ title: '已有评审', start: '09:30', end: '10:30' }), { source: 'manual' })
    const reply = jsonReply({
      summary: '明天上午两项安排',
      events: [
        { title: '评审', date: '2026-12-16', start: '09:00', end: '10:00', category: 'work', notes: '' },
        { title: '写周报', date: '2026-12-16', start: '09:30', end: '11:00', category: 'work', notes: '' },
      ],
      warnings: ['请确认会议时长'],
    })
    const llm = fakeLlm(reply)
    const service = new CalendarService(store, {
      getLlm: () => llm,
      getDefaultModel: () => ({ currentSelection: () => ({ provider: 'fake', model: 'fake-1' }) }),
      now: () => NOW,
    })
    const plan = await service.aiPlan({
      text: '明天上午9点项目评审，9点半写周报',
      today: '2026-12-15',
      referenceDate: '2026-12-16',
      nowText: '2026-12-15 10:30',
      timezone: 'Asia/Shanghai',
      offsetMinutes: -480,
    })
    assert.equal(plan.summary, '明天上午两项安排')
    assert.equal(plan.meta.provider, 'fake')
    assert.equal(plan.meta.model, 'fake-1')
    assert.equal(plan.events.length, 2)
    assert.equal(plan.events[0].conflicts.length, 1)
    assert.equal(plan.events[0].conflicts[0].title, '已有评审')
    assert.equal(plan.events[1].conflicts.length, 1)
    assert.ok(plan.warnings.some(item => item.includes('已有评审')))
    assert.ok(plan.warnings.some(item => item.includes('时间重叠')))
    assert.ok(plan.warnings.includes('请确认会议时长'))
    assert.equal(llm.calls.length, 1)
    assert.equal(llm.calls[0].config.provider, 'fake')
    assert.equal(llm.calls[0].config.model, 'fake-1')
    assert.equal(llm.calls[0].options.messages[0].role, 'user')
    assert.match(llm.calls[0].options.system, /日程规划助手/)
    assert.equal((await store.list()).length, 1, 'AI planning must not write events')

    const duplicateService = new CalendarService(store, {
      getLlm: () => fakeLlm(jsonReply({
        summary: '重复项',
        events: [{ title: '已有评审', date: '2026-12-16', start: '09:30', end: '10:30', category: 'work', notes: '' }],
        warnings: [],
      })),
      getDefaultModel: () => ({ currentSelection: () => ({ provider: 'fake', model: 'fake-1' }) }),
      now: () => NOW,
    })
    const duplicatePlan = await duplicateService.aiPlan({ text: '明天九点半已有评审', today: '2026-12-15', referenceDate: '2026-12-16' })
    assert.equal(duplicatePlan.events[0].duplicate, true)
    assert.deepEqual(duplicatePlan.events[0].conflicts, [])
    assert.ok(duplicatePlan.warnings.some(item => item.includes('完全相同')))
  })
})

test('aiPlan ignores overlaps with allowConflict events and marks them in the prompt', async () => {
  await withStore(async store => {
    await store.create(event({ title: '弹性答疑', start: '09:30', end: '10:30', allowConflict: true }), { source: 'manual' })
    const llm = fakeLlm(jsonReply({
      summary: '晨会',
      events: [{ title: '晨会', date: '2026-12-16', start: '09:00', end: '10:00', category: 'work', notes: '' }],
      warnings: [],
    }))
    const service = new CalendarService(store, {
      getLlm: () => llm,
      getDefaultModel: () => ({ currentSelection: () => ({ provider: 'fake', model: 'fake-1' }) }),
      now: () => NOW,
    })
    const plan = await service.aiPlan({ text: '明早九点晨会', today: '2026-12-15', referenceDate: '2026-12-16' })
    assert.equal(plan.events[0].conflicts.length, 0)
    assert.equal(plan.warnings.some(item => item.includes('时间重叠')), false)
    assert.match(llm.calls[0].options.system, /允许时间冲突/)
    assert.match(llm.calls[0].options.messages[0].content[0].text, /〔允许时间冲突〕/)
  })
})

test('CalendarService.aiPlan falls back to the first registered model and surfaces failures', async () => {
  await withStore(async store => {
    const llm = {
      prepareCall: undefined,
      async listProviders() { return [{ id: 'p1', name: 'Provider' }] },
      async listModels(provider) { return [{ provider, id: 'fallback-model' }] },
      async *stream(options) {
        assert.equal(options.provider, 'p1')
        assert.equal(options.model, 'fallback-model')
        yield { type: 'text-delta', index: 0, text: jsonReply({ summary: '好', events: [{ title: '午餐', date: '2026-12-16', start: '12:00', end: '13:00' }], warnings: [] }) }
        yield { type: 'finish', reason: { kind: 'stop' } }
      },
    }
    const service = new CalendarService(store, { getLlm: () => llm, getDefaultModel: () => undefined, now: () => NOW })
    const plan = await service.aiPlan({ text: '明天中午十二点午餐', today: '2026-12-15', referenceDate: '2026-12-15' })
    assert.equal(plan.meta.model, 'fallback-model')
    assert.equal(plan.events.length, 1)

    const noModel = new CalendarService(store, { getLlm: () => undefined, now: () => NOW })
    await assert.rejects(noModel.aiPlan({ text: 'x' }), error => error.code === 'AI_UNAVAILABLE' && error.status === 503)
    await assert.rejects(service.aiPlan({ text: '   ' }), error => error.code === 'VALIDATION')
    await assert.rejects(service.aiPlan({ text: 'x'.repeat(MAX_AI_TEXT_LENGTH + 1) }), error => error.code === 'VALIDATION')

    const errorLlm = {
      async *stream() {
        yield { type: 'finish', reason: { kind: 'error', failure: { code: 'HTTP_500', message: 'boom' } } }
      },
    }
    const broken = new CalendarService(store, { getLlm: () => errorLlm, getDefaultModel: () => ({ currentSelection: () => ({ provider: 'p', model: 'm' }) }), now: () => NOW })
    await assert.rejects(broken.aiPlan({ text: '明天开会' }), error => error.code === 'AI_REQUEST_FAILED' && error.message.includes('boom'))

    const emptyLlm = fakeLlm('{"summary":"没有结果","events":[],"warnings":["缺少时间"]}')
    const empty = new CalendarService(store, { getLlm: () => emptyLlm, getDefaultModel: () => ({ currentSelection: () => ({ provider: 'p', model: 'm' }) }), now: () => NOW })
    await assert.rejects(empty.aiPlan({ text: '安排一下' }), error => error.code === 'AI_NO_EVENTS')
  })
})

test('CalendarService.listModels prefers the host model catalog and preserves provider failures', async () => {
  await withStore(async store => {
    let catalogCalls = 0
    const service = new CalendarService(store, {
      getModelController: () => ({
        async catalog() {
          catalogCalls += 1
          return {
            default: { provider: 'p1', model: 'm2' },
            routableProviders: ['p1', 'p3'],
            groups: [
              {
                id: 'p1',
                name: 'Provider One',
                models: [
                  { id: 'm1', name: 'Model One', description: 'Fast model' },
                  { id: 'm2' },
                  { id: 'm1', name: 'Duplicate' },
                  { id: '' },
                ],
              },
              { id: 'p2', name: 'Provider Two', models: [] },
              { id: 'p3', name: 'Provider Three', models: [{ id: 'm3', name: 'Model Three' }] },
            ],
            failures: [{ id: 'p4', name: 'Provider Four', message: 'internal details' }],
          }
        },
      }),
      getLlm: () => { throw new Error('llm should not be touched when the host catalog works') },
    })
    const catalog = await service.listModels()
    assert.equal(catalogCalls, 1)
    assert.deepEqual(catalog.default, { provider: 'p1', model: 'm2' })
    assert.deepEqual(catalog.groups, [
      {
        id: 'p1',
        name: 'Provider One',
        models: [
          { id: 'm1', name: 'Model One', description: 'Fast model' },
          { id: 'm2', name: 'm2' },
        ],
      },
      { id: 'p3', name: 'Provider Three', models: [{ id: 'm3', name: 'Model Three' }] },
    ])
    assert.deepEqual(catalog.failures, [{ id: 'p4', name: 'Provider Four' }])
  })
})

test('CalendarService.listModels falls back to the provider registry when the host catalog fails', async () => {
  await withStore(async store => {
    const service = new CalendarService(store, {
      getModelController: () => ({ async catalog() { throw new Error('catalog unavailable') } }),
      getDefaultModel: () => ({ currentSelection: () => ({ provider: 'p1', model: 'm1' }) }),
      getLlm: () => ({
        async listProviders() {
          return [{ id: 'p1', name: 'P1' }, { id: 'p2', name: 'P2' }, { id: 'p3', name: 'P3' }]
        },
        async listModels(provider) {
          if (provider === 'p1') return [{ id: 'm1' }, { id: 'm1' }, 'm2', '']
          if (provider === 'p2') throw new Error('provider offline')
          return []
        },
      }),
    })
    const catalog = await service.listModels()
    assert.deepEqual(catalog.default, { provider: 'p1', model: 'm1' })
    assert.deepEqual(catalog.groups, [
      { id: 'p1', name: 'P1', models: [{ id: 'm1', name: 'm1' }, { id: 'm2', name: 'm2' }] },
    ])
    assert.deepEqual(catalog.failures, [{ id: 'p2', name: 'P2' }])

    const unavailable = new CalendarService(store, {
      getLlm: () => ({ async listProviders() { throw new Error('registry offline') } }),
    })
    await assert.rejects(unavailable.listModels(), error => error.code === 'AI_UNAVAILABLE' && error.status === 503)
    const empty = new CalendarService(store, {})
    assert.deepEqual(await empty.listModels(), { default: null, groups: [], failures: [] })
  })
})

test('aiPlan uses a selected catalog model and rejects models outside the catalog', async () => {
  await withStore(async store => {
    const llm = fakeLlm(jsonReply({
      summary: '评审安排',
      events: [{ title: '评审', date: '2026-12-16', start: '09:00', end: '10:00', category: 'work', notes: '' }],
      warnings: [],
    }))
    llm.listProviders = async () => [{ id: 'p1', name: 'P1' }, { id: 'p2', name: 'P2' }]
    llm.listModels = async provider => provider === 'p1'
      ? [{ id: 'm1', name: 'M1' }]
      : [{ id: 'm2', name: 'M2' }]
    let defaultReads = 0
    const modelController = {
      async catalog() {
        return {
          default: { provider: 'p1', model: 'm1' },
          groups: [
            { id: 'p1', name: 'P1', models: [{ id: 'm1', name: 'M1' }] },
            { id: 'p2', name: 'P2', models: [{ id: 'm2', name: 'M2' }] },
          ],
          failures: [],
        }
      },
    }
    const service = new CalendarService(store, {
      getLlm: () => llm,
      getModelController: () => modelController,
      getDefaultModel: () => {
        defaultReads += 1
        return { currentSelection: () => ({ provider: 'p1', model: 'm1' }) }
      },
      now: () => NOW,
    })
    const base = { text: '明天上午9点评审', today: '2026-12-15', referenceDate: '2026-12-16' }
    const selected = await service.aiPlan({ ...base, model: { provider: 'p2', model: 'm2' } })
    assert.deepEqual(selected.meta, { provider: 'p2', model: 'm2' })
    assert.equal(llm.calls.at(-1).config.provider, 'p2')
    assert.equal(llm.calls.at(-1).config.model, 'm2')
    assert.equal(defaultReads, 0)

    const byDefault = await service.aiPlan(base)
    assert.deepEqual(byDefault.meta, { provider: 'p1', model: 'm1' })
    assert.equal(defaultReads, 0)
    assert.equal(llm.calls.at(-1).config.provider, 'p1')

    const callCount = llm.calls.length
    for (const model of [
      { provider: 'p1', model: 'm2' },
      { provider: 'p3', model: 'm3' },
    ]) {
      await assert.rejects(
        service.aiPlan({ ...base, model }),
        error => error.code === 'AI_MODEL_UNAVAILABLE' && error.status === 400,
      )
    }
    assert.equal(llm.calls.length, callCount, 'an unavailable model must not call the provider')

    for (const model of [{ provider: 'p1' }, { model: 'm1' }, 'm1', []]) {
      await assert.rejects(service.aiPlan({ ...base, model }), error => error.code === 'VALIDATION')
    }

    const fallback = new CalendarService(store, {
      getLlm: () => llm,
      getDefaultModel: () => undefined,
      now: () => NOW,
    })
    const fallbackPlan = await fallback.aiPlan({ ...base, model: { provider: 'p2', model: 'm2' } })
    assert.deepEqual(fallbackPlan.meta, { provider: 'p2', model: 'm2' })
    await assert.rejects(
      fallback.aiPlan({ ...base, model: { provider: 'p1', model: 'missing' } }),
      error => error.code === 'AI_MODEL_UNAVAILABLE' && error.status === 400,
    )
  })
})

test('aiPlan defaults to DeepSeek-V4.1-Flash with low reasoning effort and validates selected effort', async () => {
  await withStore(async store => {
    const llm = fakeLlm(jsonReply({
      summary: '评审安排',
      events: [{ title: '评审', date: '2026-12-16', start: '09:00', end: '10:00', category: 'work', notes: '' }],
      warnings: [],
    }))
    const deepseekReasoning = {
      efforts: [
        { id: 'off', name: 'Off' },
        { id: 'low', name: 'Low' },
        { id: 'high', name: 'High' },
        { id: 'max', name: 'Max' },
      ],
      defaultEffort: 'high',
    }
    const modelController = {
      async catalog() {
        return {
          default: { provider: 'deepseek-account', model: 'deepseek-v4-pro' },
          groups: [
            {
              id: 'deepseek-account',
              name: 'DeepSeek',
              models: [
                { id: 'deepseek-v4-pro', name: 'DeepSeek-V4-Pro', reasoning: deepseekReasoning },
                { id: 'deepseek-flash', name: 'DeepSeek-V4.1-Flash', reasoning: deepseekReasoning },
                {
                  id: 'limited',
                  name: 'Limited Model',
                  reasoning: { efforts: [{ id: 'medium', name: 'Medium' }, { id: 'high', name: 'High' }], defaultEffort: 'high' },
                },
              ],
            },
            { id: 'plain', name: 'Plain', models: [{ id: 'plain-1', name: 'Plain One' }] },
          ],
          failures: [],
        }
      },
    }
    let defaultReads = 0
    const service = new CalendarService(store, {
      getLlm: () => llm,
      getModelController: () => modelController,
      getDefaultModel: () => {
        defaultReads += 1
        return { currentSelection: () => ({ provider: 'deepseek-account', model: 'deepseek-v4-pro', reasoningEffort: 'max' }) }
      },
      now: () => NOW,
    })
    const base = { text: '明天上午9点评审', today: '2026-12-15', referenceDate: '2026-12-16' }

    const catalog = await service.listModels()
    assert.deepEqual(catalog.groups[0].models[1].reasoning, deepseekReasoning)

    const byDefault = await service.aiPlan(base)
    assert.deepEqual(byDefault.meta, { provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'low' })
    assert.equal(llm.calls.at(-1).config.provider, 'deepseek-account')
    assert.equal(llm.calls.at(-1).config.model, 'deepseek-flash')
    assert.equal(llm.calls.at(-1).config.reasoningEffort, 'low')
    assert.equal(defaultReads, 0, 'catalog default model resolution must not need the host default')

    const high = await service.aiPlan({
      ...base,
      model: { provider: 'deepseek-account', model: 'deepseek-flash' },
      reasoningEffort: 'high',
    })
    assert.deepEqual(high.meta, { provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'high' })
    assert.equal(llm.calls.at(-1).config.reasoningEffort, 'high')

    const limited = await service.aiPlan({ ...base, model: { provider: 'deepseek-account', model: 'limited' } })
    assert.equal(limited.meta.reasoningEffort, 'high', 'unsupported low falls back to the model default effort')
    assert.equal(llm.calls.at(-1).config.reasoningEffort, 'high')

    const plain = await service.aiPlan({ ...base, model: { provider: 'plain', model: 'plain-1' } })
    assert.deepEqual(plain.meta, { provider: 'plain', model: 'plain-1' })
    assert.equal(Object.hasOwn(llm.calls.at(-1), 'config') && Object.hasOwn(llm.calls.at(-1).config, 'reasoningEffort'), false)

    const callCount = llm.calls.length
    await assert.rejects(
      service.aiPlan({ ...base, model: { provider: 'plain', model: 'plain-1' }, reasoningEffort: 'low' }),
      error => error.code === 'AI_REASONING_EFFORT_UNAVAILABLE' && error.status === 400,
    )
    for (const reasoningEffort of ['medium', 'ultra']) {
      await assert.rejects(
        service.aiPlan({ ...base, reasoningEffort }),
        error => error.code === 'AI_REASONING_EFFORT_UNAVAILABLE' && error.status === 400,
      )
    }
    for (const reasoningEffort of ['', '   ', 1, {}, 'x'.repeat(101)]) {
      await assert.rejects(service.aiPlan({ ...base, reasoningEffort }), error => error.code === 'VALIDATION')
    }
    assert.equal(llm.calls.length, callCount, 'an unavailable or malformed effort must not call the provider')
  })
})

test('CalendarService.aiPlan distinguishes timeout from caller cancellation', async () => {
  await withStore(async store => {
    function hangingLlm() {
      return {
        async *stream(options) {
          await new Promise((resolve, reject) => {
            const abort = () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))
            if (options.signal.aborted) abort()
            else options.signal.addEventListener('abort', abort, { once: true })
          })
          yield { type: 'finish', reason: { kind: 'stop' } }
        },
      }
    }
    const deps = {
      getLlm: hangingLlm,
      getDefaultModel: () => ({ currentSelection: () => ({ provider: 'p', model: 'm' }) }),
      now: () => NOW,
    }
    const timed = new CalendarService(store, { ...deps, aiTimeoutMs: 30 })
    await assert.rejects(timed.aiPlan({ text: '明天上午开会' }), error => error.code === 'AI_TIMEOUT' && error.status === 504)

    const caller = new AbortController()
    const patient = new CalendarService(store, { ...deps, aiTimeoutMs: 500 })
    setTimeout(() => caller.abort(), 20)
    await assert.rejects(patient.aiPlan({ text: '明天上午开会' }, caller.signal), error => error.code === 'AI_ABORTED')
  })
})

test('CalendarService.handleAction shares create/update/delete/list/createMany behavior', async () => {
  await withStore(async store => {
    const service = new CalendarService(store, { now: () => NOW })
    const created = await service.handleAction({ action: 'create', event: event() })
    assert.equal(created.event.id, 'evt_test_1')
    const updated = await service.handleAction({ action: 'update', id: created.event.id, patch: { notes: '带电脑' } })
    assert.equal(updated.event.notes, '带电脑')
    const listed = await service.handleAction({ action: 'list', from: '2026-12-16', to: '2026-12-16' })
    assert.equal(listed.count, 1)
    const batch = await service.handleAction({ action: 'createMany', events: [event(), event({ date: '2026-12-17', title: '第二天' })] })
    assert.equal(batch.count, 1)
    assert.equal(batch.skipped, 1)
    const deleted = await service.handleAction({ action: 'delete', id: created.event.id })
    assert.equal(deleted.deleted, true)
    await service.handleAction({ action: 'create', event: event({ title: '更早的日程', date: '2026-10-01' }) })
    const cleaned = await service.handleAction({ action: 'cleanupOld', today: '2027-02-15' })
    assert.deepEqual(cleaned, { deleted: 2, cutoff: '2027-01-15', today: '2027-02-15' })
    assert.equal((await store.list()).length, 0)
    await assert.rejects(service.handleAction({ action: 'unknown' }), error => error.code === 'VALIDATION')
  })
})

function fakeRequest(method, url, body, headers = {}) {
  const chunks = body === undefined ? [] : [Buffer.from(body)]
  const req = Readable.from(chunks)
  req.method = method
  req.url = url
  req.headers = headers
  return req
}

function fakeResponse() {
  return {
    status: 0,
    headers: {},
    body: '',
    writeHead(status, headers) { this.status = status; this.headers = headers },
    end(text) { this.body = text ?? '' },
  }
}

test('HTTP routes return JSON for state, mutations, method errors and malformed bodies', async () => {
  await withStore(async store => {
    const service = new CalendarService(store, { now: () => NOW })
    const [stateRoute, actionRoute] = makeRoutes(service)
    assert.equal(stateRoute.path, '/api/personal-calendar/state')
    assert.equal(actionRoute.path, '/api/personal-calendar/action')

    let res = fakeResponse()
    await stateRoute.handler(fakeRequest('GET', '/api/personal-calendar/state'), res)
    assert.equal(res.status, 200)
    assert.equal(JSON.parse(res.body).ok, true)
    assert.deepEqual(JSON.parse(res.body).events, [])
    assert.equal(res.headers['cache-control'], 'no-store')

    res = fakeResponse()
    await stateRoute.handler(fakeRequest('POST', '/api/personal-calendar/state'), res)
    assert.equal(res.status, 405)
    assert.equal(JSON.parse(res.body).ok, false)

    res = fakeResponse()
    await actionRoute.handler(fakeRequest('POST', '/api/personal-calendar/action', JSON.stringify({ action: 'create', event: event() }), { 'content-type': 'application/json' }), res)
    assert.equal(res.status, 200)
    assert.equal(JSON.parse(res.body).event.title, '项目评审')

    res = fakeResponse()
    await actionRoute.handler(fakeRequest('POST', '/api/personal-calendar/action', '{}', { 'content-type': 'text/plain' }), res)
    assert.equal(res.status, 415)

    res = fakeResponse()
    await actionRoute.handler(fakeRequest('POST', '/api/personal-calendar/action', '{bad', { 'content-type': 'application/json' }), res)
    assert.equal(res.status, 400)

    res = fakeResponse()
    await actionRoute.handler(fakeRequest('POST', '/api/personal-calendar/action', JSON.stringify({ action: 'delete', id: 'missing' }), { 'content-type': 'application/json' }), res)
    assert.equal(res.status, 404)
    assert.equal(JSON.parse(res.body).code, 'NOT_FOUND')

    res = fakeResponse()
    await actionRoute.handler(fakeRequest('POST', '/api/personal-calendar/action', JSON.stringify({ action: 'aiPlan', text: '明天开会' }), { 'content-type': 'application/json' }), res)
    assert.equal(res.status, 503)
    assert.equal(JSON.parse(res.body).code, 'AI_UNAVAILABLE')

    res = fakeResponse()
    await actionRoute.handler(fakeRequest('POST', '/api/personal-calendar/action', JSON.stringify({ action: 'cleanupOld', today: '2027-01-01' }), { 'content-type': 'application/json' }), res)
    assert.equal(res.status, 200)
    assert.deepEqual(JSON.parse(res.body), { ok: true, deleted: 0, cutoff: '2026-12-01', today: '2027-01-01' })

    res = fakeResponse()
    await actionRoute.handler(fakeRequest('POST', '/api/personal-calendar/action', JSON.stringify({ action: 'cleanupOld', today: '2027-02-15' }), { 'content-type': 'application/json' }), res)
    assert.equal(res.status, 200)
    assert.deepEqual(JSON.parse(res.body), { ok: true, deleted: 1, cutoff: '2027-01-15', today: '2027-02-15' })

    res = fakeResponse()
    await actionRoute.handler(fakeRequest('POST', '/api/personal-calendar/action', JSON.stringify({ action: 'cleanupOld', today: 'bad' }), { 'content-type': 'application/json' }), res)
    assert.equal(res.status, 400)
    assert.equal(JSON.parse(res.body).code, 'VALIDATION')
  })
})

test('HTTP models route returns the catalog, method errors and upstream failures', async () => {
  await withStore(async store => {
    const service = new CalendarService(store, {
      getModelController: () => ({
        async catalog() {
          return {
            default: { provider: 'p1', model: 'm1' },
            groups: [{ id: 'p1', name: 'P1', models: [{ id: 'm1', name: 'M1' }] }],
            failures: [],
          }
        },
      }),
      now: () => NOW,
    })
    const routes = makeRoutes(service)
    assert.deepEqual(routes.map(route => route.path), [
      '/api/personal-calendar/state',
      '/api/personal-calendar/action',
      '/api/personal-calendar/models',
    ])
    const modelsRoute = routes[2]
    let res = fakeResponse()
    await modelsRoute.handler(fakeRequest('GET', '/api/personal-calendar/models'), res)
    assert.equal(res.status, 200)
    assert.equal(res.headers['cache-control'], 'no-store')
    assert.deepEqual(JSON.parse(res.body), {
      ok: true,
      default: { provider: 'p1', model: 'm1' },
      groups: [{ id: 'p1', name: 'P1', models: [{ id: 'm1', name: 'M1' }] }],
      failures: [],
    })

    res = fakeResponse()
    await modelsRoute.handler(fakeRequest('POST', '/api/personal-calendar/models'), res)
    assert.equal(res.status, 405)
    assert.equal(JSON.parse(res.body).code, 'METHOD_NOT_ALLOWED')

    const broken = new CalendarService(store, {
      getLlm: () => ({ async listProviders() { throw new Error('registry offline') } }),
      now: () => NOW,
    })
    const [, , brokenModelsRoute] = makeRoutes(broken)
    res = fakeResponse()
    await brokenModelsRoute.handler(fakeRequest('GET', '/api/personal-calendar/models'), res)
    assert.equal(res.status, 503)
    assert.equal(JSON.parse(res.body).code, 'AI_UNAVAILABLE')
  })
})

test('HTTP conflict responses include conflicts and accept confirmConflict on retry', async () => {
  await withStore(async store => {
    const service = new CalendarService(store, { now: () => NOW })
    const [, actionRoute] = makeRoutes(service)
    const post = async body => {
      const res = fakeResponse()
      await actionRoute.handler(
        fakeRequest('POST', '/api/personal-calendar/action', JSON.stringify(body), { 'content-type': 'application/json' }),
        res,
      )
      return { status: res.status, body: JSON.parse(res.body) }
    }

    const existing = await post({ action: 'create', event: event({ title: '已有', start: '09:00', end: '10:00' }) })
    assert.equal(existing.status, 200)
    assert.equal(existing.body.event.allowConflict, false)

    const blocked = await post({ action: 'create', event: event({ title: '冲突', start: '09:30', end: '10:00' }) })
    assert.equal(blocked.status, 409)
    assert.equal(blocked.body.ok, false)
    assert.equal(blocked.body.code, 'TIME_CONFLICT')
    assert.equal(blocked.body.conflicts.length, 1)
    assert.equal(blocked.body.conflicts[0].title, '已有')
    assert.equal(blocked.body.conflicts[0].allowConflict, false)
    assert.equal((await store.list()).length, 1)

    const retried = await post({
      action: 'create',
      event: event({ title: '冲突', start: '09:30', end: '10:00' }),
      confirmConflict: true,
    })
    assert.equal(retried.status, 200)
    assert.equal(retried.body.event.title, '冲突')

    const allowed = await post({
      action: 'create',
      event: event({ title: '允许冲突', start: '09:15', end: '09:45', allowConflict: true }),
    })
    assert.equal(allowed.status, 200)
    assert.equal(allowed.body.event.allowConflict, true)

    const moved = await post({
      action: 'update',
      id: retried.body.event.id,
      patch: { start: '08:30', end: '09:15' },
    })
    assert.equal(moved.status, 409)
    assert.equal(moved.body.code, 'TIME_CONFLICT')
    assert.equal(moved.body.conflicts.length, 1)
    assert.equal(moved.body.conflicts[0].id, existing.body.event.id)

    const movedConfirmed = await post({
      action: 'update',
      id: retried.body.event.id,
      patch: { start: '08:30', end: '09:15' },
      confirmConflict: true,
    })
    assert.equal(movedConfirmed.status, 200)
    assert.equal(movedConfirmed.body.event.start, '08:30')

    const listed = await service.list()
    assert.equal(listed.events.find(item => item.id === allowed.body.event.id).allowConflict, true)
  })
})

test('calendar tools expose allowConflict and return TIME_CONFLICT until confirmed', async () => {
  await withStore(async store => {
    const service = new CalendarService(store, { now: () => NOW })
    const tools = makeTools(service)
    const create = tools.find(tool => tool.name === 'calendar_create')
    const update = tools.find(tool => tool.name === 'calendar_update')
    const applyPlan = tools.find(tool => tool.name === 'calendar_apply_plan')
    assert.ok(create.parameters.properties.allowConflict)
    assert.ok(create.parameters.properties.confirmConflict)
    assert.ok(update.parameters.properties.allowConflict)
    assert.ok(update.parameters.properties.confirmConflict)
    assert.ok(applyPlan.parameters.properties.confirmConflict)

    const first = await create.execute(event({ title: '已有', date: '2026-12-16', start: '09:00', end: '10:00' }))
    assert.equal(first.ok, true)

    const blocked = await create.execute(event({ title: '冲突', date: '2026-12-16', start: '09:30', end: '10:00' }))
    assert.equal(blocked.ok, false)
    assert.equal(blocked.code, 'TIME_CONFLICT')
    assert.equal(blocked.conflicts.length, 1)
    assert.equal(blocked.conflicts[0].id, first.event.id)

    const confirmed = await create.execute(event({
      title: '冲突', date: '2026-12-16', start: '09:30', end: '10:00', confirmConflict: true,
    }))
    assert.equal(confirmed.ok, true)

    const allowed = await create.execute(event({
      title: '允许', date: '2026-12-16', start: '09:15', end: '09:45', allowConflict: true,
    }))
    assert.equal(allowed.ok, true)
    assert.equal(allowed.event.allowConflict, true)

    const batchBlocked = await applyPlan.execute({
      events: [event({ title: '批量冲突', date: '2026-12-16', start: '08:30', end: '09:15' })],
    })
    assert.equal(batchBlocked.ok, false)
    assert.equal(batchBlocked.code, 'TIME_CONFLICT')
    assert.ok(batchBlocked.conflicts.some(item => item.id === first.event.id))
    const batchConfirmed = await applyPlan.execute({
      events: [event({ title: '批量冲突', date: '2026-12-16', start: '08:30', end: '09:15' })],
      confirmConflict: true,
    })
    assert.equal(batchConfirmed.ok, true)

    const afternoon = await create.execute(event({
      title: '下午', date: '2026-12-16', start: '13:00', end: '14:00',
    }))
    assert.equal(afternoon.ok, true)
    const updateBlocked = await update.execute({ id: first.event.id, start: '13:30', end: '14:30' })
    assert.equal(updateBlocked.ok, false)
    assert.equal(updateBlocked.code, 'TIME_CONFLICT')
    assert.ok(updateBlocked.conflicts.some(item => item.id === afternoon.event.id))
    const updateConfirmed = await update.execute({
      id: first.event.id, start: '13:30', end: '14:30', confirmConflict: true,
    })
    assert.equal(updateConfirmed.ok, true)
    assert.equal(updateConfirmed.event.start, '13:30')
    const allowUpdate = await update.execute({ id: first.event.id, allowConflict: true })
    assert.equal(allowUpdate.ok, true)
    assert.equal(allowUpdate.event.allowConflict, true)
  })
})

test('agent tools use the shared service and return structured failures', async () => {
  await withStore(async store => {
    const service = new CalendarService(store, { now: () => NOW })
    const tools = makeTools(service)
    assert.deepEqual(tools.map(tool => tool.name), [
      'calendar_list',
      'calendar_create',
      'calendar_update',
      'calendar_delete',
      'calendar_ai_plan',
      'calendar_apply_plan',
      'calendar_create_category',
    ])
    for (const tool of tools) {
      assert.equal(typeof tool.execute, 'function')
      assert.equal(typeof tool.output.render, 'function')
      assert.equal(tool.parameters.type, 'object')
      assert.equal(tool.parameters.additionalProperties, false)
    }
    const create = tools.find(tool => tool.name === 'calendar_create')
    const created = await create.execute({ ...event(), date: '2026-12-16', start: '09:00', end: '10:00' })
    assert.equal(created.ok, true)
    assert.equal(created.event.source, 'agent')

    const badCreate = await create.execute({ title: '', date: 'bad', start: '10:00', end: '09:00' })
    assert.equal(badCreate.ok, false)
    assert.equal(badCreate.code, 'VALIDATION')

    const list = tools.find(tool => tool.name === 'calendar_list')
    const listed = await list.execute({ from: '2026-12-16', to: '2026-12-16' })
    assert.equal(listed.count, 1)

    const update = tools.find(tool => tool.name === 'calendar_update')
    const updated = await update.execute({ id: created.event.id, start: '09:30' })
    assert.equal(updated.ok, true)
    assert.equal(updated.event.start, '09:30')
    const emptyUpdate = await update.execute({ id: created.event.id })
    assert.equal(emptyUpdate.ok, false)

    const remove = tools.find(tool => tool.name === 'calendar_delete')
    const removed = await remove.execute({ id: created.event.id })
    assert.equal(removed.ok, true)
    assert.equal((await store.list()).length, 0)

    const applyPlan = tools.find(tool => tool.name === 'calendar_apply_plan')
    const applied = await applyPlan.execute({ events: [event(), event()] })
    assert.equal(applied.ok, true)
    assert.equal(applied.count, 1)
    assert.equal(applied.skipped, 1)
    assert.equal(applied.added[0].source, 'ai')
  })
})

test('HTTP category creation flows into state, events and agent tools', async () => {
  await withStore(async store => {
    const service = new CalendarService(store, { now: () => NOW })
    const [stateRoute, actionRoute] = makeRoutes(service)
    const postAction = body => {
      const res = fakeResponse()
      return actionRoute.handler(
        fakeRequest('POST', '/api/personal-calendar/action', JSON.stringify(body), { 'content-type': 'application/json' }),
        res,
      ).then(() => res)
    }

    let res = fakeResponse()
    await stateRoute.handler(fakeRequest('GET', '/api/personal-calendar/state'), res)
    assert.deepEqual(JSON.parse(res.body).categories, [])

    res = await postAction({ action: 'createCategory', category: { name: '阅读', color: '#8E4EC6' } })
    assert.equal(res.status, 200)
    const category = JSON.parse(res.body).category
    assert.equal(category.name, '阅读')
    assert.equal(category.color, '#8e4ec6')

    res = await postAction({ action: 'createCategory', category: { name: '阅读', color: '#000000' } })
    assert.equal(res.status, 400)
    assert.equal(JSON.parse(res.body).code, 'VALIDATION')

    res = fakeResponse()
    await stateRoute.handler(fakeRequest('GET', '/api/personal-calendar/state'), res)
    assert.equal(JSON.parse(res.body).categories[0].id, category.id)

    res = await postAction({ action: 'create', event: event({ category: category.id }) })
    assert.equal(JSON.parse(res.body).event.category, category.id)

    const tools = makeTools(service)
    const createCategoryTool = tools.find(tool => tool.name === 'calendar_create_category')
    assert.ok(createCategoryTool)
    const another = await createCategoryTool.execute({ name: '运动', color: '#12A594' })
    assert.equal(another.ok, true)
    assert.equal(another.category.name, '运动')

    const listTool = tools.find(tool => tool.name === 'calendar_list')
    const listed = await listTool.execute({})
    assert.equal(listed.categories.length, 2)
    assert.equal(listed.events[0].category, category.id)

    const createTool = tools.find(tool => tool.name === 'calendar_create')
    const created = await createTool.execute({
      title: '晚间跑步',
      date: '2026-12-17',
      start: '19:00',
      end: '20:00',
      category: another.category.id,
    })
    assert.equal(created.ok, true)
    assert.equal(created.event.category, another.category.id)

    const invalidCategory = await createCategoryTool.execute({ name: '工作', color: '#12A594' })
    assert.equal(invalidCategory.ok, false)
    assert.equal(invalidCategory.code, 'VALIDATION')
  })
})

test('defaultCalendarFile respects explicit override and DSH_HOME', () => {
  const fromHome = defaultCalendarFile({ DSH_HOME: 'C:/data/dsh' }, 'C:/Users/me')
  assert.match(fromHome, /data[\\/]dsh[\\/]personal-calendar[\\/]events\.json$/)
  const resolved = defaultCalendarFile({ DSH_PERSONAL_CALENDAR_FILE: 'C:/tmp/cal.json', DSH_HOME: 'C:/data/dsh' }, 'C:/Users/me')
  assert.match(resolved, /cal\.json$/)
  const fallback = defaultCalendarFile({}, 'C:/Users/me')
  assert.match(fallback, /personal-calendar[\\/]events\.json$/)
})
