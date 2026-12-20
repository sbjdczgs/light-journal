export interface Size {
  width: number
  height: number
}

export interface LoadedImage {
  image: HTMLImageElement
  /** 用于显示；不再需要时由调用方 URL.revokeObjectURL() 释放 */
  url: string
}

/**
 * 等比缩放到最长边不超过 maxSide（只缩小，不放大）。
 * 参数非法时抛错——后面所有分析都在这个尺寸上做，尺寸错了结论就错了。
 */
export function fitSize(width: number, height: number, maxSide: number): Size {
  if (!(width > 0) || !(height > 0)) throw new Error('图片尺寸必须大于 0')
  const scale = Math.min(1, maxSide / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/** 把本地图片文件读成可绘制的 HTMLImageElement（纯本地，不上传） */
export async function loadImageFile(file: File): Promise<LoadedImage> {
  const url = URL.createObjectURL(file)
  const image = new Image()
  image.src = url
  try {
    await image.decode()
  } catch {
    URL.revokeObjectURL(url)
    throw new Error('无法解码这张图片')
  }
  return { image, url }
}

/** 把图片等比缩放到最长边 ≤ maxSide，画到一个离屏 canvas 上并返回它 */
export function drawScaled(image: HTMLImageElement, maxSide = 1024): HTMLCanvasElement {
  const { width, height } = fitSize(image.naturalWidth, image.naturalHeight, maxSide)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('浏览器不支持 Canvas 2D')
  ctx.drawImage(image, 0, 0, width, height)
  return canvas
}

/** 读出 canvas 的像素（每个像素 4 个字节：R G B A） */
export function readPixels(canvas: HTMLCanvasElement): ImageData {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('浏览器不支持 Canvas 2D')
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}