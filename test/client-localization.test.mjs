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
