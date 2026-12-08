---
title: 实验性 SSR 与静态站点生成
description: 从官网的一篇文档和一个计数器，看 HTML 如何在构建时生成、在浏览器中恢复交互。
group: 工程
---

Jinge 4.4 提供实验性的服务端渲染（SSR）和注水（hydration）。当前主要用于静态站点生成（SSG），请勿将这套实验性能力用于生产环境中的请求时 SSR 服务。

## 官网如何生成这一页

**你正在阅读的 Jinge 官网就是用 SSG 生成的。** 运行 `pnpm build` 时，Bun 按语言和 URL 准备词典、路由组件与正文，在 jsdom 中渲染页面。例如，本页会写入 `site/dist/zh-CN/guide/ssr/index.html`。直接访问这个 URL 时，GitHub Pages 返回已有的 HTML。即便关闭 JavaScript，也能读到正文。

启用 JavaScript 后，浏览器根据同一个 URL 准备首屏，调用 `hydrate` 接管已有 DOM。此后可以打开站内搜索、切换语言或通过路由跳转。本地运行 `pnpm dev` 时，开发服务器按访问的 URL 生成 HTML，也会经过相同的注水入口。

## 如何让初值一致

打开 [SSR 计数器](/examples/ssr/)，在预览窗口查看网页源代码。构建脚本只取一次随机数，把它作为 `initialCount` 传给组件，同时写入容器的 `data-initial-count`。因此按钮可用之前，数字已经出现在 HTML 中。同一次发布的静态文件会向每位访客提供相同的初值。

浏览器通过 `Number(root.dataset.initialCount)` 读回数字，用同一个组件和初值调用 `hydrate`。点击 **+1**，计数便从刚才看到的数字继续。这里用 `Number` 是示例对数据类型的约定。较复杂的初始数据可按 JSON 序列化并在客户端解析；组件内部的随机数、时间和异步结果都需要由应用显式传递，或在渲染前准备好。

## 首屏与挂载

两端首次渲染需要产生相同的节点结构。提前加载当前路由所需的组件、数据和词典；使用 `RouterView` 时，两端都启用 `renderInitialView: true`。依赖浏览器的交互或订阅放进 `onMount`，这个钩子在浏览器注水后执行，构建 HTML 时会跳过它。

参阅[运行时 API](/api/runtime/#rendertohtml)、[路由 API](/api/router/#createrouter)和[构建与部署](/guide/deployment/)。
