# 网站维护

## 内容与页面

首页路由由 _pages/about.md 定义，_layouts/landing.html 读取 _data/home.yml。修改首页内容优先编辑数据文件；页面结构改动编辑模板。导航由 _data/navigation.yml 提供。

资源页与随笔列表分别位于 /resources/、/all-jottings/。_jottings/ 是发布 collection，文章 URL 采用 `/jottings/<path>/`。已有文章名与图片地址保持兼容，新文章才采用小写 kebab-case 命名。

首页样式从 `assets/css/home.scss` 编译并引入 `_sass/_homepage.scss`（限定在 `.homepage`）；内页样式从 `assets/css/main.scss` 编译，品牌变量、公共外壳与共享样式位于 `_sass/_brand-tokens.scss`、`_sass/_site-shell.scss` 与 `_sass/_landing-editorial.scss`。调整前读取实际导入顺序与适用模板。

## 本地环境

Gemfile 声明 Jekyll 4.4 系列；Gemfile.lock 固定依赖版本。CI 在 .github/workflows/pages.yml 中使用 Ruby 3.2。当前 .bundle/config 将依赖安装在 vendor/bundle/。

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

Git Bash、Linux 或 WSL 可运行 `bash run_server.sh`。预览默认监听 127.0.0.1:4000。

## 检查与发布

构建通过后，按改动检查首页、资源页、随笔列表与受影响文章。视觉修改比较桌面和手机宽度，检查正文、导航锚点、图片及嵌入内容。修改目录或 exclude 后，确认 _site/ 中没有 AGENTS、CLAUDE、DESIGN、PRODUCT、维护文档或启动脚本。

主站规范域名在 `_config.yml` 中配置为 `https://junhuayao.com`，由 Cloudflare Pages 托管发布；GitHub Pages workflow（`.github/workflows/pages.yml`）在主分支推送时同步构建部署 `https://huashanjian.github.io` 镜像，PR 执行构建校验。发布产物来自 `_site/`，本地构建完成不代表线上已更新。超出 Cloudflare Pages 25 MiB 单文件上限的公开视频、数据或模型等大文件规划由 Cloudflare R2 自定义域名承载，不直接提交到本仓库。私人代理与服务器管理服务与本学术域名隔离。

引用统计由 .github/workflows/google_scholar_crawler.yaml 单独维护，结果生成在 google_scholar_crawler/results/，再发布到 google-scholar-stats 分支。修改爬虫时运行：

```sh
python -m unittest discover -s google_scholar_crawler/tests
```

GOOGLE_SCHOLAR_ID 使用 Actions secret，凭据不写入源码。

## 文件归属

| 类别 | 位置 | 版本管理与发布 |
| --- | --- | --- |
| 正式页面、图片和样式 | _pages/、_jottings/、images/、figures/、assets/、_sass/ | 随网站维护 |
| 开发与工程说明 | README.md、DESIGN.md、PRODUCT.md、docs/ | 进入 Git，排除站点发布 |
| 本地代理配置 | AGENTS.md、CLAUDE.md、.claude/、.impeccable/ | 本地保留，由 Git 忽略/exclude 与站点构建排除 |
| 本地执行脚本 | scripts/、run_server.sh | 进入 Git，排除站点发布 |
| 构建、缓存与依赖 | _site/、.jekyll-cache/、.bundle/、vendor/ | 本地生成，忽略 |
| 设计参考与截图 | 上级 references/、artifacts/ | 留在工作区，独立于网站 |

上级 tools/github-readme-stats/ 是独立辅助仓库，本站构建不需要安装它。原有模板和静态资源目录继续沿用 Jekyll 分工。
