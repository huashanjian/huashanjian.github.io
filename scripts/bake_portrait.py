import argparse
import math
from pathlib import Path
import sys

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps

ASPECT_W = 4
ASPECT_H = 5
SIZES = (400, 800)

PAPER_FG = (20, 27, 45)      # #141b2d
PAPER_BG = (238, 242, 246)   # #eef2f6
INK_FG = (200, 212, 230)     # #c8d4e6
INK_BG = (13, 19, 34)        # #0d1322

ASCII_COLS = 96
ASCII_ROWS = 76
ASCII_RAMP_SIZE = 17
ASCII_PALETTE_LEVELS = 16
ASCII_CANDIDATES = " .,:;-~=+*xnmw#M@"

DEFAULT_FONT_CANDIDATES = (
    r"C:\Windows\Fonts\consola.ttf",
    r"C:\Windows\Fonts\CascadiaMono.ttf",
    "/usr/share/fonts/truetype/ibm-plex/IBMPlexMono-Regular.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf",
    "/System/Library/Fonts/Menlo.ttc",
)

EXPECTED_SPECS = {
    "portrait-raw-400.webp": (400, 500, 65_000),
    "portrait-raw-800.webp": (800, 1000, 120_000),
    "portrait-raw-400.jpg": (400, 500, 65_000),
    "portrait-raw-800.jpg": (800, 1000, 140_000),
    "portrait-dither-paper-400.webp": (400, 500, 45_000),
    "portrait-dither-paper-800.webp": (800, 1000, 90_000),
    "portrait-dither-ink-400.webp": (400, 500, 45_000),
    "portrait-dither-ink-800.webp": (800, 1000, 90_000),
    "portrait-ascii-paper-400.webp": (400, 500, 55_000),
    "portrait-ascii-paper-800.webp": (800, 1000, 115_000),
    "portrait-ascii-ink-400.webp": (400, 500, 55_000),
    "portrait-ascii-ink-800.webp": (800, 1000, 115_000),
}


def resolve_font(explicit_font: str | None) -> Path:
    if explicit_font:
        font_path = Path(explicit_font)
        if not font_path.is_file():
            raise FileNotFoundError(f"指定的等宽字体不存在: {font_path}")
        return font_path
    for candidate in DEFAULT_FONT_CANDIDATES:
        path = Path(candidate)
        if path.is_file():
            return path
    raise FileNotFoundError(
        "未找到可用系统等宽字体，请通过 --font 显式传入 .ttf/.otf/.ttc 路径。"
    )


def crop_4_5(
    image: Image.Image,
    focus_x: float,
    focus_y: float,
    crop_scale: float,
) -> Image.Image:
    if not (0.0 <= focus_x <= 1.0 and 0.0 <= focus_y <= 1.0):
        raise ValueError("focus_x 与 focus_y 必须在 [0.0, 1.0] 范围内。")
    if not (0.2 <= crop_scale <= 1.0):
        raise ValueError("crop_scale 必须在 [0.2, 1.0] 范围内。")

    src_w, src_h = image.size
    target_ratio = ASPECT_W / ASPECT_H
    src_ratio = src_w / src_h

    if src_ratio > target_ratio:
        max_h = src_h
        max_w = int(round(max_h * target_ratio))
    else:
        max_w = src_w
        max_h = int(round(max_w / target_ratio))

    crop_w = max(ASPECT_W, int(round(max_w * crop_scale)))
    crop_h = max(ASPECT_H, int(round(crop_w / target_ratio)))
    if crop_h > src_h:
        crop_h = src_h
        crop_w = int(round(crop_h * target_ratio))

    center_x = focus_x * src_w
    center_y = focus_y * src_h

    left = int(round(center_x - crop_w / 2.0))
    top = int(round(center_y - crop_h / 2.0))
    left = max(0, min(src_w - crop_w, left))
    top = max(0, min(src_h - crop_h, top))

    return image.crop((left, top, left + crop_w, top + crop_h))


