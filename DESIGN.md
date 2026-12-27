---
tokens:
  colors:
    primary: "#2449db"
    secondary: "#141b2d"
    accent: "#2449db"
  typography:
    serif: "Source Serif 4"
    body: "Manrope"
    mono: "IBM Plex Mono"
  spacing:
    base: 4
---

# 光学观测台 / 采样视场（Optical Field）

## 色彩与表面

| 变量 | Paper | Paper 对比度 | Ink | Ink 对比度 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `--paper` | `#eef2f6` | 基准底色 | `#0d1322` | 基准底色 | 首页、外壳与浏览器主题色 |
| `--reading-paper` | `#f8f9fb` | 阅读页底色 | `#111829` | 阅读页底色 | 文章正文与检查器底面 |
| `--surface` | `#e2e8f0` | 次级底面 | `#162038` | 次级底面 | 卡片、代码底与搜索框底面 |
| `--surface-strong` | `#d5deea` | 强化底面 | `#1e2b4a` | 强化底面 | 控件悬停与激活态底面 |
| `--ink` | `#141b2d` | `15.25:1` / `16.28:1` | `#edf1f8` | `16.36:1` / `15.62:1` | 主标题与正文（`≥ 4.5:1`） |
| `--muted` | `#44516a` | `7.10:1`（`--paper`） | `#9aa8c4` | `7.74:1`（`--paper`） | 元信息、时间与图注（`≥ 4.5:1`） |
| `--accent` | `#2449db` | `6.12:1`（`--paper`） | `#7d9bff` | `7.06:1`（`--paper`） | 链接、焦点框与活跃刻度（`≥ 4.5:1`） |
| `--accent-hover` | `#1b39b2` | `8.21:1`（`--paper`） | `#a1b8ff` | `9.54:1`（`--paper`） | 精确指针悬停反馈（`≥ 4.5:1`） |
| `--on-accent` | `#f8f9fb` | `6.53:1`（`--accent`） | `#0d1322` | `7.06:1`（`--accent`） | 强调底色反白文字（`≥ 4.5:1`） |
| `--border-ui` | `#68768f` | `4.08:1`（`--paper`） | `#6b7da3` | `4.49:1`（`--paper`） | 按钮边框、单选框与状态刻度（全表面 `≥ 3:1`） |
| `--rule` | `#c2cddc` | 装饰分割线 | `#253352` | 装饰分割线 | `1px` 非交互版面细线 |
| `--signal-hazard` | `#a63412` | `≥ 4.5:1`（`--reading-paper` 及浅底徽章） | `#ff9c78` | `≥ 4.5:1`（`--reading-paper` 及浅底徽章） | 活图解告警、物理下限与冲突状态 |
| `--signal-safe` | `#156648` | `≥ 4.5:1`（`--reading-paper` 及浅底徽章） | `#5fd6a8` | `≥ 4.5:1`（`--reading-paper` 及浅底徽章） | 活图解安全到达与正反馈状态 |
| `--stage-dark` | `#141b2d` | 页脚底色 | `#060911` | 页脚底色 | `.site-footer` 深色封底 |
| `--stage-ink` | `#eef2f8` | `15.27:1` | `#eef2f8` | `17.52:1` | 页脚主文字（`≥ 4.5:1`） |
| `--stage-muted` | `#9aa7bf` | `7.07:1` | `#9aa7bf` | `8.11:1` | 页脚辅助文字（`≥ 4.5:1`） |
| `--stage-accent` | `#7a98ff` | `6.34:1` | `#7a98ff` | `7.28:1` | 页脚强调链接与焦点（`≥ 4.5:1`） |
| `--stage-rule` | `rgb(232 237 242 / .18)` | 装饰细线 | `rgb(232 237 242 / .18)` | 装饰细线 | 页脚非交互分隔线 |

Paper 为默认主题。页头内联脚本在样式加载前读取 `site-theme`，同步写入 `html[data-theme]` 与 `theme-color`。主题切换派发 `site:themechange` 事件，驱动肖像双主题预烘焙图源与活图解配色同步更新。打印介质（`@media print`）统一将全部表面、文字与状态变量重置为亮纸深墨（`color-scheme: light`），确保 Ink 主题打印及内联 SVG 仍输出白底黑字。

## 字体与零第三方静态资源

