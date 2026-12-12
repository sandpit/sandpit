import { describe, expect, test } from 'bun:test'
import { splitSteps, withCode } from '../site/src/split-steps'

describe('splitSteps', () => {
  test('makes one step for each h2, with the heading as HTML', () => {
    const html = '<h2 id="one">A <code>loop</code></h2>\n<p>First.</p>\n<h2>Two</h2><p>Second.</p><p>More.</p>'
    expect(splitSteps(html)).toEqual([
      { title: 'A <code>loop</code>', html: '<p>First.</p>' },
      { title: 'Two', html: '<p>Second.</p><p>More.</p>' },
    ])
  })

  test('drops text before the first heading, and ignores h3', () => {
    expect(splitSteps('<p>Intro</p><h2>Only</h2><h3>Sub</h3><p>Body</p>')).toEqual([
      { title: 'Only', html: '<h3>Sub</h3><p>Body</p>' },
    ])
    expect(splitSteps('')).toEqual([])
  })
})

describe('withCode', () => {
  const steps = [{ title: 'One', html: '' }, { title: 'Two', html: '' }]

  test('pairs steps with files in name order', () => {
    expect(withCode(steps, { '02.ts': 'b', '01.ts': 'a' }).map((step) => step.code)).toEqual(['a', 'b'])
  })

  test('throws when the counts differ', () => {
    expect(() => withCode(steps, { '01.ts': 'a' })).toThrow('2 steps, but there are 1 code files')
  })
})
