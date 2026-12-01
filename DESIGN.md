---
name: "Junhua Yao · 个人学术网站"
description: "以文字、真实照片和点阵几何呈现个人研究与教学材料。"
colors:
  ink: "#193b36"
  accent: "#a33b28"
  paper: "#f5f6f0"
  muted: "#52655e"
  rule: "#c9d2c8"
  celadon: "#e4ece5"
  diffusion-surface: "#edf0e9"
  curriculum-surface: "#e3e8bb"
  action-hover: "#2d5447"
  research-text: "#405f53"
  research-rule: "#b1c3b5"
  inverse-muted: "#c9d8cb"
  inverse-hover: "#e4e9bf"
  scrollbar: "#84998c"
  cover-copper: "#b27454"
typography:
  display:
    fontFamily: '"Source Serif 4", "Noto Serif CJK SC", "Songti SC", "SimSun", Georgia, serif'
    fontSize: "96px"
    fontWeight: 400
    lineHeight: "1.05"
    letterSpacing: "-.04em"
  featured-title:
    fontFamily: '"Source Serif 4", "Noto Serif CJK SC", "Songti SC", "SimSun", Georgia, serif'
    fontSize: "56px"
    fontWeight: 400
    lineHeight: "1.05"
    letterSpacing: "-.035em"
  headline:
    fontFamily: '"Source Serif 4", "Noto Serif CJK SC", "Songti SC", "SimSun", Georgia, serif'
    fontSize: "56px"
    fontWeight: 400
    lineHeight: "1.1"
    letterSpacing: "-.03em"
  title:
    fontFamily: '"Source Serif 4", "Noto Serif CJK SC", "Songti SC", "SimSun", Georgia, serif'
    fontSize: "36px"
    fontWeight: 400
    lineHeight: "40px"
    letterSpacing: "-.025em"
  body:
    fontFamily: '"Manrope", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif'
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "24px"
  intro:
    fontFamily: '"Manrope", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif'
    fontSize: "18px"
    fontWeight: 400
    lineHeight: "28px"
  label:
    fontFamily: '"Manrope", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif'
    fontSize: "14px"
    fontWeight: 500
    lineHeight: "20px"
  action:
    fontFamily: '"Manrope", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif'
    fontSize: "14px"
    fontWeight: 600
    lineHeight: "24px"
spacing:
  space-8: "8px"
  space-12: "12px"
  space-16: "16px"
  space-24: "24px"
  space-32: "32px"
  space-40: "40px"
  space-48: "48px"
  space-64: "64px"
  space-80: "80px"
components:
  primary-link:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.action}"
    padding: "10px 16px"
  primary-link-hover:
    backgroundColor: "{colors.action-hover}"
    textColor: "{colors.paper}"
  section-navigation:
    textColor: "{colors.muted}"
    typography: "{typography.label}"
  section-navigation-current:
    textColor: "{colors.ink}"
  world-model-cover:
    backgroundColor: "{colors.celadon}"
    width: "100%"
  diffusion-cover:
    backgroundColor: "{colors.diffusion-surface}"
    width: "100%"
  curriculum-cover:
    backgroundColor: "{colors.curriculum-surface}"
    width: "100%"
---

# Design System: Junhua Yao

## Overview

**Creative North Star: "个人研究笔记"**

首页以冷白纸色、深绿墨色和衬线标题组织个人介绍、研究文字与教学材料。真实照片保留 4:5 裁切框与既有取景；作品封面以精确的点阵几何呈现文章中的状态预测、去噪和课程名称。

文字与图像共同形成个人研究笔记的气质。页面以留白、字号差别和浅色区域分开内容，正文始终可见。此文件记录当前源码中的视觉约定；产品事实与身份约束见 [PRODUCT.md](PRODUCT.md)。

**Key Characteristics:**

- 冷白背景、深绿文字与少量朱红强调。
- Source Serif 4 标题搭配 Manrope 正文。
- 真实肖像、错落的作品版面与点阵封面。
- 细线导航状态、清楚的文字链接和少量悬停动作。

### 实现入口

| 对象 | 维护入口 |
| --- | --- |
| 首页结构 | [_layouts/landing.html](_layouts/landing.html) |
| 首页样式与编译入口 | [_sass/_homepage.scss](_sass/_homepage.scss)、[assets/css/home.scss](assets/css/home.scss) |
| 介绍、作品和研究问题 | [_data/home.yml](_data/home.yml) |
| 三种作品封面 | [_includes/home-work-visual.html](_includes/home-work-visual.html) |
| 导航当前节 | [assets/js/home-interactions.js](assets/js/home-interactions.js) |
| 简介文字测量 | [assets/js/home-text.js](assets/js/home-text.js)；[Pretext 许可](assets/js/pretext.LICENSE.txt) |
| 字体加载 | [_includes/head/custom.html](_includes/head/custom.html) 的首页分支 |

