import { luma } from './luma'

export interface ExposureResult {
  /** 平均相对亮度，0–1 */
  brightness: number
  /** 亮度 ≥ 0.98 的像素占比，0–1 */
  overexposed: number
}

/** 由亮度数组计算曝光指标（纯函数，可单测） */
export function analyzeExposure(lumaValues: number[]): ExposureResult {
  if (lumaValues.length === 0) throw new Error('没有像素')
  let sum = 0
  let over = 0
  for (const v of lumaValues) {
    sum += v
    if (v >= 0.98) over += 1
  }
  return { brightness: sum / lumaValues.length, overexposed: over / lumaValues.length }
}

/** RGBA 像素数组（每像素 4 个字节）→ 每像素一个亮度值 */
export function lumaFromRgba(rgba: Uint8ClampedArray | number[]): number[] {
  const out: number[] = []
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    out.push(luma(rgba[i], rgba[i + 1], rgba[i + 2]))
  }
  return out
}