# Junhua Yao · 个人学术网站

本站使用 Jekyll、Liquid 与 Markdown 维护首页、资源页和随笔。主站地址：[junhuayao.com](https://junhuayao.com)（Cloudflare Pages），GitHub Pages 同步镜像：[huashanjian.github.io](https://huashanjian.github.io)。

## 从哪里修改

| 内容 | 维护文件 |
| --- | --- |
| 产品目的、身份与内容约束 | [PRODUCT.md](PRODUCT.md) |
| 当前视觉约定 | [DESIGN.md](DESIGN.md) |
| 首页介绍、研究方向、作品和经历 | [_data/home.yml](_data/home.yml) |
| 首页路由与页面信息 | [_pages/about.md](_pages/about.md) |
| 首页布局与专用样式 | [_layouts/landing.html](_layouts/landing.html)、[_sass/_homepage.scss](_sass/_homepage.scss)、[样式编译入口](assets/css/home.scss) |
| 内页导航 | [_data/navigation.yml](_data/navigation.yml) |
| 资源页 | [_pages/resources.md](_pages/resources.md) |
| 随笔正文与原配图 | [_jottings/](_jottings/)、[figures/](figures/) |
| 页面模板与公共片段 | [_layouts/](_layouts/)、[_includes/](_includes/) |
| 内页样式 | [_sass/](_sass/)、[样式编译入口](assets/css/main.scss) |
| 作者信息、网址与构建设置 | [_config.yml](_config.yml) |

首页先介绍本人，再呈现 World Model Musings 主精选、Diffusion Policy 与 AI101 次精选、研究问题及其余文章。`home.yml` 的 `homepage.selected_work` 用 `featured` 与 `secondary` 组织主次，公用作品通过 `work_id` / `id` 复用。

首页使用 Source Serif 4 标题、Manrope 正文和冷白、深绿、青瓷浅绿配色。三张点阵封面由 [home-work-visual.html](_includes/home-work-visual.html) 按 `kind` 提供；[home-interactions.js](assets/js/home-interactions.js) 维护导航当前节；[home-text.js](assets/js/home-text.js) 使用本地 Pretext 测量简介。完整许可见 [pretext.LICENSE.txt](assets/js/pretext.LICENSE.txt)。首页样式限定在 `.homepage`，内页继续使用既有字体、组件、搜索和数学公式滚动支持。

## 本地运行

在本仓库目录中，使用已安装的 Ruby 与 Bundler：

```sh
bundle install
bundle exec jekyll serve --livereload
```

打开 [本地预览](http://127.0.0.1:4000)。生产构建命令为 `bundle exec jekyll build`，输出位于 `_site/`。修改 `_config.yml` 后须重启预览。

Windows 可运行 `./scripts/site.ps1 serve` 或 `./scripts/site.ps1 build`；脚本检查本机 Ruby，必要时使用已有的 Ubuntu-24.04 WSL 环境。详见 [环境、验证与发布](docs/maintenance.md)。

## 协作与来源

- [PRODUCT.md](PRODUCT.md)：网站目的、已有素材和持续约束。
- [DESIGN.md](DESIGN.md)：当前首页的颜色、字体、布局、交互及内页适用范围。
- [维护说明](docs/maintenance.md)：内容流向、本地运行、发布和文件归属。
- [上游模板文档](docs/upstream/README.md)：AcadHomepage 的介绍、安装说明与致谢。
- [GitHub 统计旧指南](docs/github-stats-deployment.md)：可选服务的历史参考。

本站继承 [AcadHomepage](https://github.com/RayeRen/acad-homepage.github.io)，原许可证见 [LICENSE](LICENSE)，相关上游致谢保留在模板文档中。
