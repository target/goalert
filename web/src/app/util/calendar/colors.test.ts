import _ from 'lodash'
import { getEventColors, hashString, palettes } from './colors'

describe('hashString', () => {
  it('should be stable and non-negative', () => {
    expect(hashString('')).toBe(0x811c9dc5)
    expect(hashString('a')).toBe(0xe40c292c)
    expect(hashString('foobar')).toBe(0xbf9cf968)
  })
})

describe('getEventColors', () => {
  // each palette has two shades per hue
  const hueCount = palettes.light.length / 2

  const ids = (n: number): string[] =>
    Array.from(
      { length: n },
      (_, i) => `00000000-0000-0000-0000-${String(i).padStart(12, '0')}`,
    )

  it('should have distinct colors within each palette', () => {
    expect(new Set(palettes.light).size).toBe(palettes.light.length)
    expect(new Set(palettes.dark).size).toBe(palettes.dark.length)
    expect(palettes.light.length).toBe(palettes.dark.length)
  })

  it('should return a color from the palette for each key', () => {
    const keys = ids(5)
    const light = getEventColors(keys, 'light')
    const dark = getEventColors(keys, 'dark')
    expect(Object.keys(light).sort()).toEqual(keys)
    keys.forEach((k) => {
      expect(palettes.light).toContain(light[k])
      expect(palettes.dark).toContain(dark[k])
      // same palette entry in both modes
      expect(palettes.light.indexOf(light[k])).toBe(
        palettes.dark.indexOf(dark[k]),
      )
    })
  })

  it('should not depend on key order or duplicates', () => {
    const keys = ids(8)
    const reversed = [...keys].reverse()
    expect(getEventColors([...reversed, ...keys], 'light')).toEqual(
      getEventColors(keys, 'light'),
    )
  })

  it('should use the hashed palette entry for a single key', () => {
    const [key] = ids(1)
    expect(getEventColors([key], 'light')[key]).toBe(
      palettes.light[hashString(key) % hueCount],
    )
  })

  it('should use the main shades before the second ones', () => {
    for (let n = 1; n <= hueCount; n++) {
      Object.values(getEventColors(ids(n), 'light')).forEach((c) => {
        expect(palettes.light.indexOf(c)).toBeLessThan(hueCount)
      })
    }
    const colors = Object.values(getEventColors(ids(hueCount + 1), 'light'))
    expect(
      colors.filter((c) => palettes.light.indexOf(c) >= hueCount).length,
    ).toBe(1)
  })

  it('should give each key a unique color when the palette is large enough', () => {
    for (let n = 1; n <= palettes.light.length; n++) {
      const colors = Object.values(getEventColors(ids(n), 'light'))
      expect(new Set(colors).size).toBe(n)
    }
  })

  it('should reuse colors evenly when there are more keys than colors', () => {
    const n = palettes.light.length
    const colors = Object.values(getEventColors(ids(n * 2 + 1), 'light'))
    expect(colors.length).toBe(n * 2 + 1)
    const counts = _.countBy(colors)
    expect(Math.max(...Object.values(counts))).toBeLessThanOrEqual(3)
  })
})
