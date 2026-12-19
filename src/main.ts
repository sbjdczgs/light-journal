import './style.css'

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
      <div class="card-head"><span>最近一张</span><span class="badge">下一步接入</span></div>
      <div class="placeholder">
        <p>还没有照片</p>
        <span>下一步会在这里放「选择照片」</span>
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