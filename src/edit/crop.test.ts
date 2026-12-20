import { describe, it, expect } from 'vitest'
import { clamp, cropPixelSize, moveCrop, normalizeCrop, resizeCrop } from './crop'

const near = (r: { x: number; y: number; w: number; h: number }, e: { x: number; y: number; w: number; h: number }) => {
  expect(r.x).toBeCloseTo(e.x, 6)
  expect(r.y).toBeCloseTo(e.y, 6)
  expect(r.w).toBeCloseTo(e.w, 6)
  expect(r.h).toBeCloseTo(e.h, 6)
}

describe('clamp', () => {
  it('把值夹在区间内', () => {
    expect(clamp(5, 0, 1)).toBe(1)
    expect(clamp(-2, 0, 1)).toBe(0)
    expect(clamp(0.4, 0, 1)).toBe(0.4)
  })
})

describe('normalizeCrop', () => {
  it('越界的 x 被拉回（右边不能超出 1）', () => {
    near(normalizeCrop({ x: 0.9, y: 0, w: 0.5, h: 0.5 }), { x: 0.5, y: 0, w: 0.5, h: 0.5 })
  })

  it('负数 x 被拉回 0', () => {
    near(normalizeCrop({ x: -0.2, y: 0.5, w: 0.4, h: 0.4 }), { x: 0, y: 0.5, w: 0.4, h: 0.4 })
  })

  it('太小的框被撑到最小边长 0.05', () => {
    near(normalizeCrop({ x: 0.5, y: 0.5, w: 0.001, h: 0.001 }), { x: 0.5, y: 0.5, w: 0.05, h: 0.05 })
  })
})

describe('moveCrop', () => {
  it('平移：尺寸不变，位置按位移走', () => {
    near(moveCrop({ x: 0.1, y: 0.1, w: 0.5, h: 0.5 }, 0.1, 0.1), { x: 0.2, y: 0.2, w: 0.5, h: 0.5 })
  })

  it('平移越界会被夹在画面内', () => {
    near(moveCrop({ x: 0.1, y: 0.1, w: 0.5, h: 0.5 }, -1, -1), { x: 0, y: 0, w: 0.5, h: 0.5 })
    near(moveCrop({ x: 0.1, y: 0.1, w: 0.5, h: 0.5 }, 1, 1), { x: 0.5, y: 0.5, w: 0.5, h: 0.5 })
  })
})

describe('resizeCrop', () => {
  it('拖右下角（se）：右下边跟着位移走', () => {
    near(resizeCrop({ x: 0.1, y: 0.1, w: 0.5, h: 0.5 }, 'se', 0.2, 0.1), { x: 0.1, y: 0.1, w: 0.7, h: 0.6 })
  })

  it('拖左上角（nw）：左边和上边跟着走', () => {
    near(resizeCrop({ x: 0.1, y: 0.1, w: 0.5, h: 0.5 }, 'nw', 0.1, 0.1), { x: 0.2, y: 0.2, w: 0.4, h: 0.4 })
  })

  it('缩放不能小于最小边长', () => {
    const r = resizeCrop({ x: 0.1, y: 0.1, w: 0.5, h: 0.5 }, 'nw', 5, 5)
    expect(r.w).toBeCloseTo(0.05, 6)
    expect(r.h).toBeCloseTo(0.05, 6)
  })

  it('缩放不能超出 1', () => {
    const r = resizeCrop({ x: 0.1, y: 0.1, w: 0.5, h: 0.5 }, 'se', 5, 5)
    expect(r.x + r.w).toBeCloseTo(1, 6)
    expect(r.y + r.h).toBeCloseTo(1, 6)
  })
})

describe('cropPixelSize', () => {
  it('按比例算像素尺寸', () => {
    expect(cropPixelSize({ x: 0, y: 0, w: 0.5, h: 0.5 }, 1024, 768)).toEqual({ width: 512, height: 384 })
  })
})
