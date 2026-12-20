import { fitSize } from '../analysis/image'

/** 归一化裁剪框：x / y / w / h 都是 0–1 的比例（相对整张图） */
export interface CropRect {
  x: number
  y: number
  w: number
  h: number
}

export type CropHandle = 'nw' | 'ne' | 'sw' | 'se'

/** 裁剪框最小边长（比例） */
export const MIN_CROP = 0.05

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

/** 把任意矩形规整到 [0, 1] 内，并保证不少于最小边长 */
export function normalizeCrop(rect: CropRect): CropRect {
  const w = clamp(rect.w, MIN_CROP, 1)
  const h = clamp(rect.h, MIN_CROP, 1)
  return {
    x: clamp(rect.x, 0, 1 - w),
    y: clamp(rect.y, 0, 1 - h),
    w,
    h,
  }
}

/** 拖动整个裁剪框：dx / dy 是归一化的位移；尺寸不变，夹在画面内 */
export function moveCrop(rect: CropRect, dx: number, dy: number): CropRect {
  return normalizeCrop({ x: rect.x + dx, y: rect.y + dy, w: rect.w, h: rect.h })
}

/** 拖动某个角缩放：handle 决定动的是哪两条边 */
export function resizeCrop(rect: CropRect, handle: CropHandle, dx: number, dy: number): CropRect {
  let left = rect.x
  let top = rect.y
  let right = rect.x + rect.w
  let bottom = rect.y + rect.h

  if (handle === 'nw' || handle === 'sw') left = clamp(left + dx, 0, right - MIN_CROP)
  if (handle === 'ne' || handle === 'se') right = clamp(right + dx, left + MIN_CROP, 1)
  if (handle === 'nw' || handle === 'ne') top = clamp(top + dy, 0, bottom - MIN_CROP)
  if (handle === 'sw' || handle === 'se') bottom = clamp(bottom + dy, top + MIN_CROP, 1)

  return { x: left, y: top, w: right - left, h: bottom - top }
}

/** 裁剪后对应的像素尺寸（取整，至少 1px） */
export function cropPixelSize(rect: CropRect, width: number, height: number): { width: number; height: number } {
  return {
    width: Math.max(1, Math.round(rect.w * width)),
    height: Math.max(1, Math.round(rect.h * height)),
  }
}

/**
 * 按归一化矩形把图片裁剪出来，输出缩放到最长边 ≤ maxSide 的 canvas。
 * 这是「二次取景」：把当时拍摄时该做的取景，用裁剪的方式演示出来。
 */
export function cropToCanvas(image: HTMLImageElement, rect: CropRect, maxSide: number): HTMLCanvasElement {
  const r = normalizeCrop(rect)
  const sx = r.x * image.naturalWidth
  const sy = r.y * image.naturalHeight
  const sw = r.w * image.naturalWidth
  const sh = r.h * image.naturalHeight
  const { width, height } = fitSize(sw, sh, maxSide)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('浏览器不支持 Canvas 2D')
  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, width, height)
  return canvas
}
