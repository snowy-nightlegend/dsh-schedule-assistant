import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const source = (await readFile(new URL('../client.js', import.meta.url), 'utf8')).replace(/\r\n/g, '\n')

function readDictionary(name) {
  const match = source.match(new RegExp(`const ${name} = (\\{[\\s\\S]*?\\n    \\})`))
  assert.ok(match, `missing ${name}`)
  return Function(`"use strict"; return (${match[1]})`)()
}

test('client dictionaries have identical keys and cover every literal t() key', () => {
  const zh = readDictionary('DICT_ZH')
  const en = readDictionary('DICT_EN')
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort())
  const literalKeys = new Set([...source.matchAll(/\bt\('([^']+)'/g)].map(match => match[1]))
  for (const key of literalKeys) {
    assert.equal(typeof zh[key], 'string', `missing zh translation: ${key}`)
    assert.equal(typeof en[key], 'string', `missing en translation: ${key}`)
  }
})

test('the top view switcher reads month, week, day and keeps week as the default', () => {
  const start = source.indexOf("className: 'pc-seg'")
  assert.ok(start > 0, 'missing the view switcher')
  const segment = source.slice(start, start + 700)
  const modes = [...segment.matchAll(/view === '(week|month|day)'/g)].map(match => match[1])
  const labels = [...segment.matchAll(/t\('(月|周|日)'\)/g)].map(match => match[1])
  assert.deepEqual(modes, ['month', 'week', 'day'])
  assert.deepEqual(labels.slice(0, 3), ['月', '周', '日'])
  assert.match(source, /const \[view, setView\] = useState\('week'\)/)
})
