from pathlib import Path
import re

from PIL import Image, ImageDraw, ImageFont
import yaml

WIDTH = 1200
HEIGHT = 630

PAPER = (238, 242, 246)      # #eef2f6
PANEL = (248, 249, 251)      # #f8f9fb
INK = (20, 27, 45)           # #141b2d
MUTED = (68, 81, 106)        # #44516a
ACCENT = (36, 73, 219)       # #2449db
ACCENT_SOFT = (224, 232, 250)
RULE = (194, 205, 220)       # #c2cddc
GRID = (224, 231, 239)

SERIF_BOLD_CANDIDATES = (
    r"C:\Windows\Fonts\georgiab.ttf",
    r"C:\Windows\Fonts\georgia.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
    "/System/Library/Fonts/Supplemental/Georgia Bold.ttf",
)
SANS_CANDIDATES = (
    r"C:\Windows\Fonts\segoeui.ttf",
    r"C:\Windows\Fonts\arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
)
SANS_BOLD_CANDIDATES = (
    r"C:\Windows\Fonts\segoeuib.ttf",
    r"C:\Windows\Fonts\arialbd.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
)
MONO_CANDIDATES = (
    r"C:\Windows\Fonts\consola.ttf",
    r"C:\Windows\Fonts\CascadiaMono.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    "/System/Library/Fonts/Menlo.ttc",
)
MONO_BOLD_CANDIDATES = (
    r"C:\Windows\Fonts\consolab.ttf",
    r"C:\Windows\Fonts\consola.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
    "/System/Library/Fonts/Menlo.ttc",
)
CJK_CANDIDATES = (
    r"C:\Windows\Fonts\msyhbd.ttc",
    r"C:\Windows\Fonts\msyh.ttc",
    r"C:\Windows\Fonts\simsun.ttc",
    "/usr/share/fonts/opentype/noto/NotoSerifCJK-SemiBold.ttc",
)

ESSAY_MAP = (
    ("World Model Musings 1 On the Primal Impulse of Intelligence.md", "world-model-musings-1.png",
     "How world models anticipate action outcomes across video generation, latent prediction, and pretrained visual features."),
    ("diffusion-policy-meets-rl.md", "diffusion-policy-meets-rl.png", None),
    ("where-does-embodied-ai-go.md", "where-does-embodied-ai-go.png", None),
    ("after-jepa-world-models.md", "after-jepa-world-models.png", None),
    ("embodied-ai-has-no-rsi.md", "embodied-ai-has-no-rsi.png", None),
    ("why-wams-are-not-default.md", "why-wams-are-not-default.png", None),
    ("From Gradient Descent to Reinforcement Learning.md", "from-gradient-descent-to-rl.png", None),
    ("humanitys-ultimate-divide-in-the-age-of-ai.md", "humanitys-ultimate-divide.png", None),
    ("cs-learning-workflow.md", "cs-learning-workflow.png",
     "A Collect-Organize-Apply workflow connecting LLMs, Obsidian, and Zotero for studying computer science."),
    ("embodied-ai-2026-outlook-2027.md", "embodied-ai-2026-outlook-2027.png", None),
)


def pick_font(candidates: tuple[str, ...]) -> Path:
    for item in candidates:
        p = Path(item)
        if p.is_file():
            return p
    raise FileNotFoundError(f"未找到可用系统字体: {candidates}")


def load_fonts() -> dict[str, Path]:
    return {
        "serif_bold": pick_font(SERIF_BOLD_CANDIDATES),
        "sans": pick_font(SANS_CANDIDATES),
        "sans_bold": pick_font(SANS_BOLD_CANDIDATES),
        "mono": pick_font(MONO_CANDIDATES),
        "mono_bold": pick_font(MONO_BOLD_CANDIDATES),
        "cjk": pick_font(CJK_CANDIDATES),
    }


