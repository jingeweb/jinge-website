# Jinge 官网

使用 Jinge 4.4、jinge-router 和 Rust 编译器构建的官方网站，目标域名为 **https://jinge.embjs.com**，通过 GitHub Pages 部署。

包含简中、繁中、英语三个完整版本：每种语言有产品首页、25 篇指南/API/路由文档、20 个可运行示例与源码查看，支持不刷新页面的语言切换、明暗主题和移动端布局。Playground 的 Rspack / WASM 前置工作记录在 [TODO.md](TODO.md)。

## 开发

使用 Node.js 26 和 pnpm 12.16.1 安装依赖。项目脚本由随开发依赖安装的 Bun 执行。依赖已从 npm 官方 registry 核对最新稳定版本，并由 lockfile 固定。

在官网仓库根目录运行以下命令。pnpm 从 npm 安装 Jinge、jinge-router 和 jinge-compiler；运行时和路由使用锁文件中指定的 4.4.0 版本。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

终端会输出本地地址。所有样式与字体均可在本地工作，不依赖第三方 CDN。

直接打开或刷新官网页面时，开发服务器只预渲染当前 URL，浏览器随后对返回的 HTML 注水。开发和构建共用首屏渲染入口。修改样式或支持 HMR 的组件时，Vite 会热更新；修改 Markdown 或路由配置时，当前页会整页刷新并重新注水。

```sh
pnpm lint       # 内容生成、TypeScript、Oxlint 类型感知检查、Oxfmt
pnpm format     # 格式化
pnpm build      # 构建客户端与服务端包，预渲染并校验各语言页面
pnpm test:ssr   # 用本机 Chrome 验证构建产物的注水与导航，可传入开发服务 URL 做同样的检查
pnpm preview    # Vite 预览构建产物
pnpm serve      # 模拟 GitHub Pages 的静态预览（含 404 回退）
```

Husky 的 pre-commit 执行 lint-staged，检查并格式化暂存的代码与内容。Oxc 不启用 React 专用规则，因为本项目使用 Jinge 的可变 VM 与生命周期。

## Tailwind 样式

官网使用 Tailwind CSS 4，通过 `@tailwindcss/vite` 编译。布局、颜色、间距、交互状态与响应式样式写在 TSX 的 utility classes 中；语义类名保留用于定位组件与交互测试。

图标统一使用 Google Material Symbols：`@iconify/tailwind4` 在构建时从本地 `@iconify-json/material-symbols` 生成 `icon-[material-symbols--name]` 工具类，产物内联 SVG 掩码，不依赖图标字体或 CDN；组件统一走 `src/components/icon.tsx` 的 `<Icon name="…" />`。

`src/style.css` 负责 Tailwind 入口、主题变量、基础规则与 Markdown 排版。主题颜色通过 `@theme inline` 注册，`dark:` 对应现有的 `data-theme="dark"`。Markdown 与代码块的结构由构建脚本生成，统一使用 `@layer components` / `@apply` 管理排版。

Tailwind 的扫描范围明确限定在官网组件、页面、入口和内容构建脚本，不扫描示例快照与生成目录。样式类名应以完整的静态字符串书写，动态切换时从完整类名中选择。Oxfmt 会根据 `src/style.css` 自动排序 Tailwind classes，也支持 `cx()`。

沿用原有基础规则，没有引入完整 Preflight 重置。`demos/` 中的教学示例仍保留各自 CSS，并在独立 iframe 中运行。

## 目录与内容

- `src/`：Jinge 页面、布局、语言切换与主题。
- `content/guide`、`content/api`、`content/router`：简中 Markdown 文档；`content/zh-TW/` 与 `content/en/` 为完整的繁中、英文文档。均使用 title / description / group 元数据。
- `intl/`：翻译源目录，见 [intl/readme.md](intl/readme.md)。`translate.csv` 管界面文案（`t()`，由 `intl-extract` 维护），`demos.csv` 管示例源码里的展示文本（由 `localizeSource` 套用）。两者都要提交。
- `demos/manifest.json`：示例的标题、描述、分类，直接按语言存放。
- `src/locale.ts`、`src/i18n.ts`、`src/switch-locale.ts`：语言路径、`intlInit` 字典加载、不刷新页面的语言切换与章节定位。
- `demos/`：从 jinge-demos 引入的源码快照与独立路由演示。来源和适配说明见 [demos/README.md](demos/README.md)。
- `scripts/content.ts`：编译 Markdown、Shiki 高亮、示例源码和示例预览入口。
- `scripts/source-i18n.ts`：校验文案完整性、生成繁中文案，并用 TypeScript AST 翻译示例的显示文本，保留标识符、导入与响应式绑定。
- `scripts/intl.ts`：跑 `intl-extract` → 填充翻译列 → `intl-compile`，产出 `intl/<locale>.tsx` 字典。
- `scripts/verify-build.ts`：检查预渲染正文、语言、404 回退与示例预览。
- `scripts/serve.ts`：模拟 Pages 的静态服务器：只按真实文件查找，未知路径返回 `404.html`，用于本地验证首页跳转。
- `public/`：CNAME、favicon、robots。

