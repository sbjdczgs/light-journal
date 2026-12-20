import { luma } from './luma'

export interface SharpnessResult {
  /** 拉普拉斯响应的方差（基于 0–255 灰度）；越大越清晰 */
  variance: number
}

/**
 * 清晰度 = 灰度图拉普拉斯响应的方差。
 * 4 邻域拉普拉斯核：
 *      0  1  0
 *      1 -4  1
 *      0  1  0
 * 只对内部像素（1..w-2, 1..h-2）做卷积，避免边缘越界。
 */
export function laplacianVariance(gray: number[], width: number, height: number): number {
  if (width < 3 || height < 3) throw new Error('图片太小（至少 3×3）')
  if (gray.length !== width * height) throw new Error('像素数量与尺寸不匹配')

  const responses: number[] = []
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const i = y * width + x
      const v = gray[i - width] + gray[i + width] + gray[i - 1] + gray[i + 1] - 4 * gray[i]
      responses.push(v)
    }
  }

  let sum = 0
  for (const v of responses) sum += v
  const mean = sum / responses.length

  let sq = 0
  for (const v of responses) sq += (v - mean) * (v - mean)
  return sq / responses.length
}

/** RGBA 像素数组 → 灰度数组（0–255） */
export function grayFromRgba(rgba: Uint8ClampedArray | number[]): number[] {
  const out: number[] = []
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    out.push(luma(rgba[i], rgba[i + 1], rgba[i + 2]) * 255)
  }
  return out
}