def prepare_luma_paper(rgb_image: Image.Image) -> Image.Image:
    # Paper 主题曲线：轻提暗部以分离黑发与背景暗檐，高光柔和滚降以保留白衣纹理，gamma 0.95
    gray = ImageOps.grayscale(rgb_image)
    gray = ImageOps.autocontrast(gray, cutoff=0.5)

    lut: list[int] = []
    for i in range(256):
        x = i / 255.0
        # gamma 0.95 温和提亮中调
        y = x ** 0.95
        # 暗部轻提（使发际线与暗背景可辨）
        shadow_lift = 0.055 * ((1.0 - x) ** 2.2)
        # 高光轻微滚降（防止白衬衫完全丢点）
        highlight_roll = 0.06 * (x ** 4.0)
        v = max(0.0, min(1.0, y + shadow_lift - highlight_roll))
        lut.append(int(round(v * 255.0)))

    toned = gray.point(lut)
    return toned.filter(ImageFilter.UnsharpMask(radius=1.2, percent=115, threshold=3))


def prepare_luma_ink(rgb_image: Image.Image) -> Image.Image:
    # Ink 主题暗房低键曲线：gamma 1.32 + 以面部 (0.50, 0.36) 为中心的宽径向暗角 + 高光肩部滚降（255 -> ~196），
    # 避免亮天空与白衣形成刺眼大白块，同时保持面部中调清晰且 #0d1322 占主导
    gray = ImageOps.grayscale(rgb_image)
    gray = ImageOps.autocontrast(gray, cutoff=0.5)
    w, h = gray.size
    src_px = list(gray.get_flattened_data())

    cx = 0.50 * w
    cy = 0.36 * h
    rx = 0.62 * w
    ry = 0.60 * h

    out_px = [0] * (w * h)
    for y in range(h):
        dy = (y - cy) / ry
        dy2 = dy * dy
        row = y * w
        for x in range(w):
            dx = (x - cx) / rx
            dist = math.sqrt(dx * dx + dy2)
            t = max(0.0, min(1.0, (dist - 0.30) / 1.15))
            smooth = t * t * (3.0 - 2.0 * t)
            vignette = 1.0 - 0.46 * smooth
            base = (src_px[row + x] / 255.0) ** 1.32
            # 柔和肩部上限：将 1.0 压至 ~0.769（约 196/255），使高光转为细腻网点而非实心白块
            shouldered = base / (1.0 + 0.30 * base)
            val = max(0.0, min(1.0, shouldered * vignette))
            out_px[row + x] = int(round(val * 255.0))

    toned = Image.new("L", (w, h))
    toned.putdata(out_px)
    return toned.filter(ImageFilter.UnsharpMask(radius=1.2, percent=120, threshold=3))


def atkinson_dither_bits(gray: Image.Image) -> list[int]:
    w, h = gray.size
    buf = [float(p) for p in gray.get_flattened_data()]
    bits = [0] * (w * h)

    for y in range(h):
        row = y * w
        for x in range(w):
            idx = row + x
            old = buf[idx]
            new = 255.0 if old >= 128.0 else 0.0
            bits[idx] = 1 if new > 0.0 else 0
            err = (old - new) / 8.0
            if err == 0.0:
                continue
            if x + 1 < w:
                buf[idx + 1] += err
            if x + 2 < w:
                buf[idx + 2] += err
            if y + 1 < h:
                next_row = idx + w
                if x > 0:
                    buf[next_row - 1] += err
                buf[next_row] += err
                if x + 1 < w:
                    buf[next_row + 1] += err
            if y + 2 < h:
                buf[idx + 2 * w] += err
    return bits


def render_dither_image(
    bits: list[int],
    size: tuple[int, int],
    dark_color: tuple[int, int, int],
    light_color: tuple[int, int, int],
) -> Image.Image:
    # 采用 2 色调色板输出，显著压低无损 WebP 体积且保持严格双色
    img = Image.new("P", size)
    img.putpalette([*dark_color, *light_color] + [0, 0, 0] * 254)
    img.putdata(bits)
    return img