全站收敛为三套字体角色，全部以本地自托管 WOFF2（`assets/fonts/`）提供，数学排版采用本地自托管 KaTeX `0.16.21`（`assets/vendor/katex/`，仅保留 WOFF2 字体），全站零第三方网络请求：

| 角色 | CSS 变量 | 本地 WOFF2 文件与加载范围 | 用途 |
| --- | --- | --- | --- |
| 编辑衬线 | `--font-serif` | `source-serif-4-latin.woff2`（`opsz 8..60`, `wght 400..600`）+ `noto-serif-sc-500.woff2`（`wght 500..600` 子集，覆盖「姚俊华」「文章」「资源」与固定格言） | 英文显示标题、首屏署名、文章主标题、页尾落款、归档与资源页中文副标题及固定格言 |
| 界面无衬线 | `--font-body` | `manrope-latin.woff2`（`wght 400..600`）配系统中文无衬线回退 | 正文叙述、导航链接、按钮标签、研究问题说明与中文常规界面文字（`18px` 以下字重 `≥ 400`） |
| 等宽刻度 | `--font-mono` | `ibm-plex-mono-400.woff2`、`ibm-plex-mono-500.woff2` | 日期、编号刻度（`01`–`04`）、活图解读数、代码块、命令面板快捷键与 BibTeX，全局启用 `tabular-nums` |

## 顶部光学标尺栏与命令面板

首页与所有内页共用同一 `3.5rem`（`56px`）`position: sticky; top: 0` 顶栏，桌面宽屏外缘配 `6px` 十字准星刻度装饰。首页首屏顶栏透明融入视场，滚动离开首屏或键盘聚焦进入时仅过渡背景色与 `1px` 底线，零位移、零 CLS。

- 左槽：双语署名 `Junhua Yao` / `姚俊华`。
- 中槽：桌面端主导航（`≥ 48rem` 可见）；`Papers` 仅在 `_data/publications.yml` 非空时显示。
- 右槽：`Search`（打开命令面板，快捷键 `⌘K`、`Ctrl+K`，遵循 WCAG 2.2 §2.1.4 禁用单键全局劫持，支持即时筛选文章、资源与站点快捷指令）与 `Paper / Ink`（`aria-pressed`）独立按钮；窄屏（`< 48rem`）显示原生 `<details>/<summary>` `Menu` 抽屉，与桌面主导航在非激活断点互斥隐藏，无 JavaScript 时同样可用。

## 肖像光学观测台与离线预烘焙

肖像通过本地脚本 `scripts/bake_portrait.py` 确定性裁切为 `4:5` 竖幅并生成 12 个像素 `1:1` 重合的静态文件，存放于 `assets/images/portrait/`：

- 原照：`portrait-raw-{400,800}.webp` 与 `.jpg` 回退；
- Atkinson 1-bit Dither 双主题无损 WebP：`portrait-dither-{paper,ink}-{400,800}.webp`（Paper 与 Ink 独立影调曲线）；
- 边缘增强双主题调色板 ASCII WebP：`portrait-ascii-{paper,ink}-{400,800}.webp`（`96×76` 网格、17 阶实测密度字符集、Sobel 轮廓增强与 16 级调色板）。

首页头部防闪烁脚本结合 `site-theme`、`hero.portrait.optic_ready`、精确指针与减动效媒体查询计算唯一首帧图源并动态插入唯一 `<link rel="preload" as="image">`，画框内同步脚本直接落图，零双次请求与首帧闪切。

桌面精确指针、非减动效且 `optic_ready: true` 时，指针移入 `.portrait-frame` 激活固定 `168px` 直径的 `.portrait-lens` 圆形光圈（外圈使用 `box-shadow: inset 0 0 0 1px var(--accent)`，不设 CSS `border`），采用一阶指数平滑（first-order exponential smoothing）驱动外层 `translate3d(dx, dy, 0)` 与内层反向 `translate3d(-dx, -dy, 0)`，局部显影与底层像素 `1:1` 重合，并支持点击画框或键盘按钮锁定 / 解除光圈位置（click-to-lock）。画框下方 `role="radiogroup"` 提供 `Photo`、`Dither`、`ASCII` 手动切换；触屏、减动效或 `.no-js` 环境直出清晰原照。

## 首页构图与四档视口

全部响应式断点使用 `rem` 定义，保障 `200%` 字体缩放下自然重排无截断：

