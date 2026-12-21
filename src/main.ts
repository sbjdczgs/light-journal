import './style.css'
import { drawScaled, fitSize, loadImageFile, readPixels, type LoadedImage } from './analysis/image'
import { analyzeExposure, lumaFromRgba } from './analysis/exposure'
import { grayFromRgba, laplacianVariance } from './analysis/sharpness'
import { detectHorizon } from './analysis/horizon'
import { THRESHOLDS } from './rules/thresholds'
import { cropToCanvas, moveCrop, resizeCrop, type CropHandle, type CropRect } from './edit/crop'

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
        <button class="btn" id="crop-btn" type="button" disabled>裁剪</button>
      </div>
      <input id="pick-input" type="file" accept="image/*" hidden />
      <input id="shoot-input" type="file" accept="image/*" capture="environment" hidden />
      <div class="crop-bar" id="crop-bar" hidden>
        <button class="btn primary" id="crop-apply" type="button">应用裁剪</button>
        <button class="btn" id="crop-cancel" type="button">取消</button>
      </div>
      <p class="photo-info" id="photo-info"></p>
      <div class="analysis" id="analysis" hidden>
        <div class="metric"><span>平均亮度</span><b id="m-brightness">—</b><em id="m-bright-verdict"></em></div>
        <div class="metric"><span>过曝占比</span><b id="m-over">—</b><em id="m-over-verdict"></em></div>
        <div class="metric"><span>清晰度</span><b id="m-sharp">—</b><em id="m-sharp-verdict"></em></div>
        <div class="metric"><span>地平线倾角</span><b id="m-horizon">—</b><em id="m-horizon-verdict"></em></div>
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
const pickBtn = document.querySelector<HTMLButtonElement>('#pick-btn')!
const shootBtn = document.querySelector<HTMLButtonElement>('#shoot-btn')!
const cropBtn = document.querySelector<HTMLButtonElement>('#crop-btn')!
const cropBar = document.querySelector<HTMLDivElement>('#crop-bar')!
const analysisBox = document.querySelector<HTMLDivElement>('#analysis')!
const mBrightness = document.querySelector<HTMLElement>('#m-brightness')!
const mBrightVerdict = document.querySelector<HTMLElement>('#m-bright-verdict')!
const mOver = document.querySelector<HTMLElement>('#m-over')!
const mOverVerdict = document.querySelector<HTMLElement>('#m-over-verdict')!
const mSharp = document.querySelector<HTMLElement>('#m-sharp')!
const mSharpVerdict = document.querySelector<HTMLElement>('#m-sharp-verdict')!
const mHorizon = document.querySelector<HTMLElement>('#m-horizon')!
const mHorizonVerdict = document.querySelector<HTMLElement>('#m-horizon-verdict')!

let currentUrl: string | null = null
let currentImage: HTMLImageElement | null = null

async function showPhoto(file: File) {
  info.textContent = '读取照片中…'
  analysisBox.hidden = true
  try {
    const loaded: LoadedImage = await loadImageFile(file)
    if (currentUrl) URL.revokeObjectURL(currentUrl)
    currentUrl = loaded.url
    showImage(loaded.image, '')
  } catch {
    info.textContent = '这个文件好像不是图片，换一张试试。'
  }
}

/** 把一张图片显示出来，并跑三项端侧分析（曝光 / 清晰度共用一次像素读取） */
function showImage(image: HTMLImageElement, note: string) {
  currentImage = image
  exitCrop()

  const analysisSize = fitSize(image.naturalWidth, image.naturalHeight, THRESHOLDS.maxAnalysisSide)
  slot.classList.add('has-photo')
  image.className = 'preview'
  image.alt = '最近一张照片'
  slot.replaceChildren(image)
  badge.textContent = '已选择'
  cropBtn.disabled = false
  info.textContent = `${note ? `${note} · ` : ''}当前 ${image.naturalWidth}×${image.naturalHeight} · 分析尺寸 ${analysisSize.width}×${analysisSize.height}（最长边 ${THRESHOLDS.maxAnalysisSide}）`

  // 端侧分析：缩放 → 画到 canvas → 读一次像素，曝光与清晰度共用
  const canvas = drawScaled(image, THRESHOLDS.maxAnalysisSide)
  const pixels = readPixels(canvas)

  const exposure = analyzeExposure(lumaFromRgba(pixels.data))
  mBrightness.textContent = exposure.brightness.toFixed(2)
  const brightVerdict = exposure.brightness < THRESHOLDS.darkBelow ? '偏暗'
    : exposure.brightness > THRESHOLDS.brightAbove ? '偏亮' : '正常'
  mBrightVerdict.textContent = brightVerdict
  mBrightVerdict.classList.toggle('warn', brightVerdict !== '正常')

  mOver.textContent = `${(exposure.overexposed * 100).toFixed(1)}%`
  const overVerdict = exposure.overexposed > THRESHOLDS.overexposedRatio ? '过曝偏多' : '正常'
  mOverVerdict.textContent = overVerdict
  mOverVerdict.classList.toggle('warn', overVerdict !== '正常')

  const gray = grayFromRgba(pixels.data)
  const sharpVar = laplacianVariance(gray, canvas.width, canvas.height)  
  mSharp.textContent = sharpVar.toFixed(1)
  const sharpVerdict = sharpVar < THRESHOLDS.sharpBelow ? '偏糊' : '正常'
  mSharpVerdict.textContent = sharpVerdict
  mSharpVerdict.classList.toggle('warn', sharpVerdict !== '正常')

    const horizon = detectHorizon(gray, canvas.width, canvas.height)
  if (horizon.found) {
    const sign = horizon.angleDeg > 0 ? '+' : ''
    mHorizon.textContent = `${sign}${horizon.angleDeg.toFixed(1)}°`
    const tilted = Math.abs(horizon.angleDeg) > THRESHOLDS.horizonTiltAbove
    mHorizonVerdict.textContent = tilted
      ? (horizon.angleDeg > 0 ? '左高右低' : '左低右高')
      : '基本水平'
    mHorizonVerdict.classList.toggle('warn', tilted)
  } else {
    mHorizon.textContent = '未检测到'
    mHorizonVerdict.textContent = '没有明显水平线'
    mHorizonVerdict.classList.remove('warn')
  }

  analysisBox.hidden = false
}

