import { describe, it, expect } from 'vitest'
import { analyzeExposure, lumaFromRgba } from './exposure'

const repeat = (n: number, v: number): number[] => Array.from({ length: n }, () => v)

describe('analyzeExposure（曝光指标）', () => {
  it('全黑：平均亮度 0，过曝 0', () => {
    const r = analyzeExposure(repeat(100, 0))
    expect(r.brightness).toBe(0)
    expect(r.overexposed).toBe(0)
  })

  it('全白：平均亮度 1，过曝 100%', () => {
    const r = analyzeExposure(repeat(100, 1))
    expect(r.brightness).toBeCloseTo(1, 6)
    expect(r.overexposed).toBeCloseTo(1, 6)
  })

  it('中灰 0.5：平均 0.5，不算过曝', () => {
    const r = analyzeExposure(repeat(100, 0.5))
    expect(r.brightness).toBeCloseTo(0.5, 6)
    expect(r.overexposed).toBe(0)
  })

  it('一半 0.2、一半 0.8 → 平均 0.5', () => {
    const r = analyzeExposure([...repeat(50, 0.2), ...repeat(50, 0.8)])
    expect(r.brightness).toBeCloseTo(0.5, 6)
    expect(r.overexposed).toBe(0)
  })

  it('10% 像素过曝 → overexposed = 0.1', () => {
    const r = analyzeExposure([...repeat(90, 0.5), ...repeat(10, 0.99)])
    expect(r.overexposed).toBeCloseTo(0.1, 6)
  })

  it('空数组抛错', () => {
    expect(() => analyzeExposure([])).toThrow()
  })
})

describe('lumaFromRgba（像素 → 亮度）', () => {
  it('把 RGBA 转成每像素一个亮度值', () => {
    const rgba = new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255, 255, 0, 0, 255])
    const out = lumaFromRgba(rgba)
    expect(out).toHaveLength(3)
    expect(out[0]).toBe(0)
    expect(out[1]).toBeCloseTo(1, 6)
    expect(out[2]).toBeCloseTo(0.2126, 5)
  })
})