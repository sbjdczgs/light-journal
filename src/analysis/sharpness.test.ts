import { describe, it, expect } from 'vitest'
import { laplacianVariance, grayFromRgba } from './sharpness'

const W = 8
const H = 8

function make(fn: (x: number, y: number) => number): number[] {
  const out: number[] = []
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) out.push(fn(x, y))
  }
  return out
}

describe('laplacianVariance（清晰度）', () => {
  it('纯色图方差为 0', () => {
    expect(laplacianVariance(make(() => 128), W, H)).toBe(0)
  })

  it('硬边缘（0 | 255）有较大方差', () => {
    const v = laplacianVariance(make((x) => (x < 4 ? 0 : 255)), W, H)
    expect(v).toBeGreaterThan(0)
  })

  it('硬边缘比软边缘（渐变）更清晰', () => {
    const hard = laplacianVariance(make((x) => (x < 4 ? 0 : 255)), W, H)
    const soft = laplacianVariance(make((x) => Math.round((255 * x) / (W - 1))), W, H)
    expect(hard).toBeGreaterThan(soft)
  })

  it('尺寸不匹配 / 小于 3×3 抛错', () => {
    expect(() => laplacianVariance([0, 0, 0], W, H)).toThrow()
    expect(() => laplacianVariance([0, 0, 0, 0], 2, 2)).toThrow()
  })
})

describe('grayFromRgba', () => {
  it('RGBA 转灰度（0–255）', () => {
    const g = grayFromRgba(new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]))
    expect(g).toHaveLength(2)
    expect(g[0]).toBeCloseTo(255, 4)
    expect(g[1]).toBe(0)
  })
})