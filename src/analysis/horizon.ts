export interface HorizonResult {
  /** 最强近水平直线相对水平的倾角（度）。正 = 从左到右向下斜；负 = 从左到右向上斜 */
  angleDeg: number
  /** 这条线拿到的票数（沿线的边缘像素数） */
  votes: number
  /** 是否找到了足够强的直线；没有的话不要报角度 */
  found: boolean
}

const MAX_TILT_DEG = 15 // 只在 ±15° 内找（找地平线，不是找所有直线）
const STEP_DEG = 0.5
const EDGE_MIN_SQ = 90 * 90 // Sobel 梯度幅值平方阈值（0–255 灰度）
const MIN_VOTES_RATIO = 0.15 // 至少要有图像宽度 15% 的票数才算一条“线”

/**
 * 找出画面里最显眼的“近水平直线”，返回它的倾角。
 * 两步：
 *   1) Sobel：算每个像素的梯度 (gx, gy)，幅值足够大的算边缘像素；
 *   2) Hough：一条方向角为 θ 的直线满足  ρ = -x·sinθ + y·cosθ（ρ 是常数）。
 *      对候选角度 θ 逐个投票：每个边缘像素把票投给自己的 ρ 桶。
 *      同一个 θ 下，同一条线上的像素会堆进同一个桶 → 全局票数最高的 (θ, ρ) 就是最强的线。
 */
export function detectHorizon(gray: number[], width: number, height: number): HorizonResult {
  const empty: HorizonResult = { angleDeg: 0, votes: 0, found: false }
  if (width < 8 || height < 8) return empty
  if (gray.length !== width * height) throw new Error('像素数量与尺寸不匹配')

  // 1) Sobel 边缘
  const edgeX: number[] = []
  const edgeY: number[] = []
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const i = y * width + x
      const gx = -gray[i - width - 1] + gray[i - width + 1]
        - 2 * gray[i - 1] + 2 * gray[i + 1]
        - gray[i + width - 1] + gray[i + width + 1]
      const gy = -gray[i - width - 1] - 2 * gray[i - width] - gray[i - width + 1]
        + gray[i + width - 1] + 2 * gray[i + width] + gray[i + width + 1]
      if (gx * gx + gy * gy >= EDGE_MIN_SQ) {
        edgeX.push(x)
        edgeY.push(y)
      }
    }
  }
  if (edgeX.length < 20) return empty

  // 2) Hough 投票
  const diag = Math.ceil(Math.hypot(width, height))
  const rhoStep = 2
  const rhoCount = Math.ceil((2 * diag) / rhoStep) + 2
  let best: HorizonResult = empty

  for (let deg = -MAX_TILT_DEG; deg <= MAX_TILT_DEG + 1e-9; deg += STEP_DEG) {
    const rad = (deg * Math.PI) / 180
    const sin = Math.sin(rad)
    const cos = Math.cos(rad)
    const acc = new Uint32Array(rhoCount)
    for (let k = 0; k < edgeX.length; k += 1) {
      const rho = -edgeX[k] * sin + edgeY[k] * cos
      const idx = Math.round((rho + diag) / rhoStep)
      if (idx >= 0 && idx < rhoCount) acc[idx] += 1
    }
    for (let idx = 0; idx < rhoCount; idx += 1) {
      if (acc[idx] > best.votes) best = { angleDeg: deg, votes: acc[idx], found: false }
    }
  }

  best.found = best.votes >= Math.max(20, width * MIN_VOTES_RATIO)
  return best.found ? best : { ...best, angleDeg: 0, found: false }
}