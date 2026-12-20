import { describe, it, expect } from 'vitest'
import { fitSize } from './image'

describe('fitSize（等比缩放到最长边 ≤ maxSide，只缩不放）', () => {
  it('横图 4000×3000 → 1024×768', () => {
    expect(fitSize(4000, 3000, 1024)).toEqual({ width: 1024, height: 768 })
  })

  it('竖图 3000×4000 → 768×1024', () => {
    expect(fitSize(3000, 4000, 1024)).toEqual({ width: 768, height: 1024 })
  })

  it('比 1024 小的图不放大', () => {
    expect(fitSize(800, 600, 1024)).toEqual({ width: 800, height: 600 })
  })

  it('正方形 2048×2048 → 1024×1024', () => {
    expect(fitSize(2048, 2048, 1024)).toEqual({ width: 1024, height: 1024 })
  })

  it('非法尺寸抛错', () => {
    expect(() => fitSize(0, 100, 1024)).toThrow()
  })
})