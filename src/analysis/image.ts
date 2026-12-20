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