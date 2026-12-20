import { defineConfig } from 'vite'

// GitHub Pages 的项目站点地址是 https://<用户名>.github.io/light-journal/
// 所以构建时资源路径要带 /light-journal/ 前缀，否则上线后 CSS/JS 会 404。
export default defineConfig({
  base: '/light-journal/',
})