### 内页范围：沿用既有编辑式设计

资源页、文章列表与文章继续使用原有字体、阅读宽度和组件。首页专用样式不覆盖它们；内页的搜索、目录、数学排版、图片与现有链接功能保留。

| 维护对象 | 现有入口与适用范围 |
| --- | --- |
| 内页色彩、字号、间距变量 | [_sass/_brand-tokens.scss](_sass/_brand-tokens.scss) |
| 公共页眉、页脚及阅读布局 | [_sass/_site-shell.scss](_sass/_site-shell.scss)、[_includes/site-header.html](_includes/site-header.html)、[_includes/site-footer.html](_includes/site-footer.html) |
| 资源、文章列表等既有组件 | [_sass/_landing-editorial.scss](_sass/_landing-editorial.scss)，保留资源页共用规则 |
| 文章正文 | [_sass/_jotting.scss](_sass/_jotting.scss)、[_layouts/jotting.html](_layouts/jotting.html) |
| 内页字体与数学支持 | [_includes/head/custom.html](_includes/head/custom.html) 的非首页分支 |
| 搜索与文章目录 | [_includes/site-scripts.html](_includes/site-scripts.html) |

内页继续以文字阅读为中心，保持明确的标题层级、可辨引文、原图比例、适当阅读宽度与手机可用性。同时保留两项可用性要求：文章列表搜索的 hidden 状态须确实隐藏卡片、年份与空结果提示；MathJax 2 的 .MJXc-display 显示公式块在窄屏局部横向滚动，保留完整公式。内页视觉样式与文章正文沿用各自入口。

## Colors

### Primary

深绿墨色承担标题、正文、操作背景和页尾深色区域。一般链接悬停时转为朱红；主要操作保留深绿底和浅色字。

### Secondary

朱红用于交互强调和封面的动作轨迹。封面中的浅铜色描绘去噪路径，不扩展为通用正文色。

### Neutral

冷白纸色是页面底色。灰绿色用于辅助文字和分隔线；青瓷浅绿铺满研究区域，也用于世界模型封面。扩散封面采用较冷的浅灰绿，AI101 封面采用浅黄绿。页尾反白文字与其悬停色另有对应颜色，取值以文件开头的 token 为准。

## Typography

标题使用 Source Serif 4，正文、导航、日期和操作使用 Manrope；中文与字体加载失败时沿用各自的后备字体栈。姓名中的 Yao 和研究主句的后半句使用同一衬线字体的斜体。

| 用途 | 桌面排版 | 窄屏变化 |
| --- | --- | --- |
| 姓名 | 96px，行高 1.05，字距 -.04em | 依断点改为 80、72、64、52、44px；767px 及以下行高 1.02 |
| 主精选标题 | 56px，行高 1.05，字距 -.035em，最大 12ch | 1023px 及以下 44px；767px 及以下最大 16ch；379px 及以下 40px |
| 章节与次精选标题 | 36px/40px，字距 -.025em | 章节标题 32px/36px；次精选标题 30px/36px |
| 研究主句 | 56px，行高 1.1，最大 800px | 767px 及以下 40px、行高 1.12；379px 及以下 36px |
| 简介与主作品摘要 | 18px/28px，最大 66ch | 简介在 767px 及以下为 16px/26px；主作品摘要在 1023px 及以下采用该尺寸 |
| 次作品摘要与普通段落 | 16px/26px | 保持相同正文尺度 |
| 文章列表标题 | 28px/36px，字距 -.02em | 767px 及以下 26px/34px |
| 导航、文字操作 | 14px/20px 或 14px/24px | 导航在 767px 及以下 13px/20px |
| 作品类型、文章日期 | 12px/20px；日期使用等宽数字 | 保持相同层级 |

`body` token 记录页面的基础字号与行高；简介、摘要及其他具体角色按上表覆盖。标题字重为 400，导航与普通文字操作为 500，主要操作与问题小标题为 600。

## Layout

页面内容区最大 1144px，居中排列。桌面两侧至少保留 56px；1023px 及以下改为 32px，767px 及以下为 24px，379px 及以下为 20px。常用空间来自文件开头的 spacing；操作内部另有实际使用的 10px 纵向内距。

