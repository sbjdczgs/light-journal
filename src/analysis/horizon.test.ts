import { describe, it, expect } from 'vitest'
import { detectHorizon } from './horizon'

const W = 80
const H = 60

function make(fn: (x: number, y: number) => number): number[] {
  const out: number[] = []
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) out.push(fn(x, y))
  }
  return out
}

/** 合成图：上暗（30）下亮（230），分界线倾斜 deg 度（正 = 从左到右向下斜） */
function tiltedEdge(deg: number): number[] {
  const t = Math.tan((deg * Math.PI) / 180)
  return make((x, y) => (y > H / 2 + x * t ? 230 : 30))
}

describe('detectHorizon（地平线倾角）', () => {
  it('水平分界线：检出，角度接近 0', () => {
    const r = detectHorizon(tiltedEdge(0), W, H)
    expect(r.found).toBe(true)
    expect(Math.abs(r.angleDeg)).toBeLessThanOrEqual(0.6)
  })

  it('倾斜 +4°：检出约 +4°', () => {
    const r = detectHorizon(tiltedEdge(4), W, H)
    expect(r.found).toBe(true)
    expect(Math.abs(r.angleDeg - 4)).toBeLessThanOrEqual(0.6)
  })

  it('倾斜 -6°：检出约 -6°', () => {
    const r = detectHorizon(tiltedEdge(-6), W, H)
    expect(r.found).toBe(true)
    expect(Math.abs(r.angleDeg + 6)).toBeLessThanOrEqual(0.6)
  })

  it('竖直线不会被当成地平线', () => {
    const r = detectHorizon(make((x) => (x < 40 ? 30 : 230)), W, H)
    expect(r.found).toBe(false)
  })

  it('纯色图：没有线', () => {
    const r = detectHorizon(make(() => 128), W, H)
    expect(r.found).toBe(false)
    expect(r.angleDeg).toBe(0)
  })

  it('像素数量与尺寸不匹配抛错；太小的图返回未找到', () => {
    expect(() => detectHorizon([0, 0, 0], W, H)).toThrow()
    expect(detectHorizon([1, 1, 1, 1], 2, 2).found).toBe(false)
  })
})