def draw_optical_base() -> tuple[Image.Image, ImageDraw.ImageDraw]:
    img = Image.new("RGB", (WIDTH, HEIGHT), PAPER)
    draw = ImageDraw.Draw(img)

    # 极淡光学网格标尺
    for x in range(48, WIDTH, 48):
        draw.line([(x, 0), (x, HEIGHT)], fill=GRID, width=1)
    for y in range(48, HEIGHT, 48):
        draw.line([(0, y), (WIDTH, y)], fill=GRID, width=1)

    # 内嵌纸面卡片
    pad_x, pad_y = 48, 44
    x0, y0, x1, y1 = pad_x, pad_y, WIDTH - pad_x, HEIGHT - pad_y
    draw.rectangle([x0, y0, x1, y1], fill=PANEL, outline=RULE, width=1)

    # 四角群青光学角标
    arm = 16
    for cx, cy, sx, sy in (
        (x0, y0, 1, 1),
        (x1, y0, -1, 1),
        (x0, y1, 1, -1),
        (x1, y1, -1, -1),
    ):
        draw.line([(cx, cy), (cx + sx * arm, cy)], fill=ACCENT, width=3)
        draw.line([(cx, cy), (cx, cy + sy * arm)], fill=ACCENT, width=3)

    return img, draw


def wrap_text(
    draw: ImageDraw.ImageDraw,
    text: str,
    font: ImageFont.FreeTypeFont,
    max_width: int,
    max_lines: int,
) -> list[str]:
    words = text.split()
    lines: list[str] = []
    current = ""
    for word in words:
        candidate = f"{current} {word}".strip()
        if draw.textlength(candidate, font=font) <= max_width:
            current = candidate
        else:
            if current:
                lines.append(current)
            current = word
            if len(lines) == max_lines:
                break
    if current and len(lines) < max_lines:
        lines.append(current)

    # 若文本被截断则在末行干净补省略号
    joined = " ".join(lines)
    if len(joined) < len(" ".join(words)) and lines:
        last = lines[-1]
        while last and draw.textlength(last + "…", font=font) > max_width:
            parts = last.split(" ")
            if len(parts) > 1:
                last = " ".join(parts[:-1])
            else:
                last = last[:-1]
        lines[-1] = last.rstrip(".,;: ") + "…"
    return lines


def draw_footer(draw: ImageDraw.ImageDraw, fonts: dict[str, Path], left_text: str, right_text: str) -> None:
    y_rule = 520
    draw.line([(92, y_rule), (WIDTH - 92, y_rule)], fill=RULE, width=1)
    f_mono = ImageFont.truetype(str(fonts["mono"]), 18)
    f_mono_b = ImageFont.truetype(str(fonts["mono_bold"]), 18)
    draw.text((92, y_rule + 22), left_text, fill=INK, font=f_mono_b)
    rw = draw.textlength(right_text, font=f_mono)
    draw.text((WIDTH - 92 - rw, y_rule + 22), right_text, fill=MUTED, font=f_mono)


