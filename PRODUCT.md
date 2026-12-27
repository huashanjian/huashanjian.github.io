# Junhua Yao 个人网站

<!-- impeccable:product-schema 1 -->

## Platform

web

## Product Purpose

介绍 Junhua Yao 本人，呈现研究问题、文章、机制图解与 AI101 教学材料，让访客认识作者并找到想读的内容。页面以「光学观测台 / 采样视场（Optical Field）」为视觉语言，在保持个人学术气质的同时始终为内容服务。

## Capabilities and Constraints

- 沿用 Jekyll、Liquid、Markdown、SCSS 与原生 Vanilla JavaScript，保持现有文章 URL、兼容锚点、资源页及随笔列表稳定。
- 姓名、真实照片和个人介绍放在首页开头；不公开就读学校，不推断当前职位、学年或地点。
- TEA Lab 经历按 2025 年 6 月的研究实习陈述，不写成当前职位或就读关系。
- 文章正文、原图、已有研究与课程事实沿用原件；不虚构论文、成绩、客户或合作；尚未发布对应产出的研究问题如实标为 `Open inquiry`。
- 站点修改先在本地预览并核对构建结果，获发布授权后再推送。

## Brand Commitments

使用 Junhua Yao / 姚俊华及真实肖像，保留原格言“学术精神的本质恰恰是恢复人类的天真。”高反差 `4:5` 新胸像经离线烘焙并通过人工辨识度验收、开启 `hero.portrait.optic_ready: true` 后，桌面精确指针首屏默认呈现预烘焙 1-bit Dither，指针移入画框时通过 GPU 合成层光圈局部显影回清晰原照；旧照过渡期（`optic_ready: false`）、触屏、减动效与无 JavaScript 环境一律直出清晰原照。

## Evidence on Hand

- `_data/home.yml`：个人介绍、肖像开关、研究视场配置、联系方式与作品入口。
- `_data/instruments.yml`：文章内可操作机制图解注册表。
- `_jottings/`：五篇既有文章；`figures/` 保存文章原图。
- `images/self.jpg` 与 `assets/images/portrait/`：源照片及离线预烘焙多尺寸双主题肖像。
- AI101 与 World models slides：沿用资料中的公开入口。

## Product Principles

1. 先认识本人，再阅读作品。
2. 图形解释或预览具体内容，首页保持静谧与低脚本负载，可操作机制图解置于文章正文上下文。
3. 艺术感由纸面明度、光学标尺构图、文字与真实图像关系体现。
4. 已有文章、研究问题索引与联系入口在各类视口、键盘及无脚本环境下始终可用。

## Open Decisions

- 高反差 `4:5` 新胸像完成拍摄并在 `280px` 宽度通过 1-bit Dither 五官辨识度验收后，由作者将 `hero.portrait.optic_ready` 切为 `true`。
- 访客的职业构成与优先级尚未具体指定；不据此添加求职、招生或商业转化内容。
