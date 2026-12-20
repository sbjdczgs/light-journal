# 光影手账

> 给爱记录生活的学生——不帮你修成网红照，只帮你下一张拍得更好。

拍完一张照片，**光影手账**会告诉你这一张最值得改的一个问题（附带测出来的证据），
并用"示范编辑"让你亲眼看到改完之后的样子；每次练习都会记进你的技能档案。

## 现在到哪了

- [x] 需求与设计初稿（[docs/需求与设计初稿.md](docs/需求与设计初稿.md)）
- [ ] v0.1：拍/选一张照片 → 端侧分析 → 诊断 → 示范编辑 → 本地保存

## 怎么跑

```bash
npm install
npm run dev      # 开发：http://localhost:5173/
npm test         # 单元测试（Vitest）
npm run build    # 生产构建，输出到 dist/

## 技术方案

TypeScript + Vite + Canvas 2D（全端侧分析）· IndexedDB（本地存储）· Vitest · GitHub Pages

## 文档

- [需求与设计初稿 v0.1](docs/需求与设计初稿.md)