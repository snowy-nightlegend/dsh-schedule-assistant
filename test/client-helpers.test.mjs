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
    readFunction('dateKeyFromJumpFields'),
    readFunction('oneMonthBefore'),
    'this.api = { dateKeyFromJumpFields, oneMonthBefore }',
  ].join('\n'),
  sandbox,
)
const { dateKeyFromJumpFields, oneMonthBefore } = sandbox.api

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