def build_calibrated_ascii_ramp(font_path: Path, count: int = ASCII_RAMP_SIZE) -> str:
    # 在目标等宽字体中实测候选字形的像素墨水覆盖率，按密度均匀采样生成阶梯
    probe_w, probe_h = 32, 40
    font = ImageFont.truetype(str(font_path), 28)
    measured: list[tuple[float, str]] = []
    seen: set[str] = set()

    for ch in ASCII_CANDIDATES:
        if ch in seen:
            continue
        seen.add(ch)
        canvas = Image.new("L", (probe_w, probe_h), 0)
        draw = ImageDraw.Draw(canvas)
        if ch != " ":
            draw.text((probe_w / 2.0, probe_h / 2.0), ch, fill=255, font=font, anchor="mm")
        density = sum(canvas.get_flattened_data()) / (255.0 * probe_w * probe_h)
        measured.append((density, ch))

    measured.sort(key=lambda item: (item[0], item[1]))
    min_d = measured[0][0]
    max_d = measured[-1][0]
    if max_d <= min_d:
        raise RuntimeError("字体墨水覆盖率测量失败，无法构建 ASCII 密度阶梯。")

    selected: list[tuple[float, str]] = []
    used: set[str] = set()
    for step in range(count):
        target = min_d + (max_d - min_d) * (step / (count - 1))
        best = min(
            (item for item in measured if item[1] not in used),
            key=lambda item: abs(item[0] - target),
        )
        used.add(best[1])
        selected.append(best)

    # 严格按实测墨水覆盖率降序排列（最满墨 -> 空格），确保亮度单调
    selected.sort(key=lambda item: (item[0], item[1]), reverse=True)
    return "".join(ch for _, ch in selected)


def build_tonal_palette(
    bg_color: tuple[int, int, int],
    fg_color: tuple[int, int, int],
    levels: int = ASCII_PALETTE_LEVELS,
) -> list[int]:
    palette: list[int] = []
    denom = float(levels - 1)
    for level in range(levels):
        alpha = level / denom
        r = int(round(bg_color[0] * (1.0 - alpha) + fg_color[0] * alpha))
        g = int(round(bg_color[1] * (1.0 - alpha) + fg_color[1] * alpha))
        b = int(round(bg_color[2] * (1.0 - alpha) + fg_color[2] * alpha))
        palette.extend([r, g, b])
    return palette + [0, 0, 0] * (256 - levels)


def compute_sobel_edges(grid: list[float], cols: int, rows: int) -> list[float]:
    mags = [0.0] * (cols * rows)
    max_mag = 0.0
    for r in range(1, rows - 1):
        row = r * cols
        up = (r - 1) * cols
        dn = (r + 1) * cols
        for c in range(1, cols - 1):
            gx = (
                -grid[up + c - 1]
                + grid[up + c + 1]
                - 2.0 * grid[row + c - 1]
                + 2.0 * grid[row + c + 1]
                - grid[dn + c - 1]
                + grid[dn + c + 1]
            )
            gy = (
                -grid[up + c - 1]
                - 2.0 * grid[up + c]
                - grid[up + c + 1]
                + grid[dn + c - 1]
                + 2.0 * grid[dn + c]
                + grid[dn + c + 1]
            )
            mag = math.hypot(gx, gy)
            mags[row + c] = mag
            if mag > max_mag:
                max_mag = mag
    if max_mag <= 1e-6:
        return mags
    inv_max = 1.0 / max_mag
    return [m * inv_max for m in mags]


def face_mask_weight(nx: float, ny: float) -> float:
    # 以面部 (0.49, 0.37) 为中心、半轴 (0.14, 0.14) 的柔和椭圆权重，用于精细增强五官可读性
    d = math.hypot((nx - 0.49) / 0.14, (ny - 0.37) / 0.14)
    if d <= 0.75:
        return 1.0
    if d >= 1.35:
        return 0.0
    t = (d - 0.75) / 0.60
    return 1.0 - t * t * (3.0 - 2.0 * t)


def prepare_ascii_luma_paper(rgb_image: Image.Image) -> Image.Image:
    # ASCII Paper 专用亮度图：轻度局部锐化 + 面部椭圆区域温和增强局部对比度（保持脸颊洁净）
    gray = ImageOps.grayscale(rgb_image)
    gray = ImageOps.autocontrast(gray, cutoff=0.5)
    sharpened = gray.filter(ImageFilter.UnsharpMask(radius=1.4, percent=125, threshold=2))
    w, h = sharpened.size
    src_px = list(sharpened.get_flattened_data())
    out_px = [0] * (w * h)
    for y in range(h):
        ny = y / float(h)
        row = y * w
        for x in range(w):
            v = float(src_px[row + x])
            fm = face_mask_weight(x / float(w), ny)
            if fm > 0.0:
                v = 165.0 + (v - 165.0) * (1.0 + 0.18 * fm)
            out_px[row + x] = max(0, min(255, int(round(v))))
    out = Image.new("L", (w, h))
    out.putdata(out_px)
    return out


