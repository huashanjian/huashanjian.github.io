# 网站维护

## 内容与页面

首页路由由 `_pages/about.md` 定义，`_layouts/landing.html` 读取 `_data/home.yml`。修改首页内容优先编辑数据文件；页面结构改动编辑模板。导航由 `_data/navigation.yml` 提供。

资源页与随笔列表分别位于 `/resources/`、`/all-jottings/`。`_jottings/` 是发布 collection，当前包含 10 篇随笔，文章 URL 采用 `/jottings/<path>/`。已有文章名与图片地址保持兼容，新文章采用小写 kebab-case 命名。正文插图使用 Kramdown IAL 声明真实像素 `width`/`height` 与 `loading="lazy" decoding="async"`；文章页脚自动渲染 `Cite this note` BibTeX 引用块；归档页与全站页脚均提供 `/feed.xml` RSS 入口，站点根目录生成 `/llms.txt` 结构化索引。

全站字体以本地 WOFF2 存放于 `assets/fonts/`，数学公式由自托管 KaTeX `0.16.21`（`assets/vendor/katex/`）按需渲染（仅在文章 front matter 设 `math: true` 时加载），零第三方资源请求。6 项文章活图解注册于 `_data/instruments.yml`，脚本位于 `assets/js/instruments/`；13 张 `1200×630` OG 卡片由 `scripts/bake_og_cards.py` 确定性生成至 `assets/images/og/`。

首页样式从 `assets/css/home.scss` 编译并引入 `_sass/_homepage.scss`（限定在 `.homepage`）；内页样式从 `assets/css/main.scss` 编译，品牌变量、公共外壳与共享样式位于 `_sass/_brand-tokens.scss`、`_sass/_site-shell.scss` 与 `_sass/_landing-editorial.scss`。调整前读取实际导入顺序与适用模板。

## 本地环境

Gemfile 声明 Jekyll 4.4 系列；Gemfile.lock 固定依赖版本。CI 在 `.github/workflows/pages.yml` 中使用 Ruby 3.2。当前 `.bundle/config` 将依赖安装在 `vendor/bundle/`。

```sh
bundle install
bundle exec jekyll build
bundle exec jekyll serve --livereload
```

Windows 在仓库根目录调用 PowerShell 入口：

```powershell
./scripts/site.ps1 build
./scripts/site.ps1 serve
```

脚本先尝试本机 Ruby 与 Bundler；无法启动时，改用已安装的 WSL Ubuntu-24.04。可用 `-Runtime native` 或 `-Runtime wsl` 指定环境，`-Distribution` 指定其他已有发行版。脚本不安装软件，不改变系统 PATH 或项目依赖；缺少依赖时按返回错误处理。

直接使用 WSL 在仓库目录的等价构建命令：

```powershell
wsl -d Ubuntu-24.04 -- sh -lc 'JEKYLL_ENV=production bundle exec jekyll build --trace'
```

Git Bash、Linux 或 WSL 可运行 `bash run_server.sh`。预览默认监听 `127.0.0.1:4000`。

## 检查与发布

构建通过后，按改动检查首页、资源页、随笔列表、受影响文章及活图解。视觉修改比较桌面和手机宽度，检查正文、导航锚点、图片尺寸、引用复制、RSS 链接与 `/llms.txt`。修改目录或 `exclude` 后，确认 `_site/` 中包含 `_headers`、不含开发文档、维护脚本或 `*.excalidraw` 源文件。

主站规范域名在 `_config.yml` 中配置为 `https://junhuayao.com`，由 Cloudflare Pages 托管发布（响应头与缓存策略由 `_headers` 定义）；GitHub Pages workflow（`.github/workflows/pages.yml`）在主分支推送时同步构建部署 `https://huashanjian.github.io` 镜像，PR 执行构建校验。发布产物来自 `_site/`，本地构建完成不代表线上已更新。超出 Cloudflare Pages 25 MiB 单文件上限的公开视频、数据或模型等大文件规划由 Cloudflare R2 自定义域名承载，不直接提交到本仓库。

引用统计由 `.github/workflows/google_scholar_crawler.yaml` 单独维护，结果生成在 `google_scholar_crawler/results/`，再发布到 `google-scholar-stats` 分支。修改爬虫时运行：

```sh
python -m unittest discover -s google_scholar_crawler/tests
```

`GOOGLE_SCHOLAR_ID` 使用 Actions secret，凭据不写入源码。

## 文件归属

| 类别 | 位置 | 版本管理与发布 |
| --- | --- | --- |
| 正式页面、图片、字体、KaTeX 与样式 | `_pages/`、`_jottings/`、`images/`、`figures/`、`assets/`、`_sass/`、`llms.txt`、`_headers` | 随网站维护与发布（`*.excalidraw` 排除发布） |
| 开发与工程说明 | `README.md`、`DESIGN.md`、`PRODUCT.md`、`docs/` | 进入 Git，排除站点发布 |
| 本地执行与烘焙脚本 | `scripts/`、`run_server.sh` | 进入 Git，排除站点发布 |
| 构建、缓存与依赖 | `_site/`、`.jekyll-cache/`、`.bundle/`、`vendor/` | 本地生成，忽略 |