/* ------------------------------ 裁剪（二次取景） ------------------------------ */

let cropLayer: HTMLDivElement | null = null
let cropBox: HTMLDivElement | null = null
let cropRect: CropRect = { x: 0, y: 0, w: 1, h: 1 }

function paintCropBox() {
  if (!cropBox) return
  cropBox.style.left = `${cropRect.x * 100}%`
  cropBox.style.top = `${cropRect.y * 100}%`
  cropBox.style.width = `${cropRect.w * 100}%`
  cropBox.style.height = `${cropRect.h * 100}%`
}

function enterCrop() {
  if (!currentImage || cropLayer) return
  cropRect = { x: 0, y: 0, w: 1, h: 1 }

  const layer = document.createElement('div')
  layer.className = 'crop-layer'
  layer.innerHTML = `
    <div class="crop-box" id="crop-box">
      <span class="crop-handle nw" data-handle="nw"></span>
      <span class="crop-handle ne" data-handle="ne"></span>
      <span class="crop-handle sw" data-handle="sw"></span>
      <span class="crop-handle se" data-handle="se"></span>
    </div>`
  slot.appendChild(layer)
  cropLayer = layer
  cropBox = layer.querySelector<HTMLDivElement>('#crop-box')!
  paintCropBox()

  let drag: { kind: CropHandle | 'move'; sx: number; sy: number; rect: CropRect } | null = null

  cropBox.addEventListener('pointerdown', (ev) => {
    const target = ev.target as HTMLElement
    const handle = (target.dataset.handle ?? 'move') as CropHandle | 'move'
    drag = { kind: handle, sx: ev.clientX, sy: ev.clientY, rect: { ...cropRect } }
    cropBox!.setPointerCapture(ev.pointerId)
    ev.preventDefault()
  })
  cropBox.addEventListener('pointermove', (ev) => {
    if (!drag) return
    const r = slot.getBoundingClientRect()
    const dx = (ev.clientX - drag.sx) / r.width
    const dy = (ev.clientY - drag.sy) / r.height
    cropRect = drag.kind === 'move'
      ? moveCrop(drag.rect, dx, dy)
      : resizeCrop(drag.rect, drag.kind, dx, dy)
    paintCropBox()
  })
  cropBox.addEventListener('pointerup', () => { drag = null })
  cropBox.addEventListener('pointercancel', () => { drag = null })

  cropBar.hidden = false
  cropBtn.hidden = true
  pickBtn.disabled = true
  shootBtn.disabled = true
  badge.textContent = '裁剪中'
}

function exitCrop() {
  if (cropLayer) {
    cropLayer.remove()
    cropLayer = null
    cropBox = null
  }
  cropBar.hidden = true
  cropBtn.hidden = false
  pickBtn.disabled = false
  shootBtn.disabled = false
  if (currentImage) badge.textContent = '已选择'
}

async function applyCrop() {
  if (!currentImage) return
  const canvas = cropToCanvas(currentImage, cropRect, THRESHOLDS.maxAnalysisSide)
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('裁剪失败'))), 'image/png')
  })
  const url = URL.createObjectURL(blob)
  const next = new Image()
  next.src = url
  await next.decode()
  if (currentUrl) URL.revokeObjectURL(currentUrl)
  currentUrl = url
  exitCrop()
  showImage(next, '已裁剪')
}

document.querySelector<HTMLButtonElement>('#pick-btn')!.addEventListener('click', () => pickInput.click())
document.querySelector<HTMLButtonElement>('#shoot-btn')!.addEventListener('click', () => shootInput.click())
cropBtn.addEventListener('click', enterCrop)
document.querySelector<HTMLButtonElement>('#crop-cancel')!.addEventListener('click', exitCrop)
document.querySelector<HTMLButtonElement>('#crop-apply')!.addEventListener('click', () => { void applyCrop() })

for (const input of [pickInput, shootInput]) {
  input.addEventListener('change', () => {
    const file = input.files?.[0]
    if (file) void showPhoto(file)
    input.value = ''
  })
}
