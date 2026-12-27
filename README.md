# Junhua Yao · 个人学术网站

本站使用 Jekyll、Liquid、Markdown、SCSS 与原生 Vanilla JavaScript 维护首页、资源页、4 项文章活图解与 9 篇随笔。主站地址：[junhuayao.com](https://junhuayao.com)（Cloudflare Pages），GitHub Pages 同步镜像：[huashanjian.github.io](https://huashanjian.github.io)。

## 从哪里修改

| 内容 | 维护文件 |
| --- | --- |
| 产品目的、身份与内容约束 | [PRODUCT.md](PRODUCT.md) |
| 光学观测台设计系统规范 | [DESIGN.md](DESIGN.md) |
| 首页介绍、肖像开关、研究观测台与精选作品 | [_data/home.yml](_data/home.yml) |
| 论文档案数据 | [_data/publications.yml](_data/publications.yml) |
| 文章活图解注册表（4 项） | [_data/instruments.yml](_data/instruments.yml) |
| 首页路由与页面信息 | [_pages/about.md](_pages/about.md) |
| 首页布局、肖像观测台与研究观测台组件 | [_layouts/landing.html](_layouts/landing.html)、[_includes/portrait-optic.html](_includes/portrait-optic.html)、[_includes/research-field.html](_includes/research-field.html)、[_sass/_homepage.scss](_sass/_homepage.scss) |
| 活图解容器与 ES Module | [_includes/instrument.html](_includes/instrument.html)、[assets/js/instruments/](assets/js/instruments/) |
| 离线肖像烘焙脚本与预烘焙资产 | [scripts/bake_portrait.py](scripts/bake_portrait.py)、[assets/images/portrait/](assets/images/portrait/) |
| 内页导航与资源页 | [_data/navigation.yml](_data/navigation.yml)、[_pages/resources.md](_pages/resources.md) |
| 随笔正文（9 篇）与配图 | [_jottings/](_jottings/)、[figures/](figures/) |
| 全站样式与客户端交互（命令面板、图片灯箱、光圈、观测台） | [_sass/](_sass/)、[assets/js/site-shell.js](assets/js/site-shell.js)、[assets/js/home-interactions.js](assets/js/home-interactions.js)、[assets/js/portrait-lens.js](assets/js/portrait-lens.js) |
| 作者信息、RSS/Atom Feed 与构建排除项 | [_config.yml](_config.yml) |

## 肖像预烘焙与启用流程

首页肖像观测台使用本地脚本离线生成 12 个像素 `1:1` 重合的静态图像（原照 `400/800` WebP/JPG、Paper/Ink 独立影调 Atkinson 1-bit Dither 双主题无损 WebP、密度校准等宽符号 `50×40` 4 级调色板 ASCII 双主题无损 WebP）：

```sh
python scripts/bake_portrait.py --input images/self.jpg --out assets/images/portrait --verify
```

更换高反差 `4:5` 新胸像时，可按构图调整 `--focus-x`、`--focus-y`、`--crop-scale` 与 `--font` 参数重新烘焙并执行 `--verify` 校验尺寸、体积预算及 Ink 暗底像素占比。确认 `portrait-dither-paper-400.webp` 与 `portrait-dither-ink-400.webp` 在 `280px` 宽度下五官清晰可辨后，通过 [_data/home.yml](_data/home.yml) 的 `hero.portrait.optic_ready` 控制是否启用桌面精确指针默认 Dither、弹簧光圈显影与点击锁定（click-to-lock）。

## 研究观测台与活图解扩展

- **研究观测台视图**：首页 `#research` 默认以 `Inspector` 双栏检查器呈现，并在桌面端提供实时 `Inspector | Matrix` 视图切换，无 JavaScript 时自动退化为原生 `<details>` 列表；[_data/home.yml](_data/home.yml) 中的 `research_field.layout` 控制初始默认态。
- **新增文章与论文元数据**：在 `_jottings/*.md` front matter 或 `_data/publications.yml` 条目中填写 `track`（`research | discourse | practice`）、`questions`（`[q1..q4]` 或 `[]`）、`preview`（`{ kind: svg_static | figure | excerpt, ref }`）及可选 `math: true`（按需加载 MathJax）。
- **文章活图解**：当前内置 4 项零依赖 Vanilla ES Module（单模块 gzip `< 6 KB`）：`wm-rollout`、`dp-manifold`、`contact-probe` 与 `rsi-clock`。新增活图解时，在 [_data/instruments.yml](_data/instruments.yml) 注册 `id`、`spec_tag`、`title`、`caption` / `caption_html`、`initial_readout`、`module` 与 `aria_label`，在 `assets/js/instruments/<id>.js` 导出 `mountInstrument(root, { reducedMotion, onStatusChange })` 并返回 `{ pause, resume, destroy }`，随后在正文以 `{% include instrument.html id='<id>' %}` 嵌入。

## 本地运行与验证

在本仓库目录中，使用已安装的 Ruby 与 Bundler：

```sh
bundle install
bundle exec jekyll serve --livereload
```

打开 [本地预览](http://127.0.0.1:4000)。生产构建命令为 `bundle exec jekyll build`，输出位于 `_site/`。修改 `_config.yml` 后须重启预览。

Windows 可运行 `./scripts/site.ps1 serve` 或 `./scripts/site.ps1 build`；脚本检查本机 Ruby，必要时调用本地 Ubuntu-24.04 WSL 环境。既有 Python 测试运行命令：

```sh
python -m unittest discover -s google_scholar_crawler/tests
```

详见 [环境、验证与发布](docs/maintenance.md)。

## 协作与来源

- [PRODUCT.md](PRODUCT.md)：网站目的、已有素材和持续约束。
- [DESIGN.md](DESIGN.md)：全站色彩对比度、字体角色、肖像观测台、研究观测台、活图解、命令面板与图片灯箱规范。
- [维护说明](docs/maintenance.md)：内容流向、本地运行、发布和文件归属。
- [上游模板文档](docs/upstream/README.md)：AcadHomepage 的介绍、安装说明与致谢。
- [GitHub 统计旧指南](docs/github-stats-deployment.md)：可选服务的历史参考。

本站继承 [AcadHomepage](https://github.com/RayeRen/acad-homepage.github.io)，原许可证见 [LICENSE](LICENSE)，相关上游致谢保留在模板文档中。