- `≥ 80rem`（标准宽屏）：12 列光学网格。左 4 列放双语署名、简介、联系链接与 `#experience` 完整实习行（`2025.06 — Intern researcher, TEA Lab, Tsinghua University`）；中 5 列放 `4:5` 肖像画框与切换条；右 3 列放 Observatory 索引（直链 `#research-q1..q4`）；底通栏放中文格言与向下锚点。`#outputs` 采用 3 幕精选陈列（`World Model Musings`、`Diffusion Policy Meets RL`、`Where Does Embodied AI Go from Here?`）直接挂载 3 项按需懒加载活图解（`wm-rollout`、`dp-manifold`、`contact-probe`），下方附 `#resources` 紧凑条带。
- `≥ 80rem` 且 `max-height: 48rem`（矮桌面）：肖像高度收束至 `clamp(350px, 46svh, 420px)`，保证 `4:5` 显示宽度 `≥ 280px`，允许轻微下滚。
- `48rem`–`79.99rem`（平板竖屏）：上区 2 列（左身份、右肖像），下区横向精选与格言。
- `< 48rem`（手机竖屏）：单列纵向文档流，所有交互目标 `≥ 44×44px`，零横向溢出。

## 研究观测台（Research Observatory）

首页 `#research` 区块由 `_includes/research-field.html` 在构建期聚合 10 篇 `_jottings/` 文章、`_data/publications.yml` 与 `_data/home.yml` 的 `featured_outputs`，按规范相对 `url` 去重，并在桌面端提供实时 `Inspector | Matrix` 视图切换：

- `Inspector`（默认，无 JS 自动退化为原生 `<details>` 列表）：左栏 `role="tablist"` 列出 `01`–`04` 研究问题与 `Practice & Perspectives` 分组，右栏独立 `role="tabpanel"` 展示关联条目与摘录/原图预览；四个研究问题均已映射对应文章。
- `Matrix`：渲染语义化 `<table>`（恒定 `Q1–Q4` 四列、纵轴按年份倒序扩展），支持 `All / Papers / Essays` 筛选与 `aria-live="polite"` 播报；无研究问题映射的教学与思辨条目独立归于表下分组，窄屏退化为纵向列表。

## 文章、活图解、引用块、图片灯箱与资源页

- **文章（10 篇）**：正文阅读区使用 `--reading-paper`，宽度上限 `65ch`，行高 `1.78`；目录用 `1px` 细线与 `2px` 群青当前节标记；KaTeX 按 front matter `math: true` 按需加载，块级公式（`.katex-display`）提供局部横滚保护；所有正文插图声明真实像素 `width`/`height` 与 `loading="lazy" decoding="async"` 消除 CLS，并支持点击打开轻量图片灯箱（Figure Lightbox，`Escape` 关闭并恢复焦点）；文末页脚内置可折叠 `Cite this note` 模块，提供自动规范键 BibTeX、纯文本引用及一键复制。
- **活图解（6 项，均为示意性模拟 / Illustrative simulation）**：通过 `_data/instruments.yml` 注册与 `_includes/instrument.html` 挂载，首屏提供静态内联 SVG 与初始读数防 CLS，`IntersectionObserver` 距视口 `200px` 懒加载零依赖 Vanilla ES Module（单模块 gzip `< 6 KB`），离屏调用 `pause()` 停止动画帧，所有交互向单一 `.visually-hidden[data-instrument-status]`（`aria-live="polite"`）播报状态，减动效下瞬时切换确定帧。6 项活图解为：
  1. `wm-rollout`（`FIG. 01 · LATENT ROLLOUT`，世界模型三学派多步推演）
  2. `dp-manifold`（`FIG. 02 · SCORE MANIFOLD`，Diffusion + RL 动作流形探索）
  3. `contact-probe`（`FIG. 03 · CONTACT PROBE`，被动视觉与主动微试探的后验收敛）
  4. `rsi-clock`（`FIG. 04 · WALL-CLOCK FLOOR`，算力加速与物理真机墙钟时间下限）
  5. `jepa-belief`（`FIG. 05 · CONTACT BELIEF`，重角箱与水杯陷阱中的接触信念更新）
  6. `wam-tradeoff`（`FIG. 06 · WAM TRADEOFF`，同数据同预算下 Hybrid VLA、Latent WAM 与 Pixel WAM 权衡）
