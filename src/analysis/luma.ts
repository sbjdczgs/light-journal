/**
 * 亮度（Rec.709）：输入 R/G/B（0–255），返回 0–1 的相对亮度。
 * 这是后面所有曝光分析的底座：像素 → 亮度 → 直方图。
 */
export function luma(r: number, g: number, b: number): number {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
}

/** 一组数的平均值；空数组返回 0 */
export function mean(values: number[]): number {
  if (values.length === 0) return 0
  let sum = 0
  for (const v of values) sum += v
  return sum / values.length
}