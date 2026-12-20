import './style.css'
import { drawScaled, fitSize, loadImageFile, readPixels, type LoadedImage } from './analysis/image'
import { analyzeExposure, lumaFromRgba } from './analysis/exposure'
import { THRESHOLDS } from './rules/thresholds'
import { grayFromRgba, laplacianVariance } from './analysis/sharpness'

const app = document.querySelector<HTMLDivElement>('#app')!

app.innerHTML = `
  <header class="top">
    <div class="brand">
      <span class="brand-mark">影</span>
      <div>
        <h1>光影手账</h1>
        <p class="tagline">不帮你修成网红照，只帮你下一张拍得更好。</p>
      </div>
    </div>
  </header>

  <main class="home">
    <section class="intro">
      <h2>拍完一张，学到一个。</h2>
      <p>选一张你刚拍的照片。我们会找出这一张最值得改的一个问题，告诉你为什么，并用「示范编辑」让你看到改完的样子。</p>
    </section>

    <section class="card">
      <div class="card-head"><span>最近一张</span><span class="badge" id="photo-badge">未选择</span></div>
      <div class="placeholder" id="photo-slot">
        <p>还没有照片</p>
        <span>选一张，或现在拍一张</span>
      </div>
      <div class="actions">
        <button class="btn primary" id="pick-btn" type="button">选择照片</button>
        <button class="btn" id="shoot-btn" type="button">拍一张</button>
      </div>
      <input id="pick-input" type="file" accept="image/*" hidden />
      <input id="shoot-input" type="file" accept="image/*" capture="environment" hidden />
      <p class="photo-info" id="photo-info"></p>
      <div class="analysis" id="analysis" hidden>
        <div class="metric"><span>平均亮度</span><b id="m-brightness">—</b><em id="m-bright-verdict"></em></div>
        <div class="metric"><span>过曝占比</span><b id="m-over">—</b><em id="m-over-verdict"></em></div>
        <div class="metric"><span>清晰度</span><b id="m-sharp">—</b><em id="m-sharp-verdict"></em></div>
      </div>
    </section>

    <section class="steps">
      <div class="step"><b>1</b><span>拍 / 选一张照片</span></div>
      <div class="step"><b>2</b><span>看分析 · 读一句诊断</span></div>
      <div class="step"><b>3</b><span>照着改一处，看前后对比</span></div>
    </section>
  </main>

  <footer class="foot">v0.1 开发中 · 端侧分析 · 照片不会离开这台设备</footer>
`

const slot = document.querySelector<HTMLDivElement>('#photo-slot')!
const badge = document.querySelector<HTMLSpanElement>('#photo-badge')!
const info = document.querySelector<HTMLParagraphElement>('#photo-info')!
const pickInput = document.querySelector<HTMLInputElement>('#pick-input')!
const shootInput = document.querySelector<HTMLInputElement>('#shoot-input')!
const analysisBox = document.querySelector<HTMLDivElement>('#analysis')!
const mBrightness = document.querySelector<HTMLElement>('#m-brightness')!
const mBrightVerdict = document.querySelector<HTMLElement>('#m-bright-verdict')!
const mOver = document.querySelector<HTMLElement>('#m-over')!
const mOverVerdict = document.querySelector<HTMLElement>('#m-over-verdict')!
const mSharp = document.querySelector<HTMLElement>('#m-sharp')!
const mSharpVerdict = document.querySelector<HTMLElement>('#m-sharp-verdict')!

let currentUrl: string | null = null

async function showPhoto(file: File) {
  info.textContent = '读取照片中…'
  analysisBox.hidden = true
  try {
    const loaded: LoadedImage = await loadImageFile(file)
    const { image } = loaded
    if (currentUrl) URL.revokeObjectURL(currentUrl)
    currentUrl = loaded.url

    const analysisSize = fitSize(image.naturalWidth, image.naturalHeight, THRESHOLDS.maxAnalysisSide)
    slot.classList.add('has-photo')
    image.className = 'preview'
    image.alt = '刚选的照片'
    slot.replaceChildren(image)
    badge.textContent = '已选择'
    info.textContent = `原图 ${image.naturalWidth}×${image.naturalHeight} · 分析尺寸 ${analysisSize.width}×${analysisSize.height}（最长边 ${THRESHOLDS.maxAnalysisSide}）`

    // 端侧曝光分析：缩放 → 画到 canvas → 读像素 → 亮度 → 两项指标
    const canvas = drawScaled(image, THRESHOLDS.maxAnalysisSide)
    const exposure = analyzeExposure(lumaFromRgba(readPixels(canvas).data))

    mBrightness.textContent = exposure.brightness.toFixed(2)
    const brightVerdict = exposure.brightness < THRESHOLDS.darkBelow ? '偏暗'
      : exposure.brightness > THRESHOLDS.brightAbove ? '偏亮' : '正常'
    mBrightVerdict.textContent = brightVerdict
    mBrightVerdict.classList.toggle('warn', brightVerdict !== '正常')

    mOver.textContent = `${(exposure.overexposed * 100).toFixed(1)}%`
    const overVerdict = exposure.overexposed > THRESHOLDS.overexposedRatio ? '过曝偏多' : '正常'
    mOverVerdict.textContent = overVerdict
    mOverVerdict.classList.toggle('warn', overVerdict !== '正常')
    
    // 清晰度：拉普拉斯方差（同一张缩放图、同一份像素）
    const pixels = readPixels(canvas)
    const sharpVar = laplacianVariance(grayFromRgba(pixels.data), canvas.width, canvas.height)
    mSharp.textContent = sharpVar.toFixed(1)
    const sharpVerdict = sharpVar < THRESHOLDS.sharpBelow ? '偏糊' : '正常'
    mSharpVerdict.textContent = sharpVerdict
    mSharpVerdict.classList.toggle('warn', sharpVerdict !== '正常')

    analysisBox.hidden = false
  } catch {
    info.textContent = '这个文件好像不是图片，换一张试试。'
  }
}

document.querySelector<HTMLButtonElement>('#pick-btn')!.addEventListener('click', () => pickInput.click())
document.querySelector<HTMLButtonElement>('#shoot-btn')!.addEventListener('click', () => shootInput.click())

for (const input of [pickInput, shootInput]) {
  input.addEventListener('change', () => {
    const file = input.files?.[0]
    if (file) void showPhoto(file)
    input.value = ''
  })
}