def bake_home_card(fonts: dict[str, Path], portrait_path: Path, out_path: Path) -> None:
    img, draw = draw_optical_base()
    f_eyebrow = ImageFont.truetype(str(fonts["mono_bold"]), 18)
    f_title = ImageFont.truetype(str(fonts["serif_bold"]), 64)
    f_cjk = ImageFont.truetype(str(fonts["cjk"]), 40)
    f_body = ImageFont.truetype(str(fonts["sans"]), 28)

    left_x = 92
    draw.text((left_x, 96), "OPTICAL FIELD · PERSONAL SITE", fill=ACCENT, font=f_eyebrow)
    draw.line([(left_x, 128), (left_x + 48, 128)], fill=ACCENT, width=2)

    draw.text((left_x, 154), "Junhua Yao", fill=INK, font=f_title)
    draw.text((left_x, 238), "姚俊华", fill=MUTED, font=f_cjk)

    desc = "Embodied agents, world models, and continual learning."
    desc_lines = wrap_text(draw, desc, f_body, max_width=620, max_lines=3)
    y = 322
    for ln in desc_lines:
        draw.text((left_x, y), ln, fill=MUTED, font=f_body)
        y += 40

    # 右侧装帧真实 4:5 烘焙肖像（严格保持 4:5 比例不拉伸）
    frame_w, frame_h = 304, 380
    fx0, fy0 = WIDTH - 92 - frame_w, 96
    draw.rectangle([fx0 - 8, fy0 - 8, fx0 + frame_w + 8, fy0 + frame_h + 8], fill=PAPER, outline=RULE, width=1)
    with Image.open(portrait_path) as p_im:
        p_rgb = p_im.convert("RGB").resize((frame_w, frame_h), Image.Resampling.LANCZOS)
        img.paste(p_rgb, (fx0, fy0))
    draw.rectangle([fx0, fy0, fx0 + frame_w, fy0 + frame_h], outline=RULE, width=1)

    draw_footer(draw, fonts, "JUNHUA YAO", "junhuayao.com")
    img.save(out_path, format="PNG", optimize=True)


def bake_editorial_card(
    fonts: dict[str, Path],
    eyebrow: str,
    title: str,
    subtitle: str,
    url_label: str,
    out_path: Path,
) -> None:
    img, draw = draw_optical_base()
    f_eyebrow = ImageFont.truetype(str(fonts["mono_bold"]), 19)
    f_title = ImageFont.truetype(str(fonts["serif_bold"]), 64)
    f_body = ImageFont.truetype(str(fonts["sans"]), 30)

    left_x = 92
    draw.text((left_x, 102), eyebrow, fill=ACCENT, font=f_eyebrow)
    draw.line([(left_x, 134), (left_x + 54, 134)], fill=ACCENT, width=2)

    draw.text((left_x, 168), title, fill=INK, font=f_title)

    body_lines = wrap_text(draw, subtitle, f_body, max_width=WIDTH - 184, max_lines=3)
    y = 276
    for ln in body_lines:
        draw.text((left_x, y), ln, fill=MUTED, font=f_body)
        y += 44

    draw_footer(draw, fonts, "JUNHUA YAO · 姚俊华" if False else "JUNHUA YAO", url_label)
    img.save(out_path, format="PNG", optimize=True)


def parse_jotting_front_matter(md_path: Path) -> dict:
    txt = md_path.read_text(encoding="utf-8")
    m = re.match(r"^---\r?\n([\s\S]*?)\r?\n---", txt)
    if not m:
        raise ValueError(f"缺少 YAML front matter: {md_path}")
    return yaml.safe_load(m.group(1))