def prepare_ascii_luma_ink(rgb_image: Image.Image) -> Image.Image:
    # ASCII Ink 专用暗房亮度图：主体聚光 + 顶部亮天空（含 y < 0.25 额外压暗）平滑衰减 + 面部 +10% 提亮分离
    gray = ImageOps.grayscale(rgb_image)
    gray = ImageOps.autocontrast(gray, cutoff=0.5)
    w, h = gray.size
    src_px = list(gray.get_flattened_data())

    cx = 0.50 * w
    cy = 0.42 * h
    rx = 0.56 * w
    ry = 0.52 * h

    out_px = [0] * (w * h)
    for y in range(h):
        ny = y / float(h)
        dy = (y - cy) / ry
        dy2 = dy * dy
        if ny < 0.30:
            sky_t = (0.30 - ny) / 0.30
            sky_rolloff = 1.0 - 0.78 * (sky_t * sky_t * (3.0 - 2.0 * sky_t))
        else:
            sky_rolloff = 1.0
        if ny < 0.25:
            top_t = (0.25 - ny) / 0.25
            sky_rolloff *= 1.0 - 0.22 * (top_t * top_t * (3.0 - 2.0 * top_t))
        row = y * w
        for x in range(w):
            nx = x / float(w)
            dx = (x - cx) / rx
            dist = math.sqrt(dx * dx + dy2)
            t = max(0.0, min(1.0, (dist - 0.24) / 0.96))
            smooth = t * t * (3.0 - 2.0 * t)
            spotlight = 1.0 - 0.62 * smooth
            base = (src_px[row + x] / 255.0) ** 1.30
            shouldered = base / (1.0 + 0.28 * base)
            fm = face_mask_weight(nx, ny)
            face_gain = 1.0 + 0.10 * fm
            val = max(0.0, min(1.0, shouldered * spotlight * sky_rolloff * face_gain))
            out_px[row + x] = int(round(val * 255.0))

    toned = Image.new("L", (w, h))
    toned.putdata(out_px)
    return toned.filter(ImageFilter.UnsharpMask(radius=1.4, percent=125, threshold=2))


def render_ascii_canvas(
    gray_800: Image.Image,
    font_path: Path,
    ramp: str,
    is_ink: bool,
) -> Image.Image:
    w, h = gray_800.size
    cell_w = w / ASCII_COLS
    cell_h = h / ASCII_ROWS

    sampled = gray_800.resize((ASCII_COLS, ASCII_ROWS), Image.Resampling.BOX)
    pixels = [float(p) for p in sampled.get_flattened_data()]
    edges = compute_sobel_edges(pixels, ASCII_COLS, ASCII_ROWS)

    font_size = max(10, int(round(cell_h * 0.94)))
    font = ImageFont.truetype(str(font_path), font_size)

    canvas = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(canvas)
    ramp_len = len(ramp) - 1

    for r in range(ASCII_ROWS):
        cy = (r + 0.5) * cell_h
        row_offset = r * ASCII_COLS
        for c in range(ASCII_COLS):
            idx = row_offset + c
            raw_val = pixels[idx]
            edge = edges[idx]
            if not is_ink:
                fm = face_mask_weight((c + 0.5) / ASCII_COLS, (r + 0.5) / ASCII_ROWS)
                edge_gain = 48.0 * (1.0 + 0.35 * fm)
                val = max(0.0, raw_val - edge_gain * edge)
                if val >= 238.0:
                    continue
                darkness = 1.0 - (val / 255.0)
                ch = ramp[int(round((val / 255.0) * ramp_len))]
                if ch == " ":
                    continue
                ink = int(round(255.0 * (0.28 + 0.72 * darkness)))
            else:
                val = min(255.0, raw_val + 36.0 * edge)
                if val <= 20.0:
                    continue
                brightness = val / 255.0
                inv_val = 255.0 - val
                ch = ramp[int(round((inv_val / 255.0) * ramp_len))]
                if ch == " ":
                    continue
                ink = int(round(255.0 * (0.18 + 0.82 * brightness)))
            cx = (c + 0.5) * cell_w
            draw.text((cx, cy), ch, fill=ink, font=font, anchor="mm")

    return canvas


