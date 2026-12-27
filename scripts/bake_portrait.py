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

ASCII_COLS = 50
ASCII_ROWS = 40
ASCII_RAMP_SIZE = 11
ASCII_CANDIDATES = " .,:;-~=+*#%@"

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
    "portrait-ascii-paper-400.webp": (400, 500, 45_000),
    "portrait-ascii-paper-800.webp": (800, 1000, 90_000),
    "portrait-ascii-ink-400.webp": (400, 500, 45_000),
    "portrait-ascii-ink-800.webp": (800, 1000, 90_000),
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


def build_4level_palette(
    bg_color: tuple[int, int, int],
    fg_color: tuple[int, int, int],
) -> list[int]:
    palette: list[int] = []
    for level in range(4):
        alpha = level / 3.0
        r = int(round(bg_color[0] * (1.0 - alpha) + fg_color[0] * alpha))
        g = int(round(bg_color[1] * (1.0 - alpha) + fg_color[1] * alpha))
        b = int(round(bg_color[2] * (1.0 - alpha) + fg_color[2] * alpha))
        palette.extend([r, g, b])
    return palette + [0, 0, 0] * 252


def render_ascii_image(
    gray: Image.Image,
    font_path: Path,
    ramp: str,
    fg_color: tuple[int, int, int],
    bg_color: tuple[int, int, int],
    invert_luminance: bool,
) -> Image.Image:
    w, h = gray.size
    # 400x500 与 800x1000 共用 50 列 × 40 行网格，保证 1:1 像素对位
    cell_w = w / ASCII_COLS
    cell_h = h / ASCII_ROWS

    sampled = gray.resize((ASCII_COLS, ASCII_ROWS), Image.Resampling.BOX)
    pixels = list(sampled.get_flattened_data())

    font_size = max(8, int(round(cell_h * 0.92)))
    font = ImageFont.truetype(str(font_path), font_size)

    # 在抗锯齿灰度画布居中绘制字符，再量化为 4 级调色板兼顾清晰度与体积
    canvas = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(canvas)
    ramp_len = len(ramp) - 1

    for r in range(ASCII_ROWS):
        cy = (r + 0.5) * cell_h
        row_offset = r * ASCII_COLS
        for c in range(ASCII_COLS):
            val = pixels[row_offset + c]
            if invert_luminance:
                val = 255 - val
            ch = ramp[int(round((val / 255.0) * ramp_len))]
            if ch == " ":
                continue
            cx = (c + 0.5) * cell_w
            draw.text((cx, cy), ch, fill=255, font=font, anchor="mm")

    out = Image.new("P", (w, h))
    out.putpalette(build_4level_palette(bg_color, fg_color))
    quantized = [int((px * 3 + 127) // 255) for px in canvas.get_flattened_data()]
    out.putdata(quantized)
    return out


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

        ascii_paper = render_ascii_image(
            luma_paper, font_path, ramp, PAPER_FG, PAPER_BG, invert_luminance=False
        )
        ascii_paper.save(
            out_dir / f"portrait-ascii-paper-{width}.webp",
            format="WEBP",
            lossless=True,
            method=6,
        )

        ascii_ink = render_ascii_image(
            luma_ink, font_path, ramp, INK_FG, INK_BG, invert_luminance=True
        )
        ascii_ink.save(
            out_dir / f"portrait-ascii-ink-{width}.webp",
            format="WEBP",
            lossless=True,
            method=6,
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