`src/generated/`、`intl/`、`site/` 都是生成目录，已被 gitignore，不应手动编辑或提交。`site/` 是 Vite 的 `root`，只放两样东西：单页入口 `site/index.html`和每个示例预览的真实 HTML（`site/<locale>/preview/<id>/index.html`，被 iframe 直接加载）。`site/dist/` 是最终发布产物。新增文档后运行 `pnpm content`；开发服务会在内容变化后重新生成并刷新。

生产构建按 URL 准备词典、路由组件与首屏数据，再在 Bun 中渲染 HTML。每种语言使用独立的 worker 和 jsdom 环境。首页、文档、生态、示例目录和示例详情在 `site/dist/<locale>/…/index.html` 均可直接访问。客户端使用 HTML 中的节点顺序表恢复事件和响应式绑定，文档正文直接复用。未知路径由 Pages 返回 `public/404.html`，浏览器随即跳转到首页。

实验渲染器要求同步组件渲染和可重现的首屏结构，两端使用同一份组件代码。流式输出、Portal 和同一进程中并发请求的状态隔离仍需单独实现。

## 多语言

| 语言             | 地址                                   |
| ---------------- | -------------------------------------- |
| 简体中文（默认） | `/zh-CN/`、`/zh-CN/guide/quick-start/` |
| 繁體中文         | `/zh-TW/`、`/zh-TW/guide/quick-start/` |
| English          | `/en/`、`/en/guide/quick-start/`       |

三种语言都有前缀。`/` 提供默认语言的预渲染首页。启用 JavaScript 后，入口优先使用已存偏好，其次使用浏览器语言。如果选中其他语言，会打开对应的静态首页。

页头的语言选择器在切换时保留当前页面、滚动位置与 query，并按章节顺序映射到对应语言的锚点；切换在客户端完成，不重新加载页面。**只有手动切换才会写入 `localStorage`（键 `jinge-locale`）**；自动判断只读取、不写入。显式带前缀的 URL 永远优先。

界面文案走 **jinge 框架自带的 i18n**：源码里写 `t('简中文案')`、带参数写 `t('你好，{name}！', { name })`。`intl/translate.csv` 是翻译的唯一来源并随仓库提交：`scripts/intl.ts` 先跑 `intl-extract` 把新文案追加成空行，然后校验每个 key 的三种语言都非空（缺翻译直接构建失败），最后 `intl-compile` 生成 `intl/<locale>.tsx`，运行时由 `intlInit` 的 `dictLoader` 按需加载。**新增文案时在 CSV 的对应列填翻译即可**，不需要改代码。

英文正文独立维护在 `content/en/`，繁中正文在 `content/zh-TW/`。新增文档时请补齐两个翻译版本；新增界面文案只需写 `t()`，并在 `locales/messages.en.json` 补一条英文。

示例保留原始文件，构建时生成各语言的独立源码、预览入口与源码展示文件，确保预览与所展示的源码一致。国际化示例本身使用 Jinge 的原生国际化能力，支持简中、繁中、英语三个字典。OpenCC 和 TypeScript AST 处理均只发生在构建阶段，不需要浏览器下载转换器。

## GitHub Pages

1. 将仓库推送到 GitHub，默认分支为 `main`。
2. 在 Settings → Pages 中将 Source 设为 **GitHub Actions**。
3. 将 Custom domain 设为 **jinge.embjs.com**。
4. 在域名服务商处，将 `jinge` 的 CNAME 指向 Pages 所属账号的 `<owner>.github.io`。
5. 域名验证与证书就绪后启用 Enforce HTTPS。

工作流在 PR 上执行校验与构建；在 main 推送或手动运行时发布 `site/dist/`。`public/CNAME` 同时进入产物。静态资源以自定义域名根路径 `/` 为基准，不用于 `<owner>.github.io/<repo>/` 子路径预览。

本地仓库目前没有配置远端。工作流、域名声明已准备好；实际推送、Pages 设置和 DNS 生效后才是线上发布完成。

## 许可

官网源码使用 AGPL-3.0，见 [LICENSE](LICENSE)。引入的示例与第三方依赖保留各自的许可声明。
