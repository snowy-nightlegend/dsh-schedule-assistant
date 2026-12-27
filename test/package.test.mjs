import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'))

function exists(rel) {
  return existsSync(path.join(ROOT, rel))
}

function readPng(rel) {
  const buf = readFileSync(path.join(ROOT, rel))
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${rel} should be a PNG`)
  assert.equal(buf.subarray(12, 16).toString('ascii'), 'IHDR', `${rel} should start with an IHDR chunk`)
  return { buf, width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
}

test('package.json declares an installable, versioned DSH bundle', () => {
  assert.equal(pkg.name, 'dsh-schedule-assistant')
  assert.match(pkg.version, /^\d+\.\d+\.\d+$/)
  const readme = readFileSync(path.join(ROOT, 'README.md'), 'utf8')
  assert.ok(readme.includes(`当前版本：**${pkg.version}**`), 'README should name the current package version')
  assert.ok(readme.includes(`- **${pkg.version}** —`), 'README version history should include the current package version')
  assert.ok(pkg.dsh?.bundle?.patch, 'dsh.bundle.patch is required for dsh plugin add')
  assert.ok(exists(pkg.dsh.bundle.patch), 'bundle patch should exist')

  const patch = readFileSync(path.join(ROOT, pkg.dsh.bundle.patch), 'utf8')
  assert.match(patch, /^\s*-\s*insert:/m)
  assert.match(patch, /id:\s*schedule-assistant\b/)
  assert.match(patch, /name:\s*['"]?dsh-schedule-assistant['"]?\s*$/m)

  assert.equal(pkg.dsh.client?.platform, 'web')
  assert.ok(Array.isArray(pkg.dsh.client?.inject), 'client inject list should be declared')
  assert.ok(pkg.engines?.dsh, 'engines.dsh should declare supported hosts')
})

test('engines.dsh declares the verified DSH 0.2.x, 0.3.x and 0.4.x host range through 0.4.0-rc.1', () => {
  // DSH checks this range with semver.satisfies(..., { includePrerelease: true }),
  // so the range also covers the 0.2.x / 0.3.x / 0.4.x prereleases, including
  // 0.4.0-alpha.1, 0.4.0-alpha.2 and 0.4.0-rc.1.
  assert.equal(pkg.engines.dsh, '>=0.2.0-rc.1 <0.5.0-0')
})

test('package exports and files cover every runtime and listing resource', () => {
  assert.equal(pkg.type, 'module')
  assert.equal(exists(pkg.main), true, 'main should exist')
  for (const rel of ['.', './client', './icon', './package.json']) {
    assert.ok(pkg.exports[rel], `exports[${JSON.stringify(rel)}] should exist`)
  }
  for (const rel of ['index.js', 'client.js', 'src/core.js', 'cordis.patch.yml', 'icon.svg']) {
    assert.ok(exists(rel), `${rel} should exist`)
  }

  for (const entry of ['index.js', 'src', 'client.js', 'cordis.patch.yml', 'locale', 'icon.svg', 'assets', 'screenshots.json', 'README.md']) {
    assert.ok(pkg.files.includes(entry), `files should include ${entry}`)
  }
  for (const entry of pkg.files) {
    assert.ok(exists(entry), `files entry ${entry} should exist`)
  }
  for (const locale of ['en', 'zh']) {
    assert.ok(exists(`locale/${locale}.json`), `locale/${locale}.json should exist`)
    const meta = JSON.parse(readFileSync(path.join(ROOT, `locale/${locale}.json`), 'utf8')).meta
    assert.ok(meta?.title && meta?.description, `locale/${locale}.json should carry meta.title and meta.description`)
  }
})

test('screenshots.json and the market icon are valid, packaged PNGs', () => {
  const manifest = JSON.parse(readFileSync(path.join(ROOT, 'screenshots.json'), 'utf8'))
  const list = Array.isArray(manifest) ? manifest : manifest.screenshots
  assert.ok(Array.isArray(list), 'screenshots.json should be an array or { screenshots: [...] }')
  assert.ok(list.length >= 1 && list.length <= 8, 'the market accepts 1-8 screenshots')

  const readme = readFileSync(path.join(ROOT, 'README.md'), 'utf8')
  for (const rel of list) {
    assert.equal(typeof rel, 'string')
    assert.ok(rel.trim().length > 0)
    assert.ok(!rel.startsWith('/'), 'screenshots must be relative to the repo')
    assert.ok(!rel.split(/[\\/]/).includes('..'), 'screenshots must stay inside the repo')
    assert.equal(path.extname(rel).toLowerCase(), '.png')
    assert.ok(exists(rel), `screenshot ${rel} should exist`)
    const png = readPng(rel)
    assert.ok(png.width >= 600 && png.height >= 400, `${rel} should be a readable full-size screenshot`)
    assert.ok(png.buf.length > 2000, `${rel} should not be an empty image`)
    assert.ok(readme.includes(rel), `README should reference ${rel}`)
  }

  const icon = 'assets/icon-180.png'
  assert.ok(exists(icon), 'the GitHub-hosted market icon should exist')
  assert.ok(pkg.files.includes('assets'), 'assets should be packaged')
  const png = readPng(icon)
  assert.equal(png.width, 180)
  assert.equal(png.height, 180)
  assert.ok(png.buf.length > 500, 'market icon should have visible content')
  assert.ok(statSync(path.join(ROOT, icon)).isFile())
})

test('the package ships without install scripts, dependencies, or private review artifacts', () => {
  for (const hook of ['preinstall', 'install', 'postinstall', 'prepare', 'prepack']) {
    assert.equal(pkg.scripts?.[hook], undefined, `${hook} should not be defined`)
  }
  assert.equal(Object.keys(pkg.dependencies ?? {}).length, 0, 'plugin ships without runtime dependencies')
  assert.equal(Object.keys(pkg.peerDependencies ?? {}).length, 0, 'plugin imports no @deepseek-ai packages')
  for (const entry of pkg.files) {
    assert.ok(!entry.startsWith('.review'), 'local review artifacts and screenshots scripts stay out of the package')
  }
})