页眉把姓名放在左侧、四项导航放在右侧，以细线结束。首屏介绍与肖像并列；下方一行经历跨满内容区。桌面肖像宽 288px，依断点缩至 240、208、176、144、120px，始终保留原图的 4:5 框和 50% 60% 定位。

主精选采用左图右文，两列比例为 1.3:1；1280px 及以上间隔 64px，1279px 及以下为 48px，1023px 及以下改为 1.15:1、间隔 32px。两个次精选采用 1.2:1，宽屏间隔 64px，随后依断点缩至 48、40、32px；AI101 在桌面向下错开 64px，1023px 及以下错开 48px。767px 及以下作品改为单列；AI101 宽为所在列的 90%，靠右排列。

研究区以横向铺满的青瓷浅绿衬托主句，四个问题在桌面排成两列。Writing 采用 240px 引导列与文章列表；1023px 及以下引导列为 176px，文章日期移到标题上方。767px 及以下研究问题与 Writing 均为单列，页尾也改为纵向排列。常规章节上下各留 80px，手机为 48px。

响应式断点为最大宽度 1279、1023、879、767、559、379px；879px 的补充规则仅用于 768–879px。767px 及以下首屏将姓名与肖像保留在第一行，介绍与操作排列在其下方；559px 及以下页眉分成姓名和导航两行。

## Elevation & Depth

页面保持平面。背景色、细线与留白承担分区，没有投影层级。研究区和页尾使用扩展的同色 `box-shadow` 加 `clip-path` 横向铺色；该实现形成平面色带，不产生物体投影。

## Shapes

作品封面为直角的 8:5 矩形，原生 SVG 填满画框。操作链接也保留直角；导航以一条细线表达当前状态。分隔线为 1px，键盘焦点线为 2px、外移 5px。

点阵由精确的圆点、细线和小十字组成。它们属于作品内容：世界模型展示状态表征与可能的后继状态，扩散策略展示示范动作附近的去噪轨迹，AI101 展示课程名称。肖像不使用几何遮罩或重绘。

## Components

### 页眉导航

四项原生锚点链接通向 About、Work、Research、Writing。悬停与当前节使用深绿文字和下划线；脚本通过 `aria-current="location"` 标示当前节，点击和滚动均更新状态。页眉处于普通文档流。

### 主要操作与阅读链接

Explore my work 使用深绿底、浅色字，最小高度 44px；悬停时底色变亮。Email、Scholar、GitHub 为次一级文字链接。阅读与资源链接使用细下划线和统一的直线箭头；箭头悬停时向右上移动 3px。链接的颜色与背景过渡为 300ms，箭头为 500ms，使用同一缓出曲线。

### 作品封面

三种 `kind` 保留为 `world-model`、`diffusion`、`ai101`，共用 `hp-work-visual` 和 640×400 viewBox。每张 SVG 有独立的可访问标题和描述，不添加手机上难以辨认的小标签。世界模型封面中的未来状态组在鼠标悬停或键盘聚焦时向右移动 4px，过渡 800ms；其余封面保持静态。

### 研究问题与文章列表

研究主句直接显示完整文字，斜体强调后半句。四个问题用细线和文字层级区分。文章列表保留日期、原题、摘要与真实链接，排除已在精选中出现的两篇文章，不使用阅读序号。

### 页尾与可访问状态

页尾为深绿底，呈现联系邀请、摘要、真实邮箱和姓名。浅黄绿用于页尾链接的悬停与焦点。全页文字选中为深绿底、冷白字；滚动条使用灰绿。减少动态偏好会关闭动画、过渡和平滑滚动。所有正文在脚本运行前后均可见，跳转链接可用键盘唤出。

简介继续由 Pretext 在字体就绪、字体重新加载或尺寸变化时估计行数；段落高度由浏览器正常排版，测量结果不用于预留空行。导航脚本不接管原生锚点跳转。

## Do's and Don'ts

### Do:

- Do 沿用原照片的 4:5 裁切框和 50% 60% 定位。
- Do 用文章中的具体关系组织封面几何，保留可访问的标题和描述。
- Do 将作品类型放在作品标题之后，章节标题直接出现。
- Do 为原生链接保留键盘焦点、真实目标与当前节状态。
- Do 将首页规则限制在 `.homepage` 作用域，内页继续使用原有入口。

### Don't:

- Don't 添加无内容作用的首屏雕塑，或把整幅油画直接铺进页面。
- Don't 把艺术封面写成实验数据或研究成绩。
- Don't 恢复姓名渐变、悬浮胶囊导航或逐词显现正文。
- Don't 用整排同尺寸容器取代当前作品的主次与错落关系。
- Don't 改绘肖像，或把一次浏览器检查写成用户验收。
