/** v0.1 初版阈值：集中放在这里，之后用真实照片标定时只改这一个文件 */
export const THRESHOLDS = {
  /** 平均亮度低于它算「偏暗」 */
  darkBelow: 0.33,
  /** 平均亮度高于它算「偏亮」 */
  brightAbove: 0.72,
  /** 过曝像素占比高于它算「过曝偏多」 */
  overexposedRatio: 0.08,
  /** 拉普拉斯方差低于它算「偏糊」（0–255 灰度尺度，初版待标定） */
  sharpBelow: 60,
  /** 地平线倾角超过它算「歪了」（度） */
  horizonTiltAbove: 2.5,
  /** 分析前把图片缩放到最长边不超过这个值 */
  maxAnalysisSide: 1024,
} as const