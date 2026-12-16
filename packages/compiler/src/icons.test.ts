import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { parseVector, readIcons } from './icons.ts'

test('SVG preserves geometry and stroke width but binds solid paints to currentColor', () => {
  const v = parseVector(
    '<svg viewBox="0 0 12 12" fill="none"><g stroke="#123456" stroke-width="1.75"><path d="M1 1L3 2"/></g></svg>',
  )
  assert.equal(v.attrs.fill, 'none')
  assert.deepEqual(v.children[0].attrs, { stroke: 'currentColor', strokeWidth: 1.75 })
  assert.equal(v.children[0].children[0].attrs.d, 'M1 1L3 2')
  for (const body of [
    '<script/>',
    '<path d="M"/>',
    '<circle onload="x"/>',
    '<use href="#a"/>',
    '<rect fill="url(#a)"/>',
    '<g><path d="M0 0L1 1"></g>',
    '<rect fill="#fff" stroke="#000"/>',
  ]) {
    assert.throws(() => parseVector('<svg viewBox="0 0 24 24">' + body + '</svg>'))
  }
})

test('icon groups require base artwork and valid size suffixes', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'spec-ui-icons-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const add = (name: string) =>
    writeFileSync(join(dir, name), '<svg viewBox="0 0 24 24"><circle r="3"/></svg>')
  add('arrow-left.16.svg')
  assert.throws(() => readIcons(dir, [16]), /Missing base/)
  add('arrow-left.svg')
  const icons = readIcons(dir, [16])
  assert.equal(icons.length, 1)
  assert.equal(icons[0].name, 'arrow-left')
  assert.deepEqual(Object.keys(icons[0].sizes), ['16'])
  add('arrow-left.18.svg')
  assert.throws(() => readIcons(dir, [16]), /Unsupported icon size/)
})