def quantize_ascii_canvas(
    canvas_l: Image.Image,
    bg_color: tuple[int, int, int],
    fg_color: tuple[int, int, int],
    levels: int = ASCII_PALETTE_LEVELS,
) -> Image.Image:
    out = Image.new("P", canvas_l.size)
    out.putpalette(build_tonal_palette(bg_color, fg_color, levels))
    max_idx = levels - 1
    quantized = [int((px * max_idx + 127) // 255) for px in canvas_l.get_flattened_data()]
    out.putdata(quantized)
    return out


def save_ascii_webp(
    canvas_l: Image.Image,
    bg_color: tuple[int, int, int],
    fg_color: tuple[int, int, int],
    out_path: Path,
    max_bytes: int,
) -> None:
    quantized = quantize_ascii_canvas(canvas_l, bg_color, fg_color)
    quantized.save(out_path, format="WEBP", lossless=True, method=6)
    if out_path.stat().st_size > max_bytes:
        quantized.convert("RGB").save(out_path, format="WEBP", quality=88, method=6)


def bake_all(
    input_path: Path,
    out_dir: Path,
    font_path: Path,
    focus_x: float,
    focus_y: float,
    crop_scale: float,
) -> None:
    if not input_path.is_file():
        raise FileNotFoundError(f"源肖像文件不存在: {input_path}")

    out_dir.mkdir(parents=True, exist_ok=True)
    with Image.open(input_path) as src:
        oriented = ImageOps.exif_transpose(src).convert("RGB")

    cropped = crop_4_5(oriented, focus_x, focus_y, crop_scale)
    base_rgb = ImageEnhance.Contrast(cropped).enhance(1.04)
    ramp = build_calibrated_ascii_ramp(font_path)

    for width in SIZES:
        height = (width * ASPECT_H) // ASPECT_W
        resized = base_rgb.resize((width, height), Image.Resampling.LANCZOS)

        resized.save(
            out_dir / f"portrait-raw-{width}.webp",
            format="WEBP",
            quality=74,
            method=6,
        )
        resized.save(
            out_dir / f"portrait-raw-{width}.jpg",
            format="JPEG",
            quality=76,
            optimize=True,
            progressive=True,
        )

        luma_paper = prepare_luma_paper(resized)
        luma_ink = prepare_luma_ink(resized)

        bits_paper = atkinson_dither_bits(luma_paper)
        bits_ink = atkinson_dither_bits(luma_ink)

        # Paper: 暗部用深墨前景色，亮部留纸底；Ink: 亮部用柔白前景色，暗部留暗房底
        dither_paper = render_dither_image(bits_paper, (width, height), PAPER_FG, PAPER_BG)
        dither_paper.save(
            out_dir / f"portrait-dither-paper-{width}.webp",
            format="WEBP",
            lossless=True,
            method=6,
        )

        dither_ink = render_dither_image(bits_ink, (width, height), INK_BG, INK_FG)
        dither_ink.save(
            out_dir / f"portrait-dither-ink-{width}.webp",
            format="WEBP",
            lossless=True,
            method=6,
        )

    # ASCII 在 800x1000 原生渲染，400x500 由 800x1000 高质量 LANCZOS 缩图并轻锐化生成
    resized_800 = base_rgb.resize((800, 1000), Image.Resampling.LANCZOS)
    ascii_luma_paper_800 = prepare_ascii_luma_paper(resized_800)
    ascii_luma_ink_800 = prepare_ascii_luma_ink(resized_800)

    canvas_paper_800 = render_ascii_canvas(ascii_luma_paper_800, font_path, ramp, is_ink=False)
    canvas_paper_400 = canvas_paper_800.resize((400, 500), Image.Resampling.LANCZOS).filter(
        ImageFilter.UnsharpMask(radius=0.6, percent=55, threshold=2)
    )
    save_ascii_webp(
        canvas_paper_800,
        PAPER_BG,
        PAPER_FG,
        out_dir / "portrait-ascii-paper-800.webp",
        EXPECTED_SPECS["portrait-ascii-paper-800.webp"][2],
    )
    save_ascii_webp(
        canvas_paper_400,
        PAPER_BG,
        PAPER_FG,
        out_dir / "portrait-ascii-paper-400.webp",
        EXPECTED_SPECS["portrait-ascii-paper-400.webp"][2],
    )

    canvas_ink_800 = render_ascii_canvas(ascii_luma_ink_800, font_path, ramp, is_ink=True)
    canvas_ink_400 = canvas_ink_800.resize((400, 500), Image.Resampling.LANCZOS).filter(
        ImageFilter.UnsharpMask(radius=0.6, percent=55, threshold=2)
    )
    save_ascii_webp(
        canvas_ink_800,
        INK_BG,
        INK_FG,
        out_dir / "portrait-ascii-ink-800.webp",
        EXPECTED_SPECS["portrait-ascii-ink-800.webp"][2],
    )
    save_ascii_webp(
        canvas_ink_400,
        INK_BG,
        INK_FG,
        out_dir / "portrait-ascii-ink-400.webp",
        EXPECTED_SPECS["portrait-ascii-ink-400.webp"][2],
    )


def verify_outputs(out_dir: Path) -> None:
    errors: list[str] = []
    report: list[str] = []

    for filename, (exp_w, exp_h, max_bytes) in EXPECTED_SPECS.items():
        path = out_dir / filename
        if not path.is_file():
            errors.append(f"缺失文件: {filename}")
            continue
        size_bytes = path.stat().st_size
        if size_bytes <= 0:
            errors.append(f"空文件: {filename}")
            continue
        with Image.open(path) as img:
            actual_w, actual_h = img.size
        if (actual_w, actual_h) != (exp_w, exp_h):
            errors.append(
                f"尺寸不匹配 {filename}: 期望 {exp_w}x{exp_h}, 实际 {actual_w}x{actual_h}"
            )
        if size_bytes > max_bytes:
            errors.append(
                f"体积超预算 {filename}: {size_bytes} bytes > {max_bytes} bytes"
            )
        report.append(f"{filename}: {actual_w}x{actual_h}, {size_bytes} bytes")

    paper_path = out_dir / "portrait-dither-paper-400.webp"
    ink_path = out_dir / "portrait-dither-ink-400.webp"
    ink_dark_ratio = 0.0
    if paper_path.is_file() and ink_path.is_file():
        with Image.open(paper_path) as p_img, Image.open(ink_path) as i_img:
            p_rgb = p_img.convert("RGB").tobytes()
            i_rgb_img = i_img.convert("RGB")
            i_rgb = i_rgb_img.tobytes()
            if p_rgb == i_rgb:
                errors.append(
                    "portrait-dither-paper-400.webp 与 portrait-dither-ink-400.webp 像素流相同"
                )
            pixels = list(i_rgb_img.get_flattened_data())
            dark_count = sum(1 for px in pixels if px == INK_BG)
            ink_dark_ratio = dark_count / len(pixels)
            if ink_dark_ratio < 0.50:
                errors.append(
                    f"portrait-dither-ink-400.webp 暗底像素占比不足 50%: {ink_dark_ratio:.2%}"
                )

    for line in report:
        print(line)
    print(f"ink_dark_pixel_ratio (portrait-dither-ink-400.webp): {ink_dark_ratio:.2%}")

    if errors:
        for err in errors:
            print(f"ERROR: {err}", file=sys.stderr)
        sys.exit(1)

    print(f"OK: {len(EXPECTED_SPECS)} files verified in {out_dir}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="离线确定性预烘焙 4:5 肖像（Raw / Atkinson 1-bit Dither / ASCII 双主题）"
    )
    parser.add_argument(
        "--input",
        default="images/self.jpg",
        help="源肖像路径（默认 images/self.jpg）",
    )
    parser.add_argument(
        "--out",
        default="assets/images/portrait",
        help="输出目录（默认 assets/images/portrait）",
    )
    parser.add_argument(
        "--font",
        default=None,
        help="等宽字体文件路径（默认自动检测常见系统等宽字体）",
    )
    parser.add_argument(
        "--focus-x",
        type=float,
        default=0.48,
        help="裁切水平焦点 [0.0, 1.0]（默认 0.48）",
    )
    parser.add_argument(
        "--focus-y",
        type=float,
        default=0.51,
        help="裁切垂直焦点 [0.0, 1.0]（默认 0.51）",
    )
    parser.add_argument(
        "--crop-scale",
        type=float,
        default=0.68,
        help="相对最大 4:5 视窗的裁切缩放比例 [0.2, 1.0]（默认 0.68）",
    )
    parser.add_argument(
        "--verify",
        action="store_true",
        help="生成后校验全部 12 个预烘焙文件",
    )
    parser.add_argument(
        "--verify-only",
        action="store_true",
        help="跳过生成，仅执行 12 文件校验",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    out_dir = Path(args.out)

    if not args.verify_only:
        font_path = resolve_font(args.font)
        bake_all(
            input_path=Path(args.input),
            out_dir=out_dir,
            font_path=font_path,
            focus_x=args.focus_x,
            focus_y=args.focus_y,
            crop_scale=args.crop_scale,
        )

    if args.verify or args.verify_only:
        verify_outputs(out_dir)


if __name__ == "__main__":
    main()