- **归档、资源、OG 卡片与订阅分发**：
  - `/all-jottings/` 以 Writing / 文章为题，提供 Editorial 与 Index 双视图、即时筛选及顶部 `RSS feed` 入口；页脚同步提供 `RSS` 入口指向 `/feed.xml`。
  - `/resources/` 以 Resources / 资源为题，顶部配备透明 RGBA 光学微距标本与双栏 `.resource-feature`（主推 AI101 课程与核心规格），下方 `.resource-directory` 紧凑列出幻灯片、随笔系列与归档；`/404.html` 复用编辑页框架并标记 `noindex`。
  - 全站配备 13 张确定性 `1200×630` Optical Field OG 卡片（`scripts/bake_og_cards.py` -> `assets/images/og/`），覆盖首页、归档、资源与全部 10 篇随笔。
  - 边缘安全与缓存通过 Cloudflare Pages `_headers` 配置严格自源 CSP 与长效不可变字体/KaTeX 缓存；`/llms.txt` 提供结构化站点索引。

## 论文档案

[_data/publications.yml](_data/publications.yml) 的 `items` 默认为 `[]`。添加公开条目后，首页 `#papers`、顶栏 `Papers` 与研究观测台自动纳入对应论文。字段包含 `id`、`title`、`authors`、`venue`、`year`、`status`、`track`、`questions`、`preview`、可选 `instrument`、`tldr`、`teaser`、`links`、`related_blog` 与 `bibtex`。

## 交互与性能底线

- Core Web Vitals：`LCP ≤ 2.5s`（桌面目标 `< 1.2s`）、`INP ≤ 200ms`、`CLS ≤ 0.1`。
- 悬停态严格限定于 `@media (hover: hover) and (pointer: fine)`；所有可交互元素热区 `≥ 44×44px`；焦点环统一为 `2px solid var(--accent)` 与 `outline-offset: 3px`。
- `prefers-reduced-motion: reduce` 下关闭光圈显影、持续动画与跨页过渡；`.no-js` 下隐藏依赖脚本的控件并保留原生导航与内容阅读。

## 维护入口

| 对象 | 文件 |
| --- | --- |
| 色彩 Token、本地 `@font-face` 与基础规则 | [_sass/_brand-tokens.scss](_sass/_brand-tokens.scss)、[assets/fonts/](assets/fonts/) |
| 光学顶栏、移动抽屉、页脚与命令面板 | [_sass/_site-shell.scss](_sass/_site-shell.scss)、[_includes/site-header.html](_includes/site-header.html)、[_includes/site-footer.html](_includes/site-footer.html)、[_includes/site-search.html](_includes/site-search.html) |
| 头部预加载、自托管 KaTeX 与 OG 元数据 | [_includes/head/custom.html](_includes/head/custom.html)、[_includes/head.html](_includes/head.html)、[assets/vendor/katex/](assets/vendor/katex/) |
| 首页模板、肖像组件与研究观测台 | [_layouts/landing.html](_layouts/landing.html)、[_includes/portrait-optic.html](_includes/portrait-optic.html)、[_includes/research-field.html](_includes/research-field.html)、[_sass/_homepage.scss](_sass/_homepage.scss) |
| 首页事实数据、论文与活图解注册 | [_data/home.yml](_data/home.yml)、[_data/publications.yml](_data/publications.yml)、[_data/instruments.yml](_data/instruments.yml) |
| 文章、引用块、归档、资源与活图解容器 | [_layouts/jotting.html](_layouts/jotting.html)、[_layouts/all-jottings.html](_layouts/all-jottings.html)、[_layouts/editorial.html](_layouts/editorial.html)、[_includes/instrument.html](_includes/instrument.html)、[_sass/_landing-editorial.scss](_sass/_landing-editorial.scss) |
| 客户端脚本与 6 项活图解模块 | [assets/js/site-shell.js](assets/js/site-shell.js)、[assets/js/home-interactions.js](assets/js/home-interactions.js)、[assets/js/portrait-lens.js](assets/js/portrait-lens.js)、[assets/js/instruments/](assets/js/instruments/) |
| 离线资产烘焙脚本与产物 | [scripts/bake_portrait.py](scripts/bake_portrait.py)、[scripts/bake_og_cards.py](scripts/bake_og_cards.py)、[assets/images/portrait/](assets/images/portrait/)、[assets/images/og/](assets/images/og/) |
| 边缘安全头与站点索引 | [_headers](_headers)、[llms.txt](llms.txt) |
| 产品原则与工程维护 | [PRODUCT.md](PRODUCT.md)、[维护说明](docs/maintenance.md) |
