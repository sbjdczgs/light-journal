import { describe, it, expect } from 'vitest'
import { luma, mean } from './luma'

describe('luma（Rec.709 亮度）', () => {
  it('纯黑为 0，纯白为 1', () => {
    expect(luma(0, 0, 0)).toBe(0)
    expect(luma(255, 255, 255)).toBeCloseTo(1, 6)
  })

  it('中灰 (128,128,128) 约为 128/255', () => {
    expect(luma(128, 128, 128)).toBeCloseTo(128 / 255, 5)
  })

  it('绿色对亮度的贡献最大', () => {
    expect(luma(0, 255, 0)).toBeGreaterThan(luma(255, 0, 0))
    expect(luma(255, 0, 0)).toBeGreaterThan(luma(0, 0, 255))
  })
})

describe('mean', () => {
  it('求平均；空数组返回 0', () => {
    expect(mean([0, 1])).toBeCloseTo(0.5, 6)
    expect(mean([])).toBe(0)
  })
})