def bake_essay_card(
    fonts: dict[str, Path],
    fm: dict,
    fallback_desc: str | None,
    out_path: Path,
) -> None:
    img, draw = draw_optical_base()
    f_mono_b = ImageFont.truetype(str(fonts["mono_bold"]), 18)
    f_pill = ImageFont.truetype(str(fonts["mono_bold"]), 16)
    f_body = ImageFont.truetype(str(fonts["sans"]), 26)

    left_x = 92
    max_w = WIDTH - 184
    date_str = str(fm.get("date", ""))
    track = str(fm.get("track", "essay")).upper()
    eyebrow = f"ESSAY · {date_str}" if date_str else f"ESSAY · {track}"
    draw.text((left_x, 96), eyebrow, fill=MUTED, font=f_mono_b)

    # 右上角问题标签（Q1..Q4）或分轨标签
    questions = [str(q).upper() for q in (fm.get("questions") or [])]
    tags = questions if questions else [track]
    tx = WIDTH - 92
    for tag in reversed(tags):
        tw = draw.textlength(tag, font=f_pill)
        pw = int(tw + 24)
        ph = 30
        tx -= pw
        draw.rectangle([tx, 90, tx + pw, 90 + ph], fill=ACCENT_SOFT, outline=ACCENT, width=1)
        draw.text((tx + 12, 96), tag, fill=ACCENT, font=f_pill)
        tx -= 10

    draw.line([(left_x, 134), (left_x + 48, 134)], fill=ACCENT, width=2)

    title = str(fm["title"]).strip()
    # 按标题长度自动选择字号，保证 1–3 行清晰不溢出
    chosen_font = ImageFont.truetype(str(fonts["serif_bold"]), 48)
    title_lines: list[str] = []
    for sz in (50, 46, 42, 38):
        cand_font = ImageFont.truetype(str(fonts["serif_bold"]), sz)
        lines = wrap_text(draw, title, cand_font, max_width=max_w, max_lines=3)
        if len(lines) <= 3 and not lines[-1].endswith("…"):
            chosen_font = cand_font
            title_lines = lines
            break
    if not title_lines:
        title_lines = wrap_text(draw, title, chosen_font, max_width=max_w, max_lines=3)

    line_step = int(chosen_font.size * 1.24)
    y = 158
    for ln in title_lines:
        draw.text((left_x, y), ln, fill=INK, font=chosen_font)
        y += line_step

    desc = fm.get("description") or fallback_desc or ""
    if not desc and isinstance(fm.get("preview"), dict) and fm["preview"].get("kind") == "excerpt":
        desc = str(fm["preview"].get("ref", ""))

    if desc:
        y += 18
        avail_lines = 3 if y <= 340 else 2
        desc_lines = wrap_text(draw, str(desc).strip(), f_body, max_width=max_w, max_lines=avail_lines)
        for ln in desc_lines:
            draw.text((left_x, y), ln, fill=MUTED, font=f_body)
            y += 38

    draw_footer(draw, fonts, "JUNHUA YAO · OPTICAL FIELD", "junhuayao.com")
    img.save(out_path, format="PNG", optimize=True)


def main() -> None:
    repo = Path(__file__).resolve().parent.parent
    fonts = load_fonts()
    out_dir = repo / "assets" / "images" / "og"
    out_dir.mkdir(parents=True, exist_ok=True)

    portrait_path = repo / "assets" / "images" / "portrait" / "portrait-dither-paper-400.webp"
    if not portrait_path.is_file():
        raise FileNotFoundError(f"缺少预烘焙肖像: {portrait_path}")

    outputs: list[Path] = []

    home_out = out_dir / "home.png"
    bake_home_card(fonts, portrait_path, home_out)
    outputs.append(home_out)

    writing_out = out_dir / "writing.png"
    bake_editorial_card(
        fonts,
        eyebrow="WRITING ARCHIVE · 10 ESSAYS",
        title="Writing · Archive",
        subtitle="Ten essays and research notes on world models, embodied AI, and learning.",
        url_label="junhuayao.com/all-jottings/",
        out_path=writing_out,
    )
    outputs.append(writing_out)

    resources_out = out_dir / "resources.png"
    bake_editorial_card(
        fonts,
        eyebrow="PUBLIC MATERIALS · OPEN CURRICULUM",
        title="Resources",
        subtitle="Open teaching materials, AI101 curriculum, talks, and public notes.",
        url_label="junhuayao.com/resources/",
        out_path=resources_out,
    )
    outputs.append(resources_out)

    for md_name, png_name, fallback_desc in ESSAY_MAP:
        fm = parse_jotting_front_matter(repo / "_jottings" / md_name)
        out_path = out_dir / png_name
        bake_essay_card(fonts, fm, fallback_desc, out_path)
        outputs.append(out_path)

    for p in outputs:
        with Image.open(p) as check_im:
            assert check_im.size == (WIDTH, HEIGHT), f"尺寸错误: {p} = {check_im.size}"
        print(f"{p.name}: {WIDTH}x{HEIGHT}, {p.stat().st_size:,} bytes")
    print(f"OK: {len(outputs)} OG cards generated in {out_dir}")


if __name__ == "__main__":
    main()
