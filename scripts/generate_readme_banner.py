#!/usr/bin/env python3
"""Generate animated README banner GIF using site visual assets."""

from __future__ import annotations

import math
import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "readme-banner.gif"
AVATAR = ROOT / "public" / "avatar.png"
BANNER = ROOT / "data" / "assets" / "resume_banner.png"

W, H = 960, 320
FPS = 12
DURATION = 4.0
FRAMES = int(FPS * DURATION)

BG = (15, 23, 42)
CYAN = (0, 255, 255)
CYAN_DIM = (0, 200, 210)
GREEN = (34, 197, 94)
MUTED = (100, 116, 139)
TEXT = (248, 250, 252)
SUBTLE = (203, 213, 225)

TAGLINES = [
    "I build things that matter.",
    "Vibe Coding practitioner.",
    "Women in Tech advocate.",
]


def load_fonts() -> tuple[ImageFont.FreeTypeFont, ...]:
    candidates = [
        "/System/Library/Fonts/SFNSMono.ttf",
        "/System/Library/Fonts/Menlo.ttc",
        "/Library/Fonts/JetBrainsMono-Regular.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    ]
    path = next((p for p in candidates if os.path.exists(p)), None)
    if not path:
        return tuple(ImageFont.load_default() for _ in range(4))
    return (
        ImageFont.truetype(path, 54),
        ImageFont.truetype(path, 22),
        ImageFont.truetype(path, 17),
        ImageFont.truetype(path, 13),
    )


def make_avatar(size: int = 128) -> Image.Image:
    img = Image.open(AVATAR).convert("RGBA")
    img = img.resize((size, size), Image.Resampling.LANCZOS)

    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
    img.putalpha(mask)

    ring = Image.new("RGBA", (size + 16, size + 16), (0, 0, 0, 0))
    draw = ImageDraw.Draw(ring)
    draw.ellipse((2, 2, size + 13, size + 13), outline=(*CYAN, 180), width=3)
    ring.paste(img, (8, 8), img)
    return ring


def make_wave_overlay() -> Image.Image:
    wave = Image.open(BANNER).convert("RGBA")
    wave = wave.resize((400, int(400 * wave.height / wave.width)), Image.Resampling.LANCZOS)
    wave = wave.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    alpha = wave.split()[3].point(lambda p: int(p * 0.22))
    wave.putalpha(alpha)
    return wave


def draw_grid(draw: ImageDraw.ImageDraw, offset: float) -> None:
    step = 60
    shift = int(offset) % step
    for x in range(-step, W + step, step):
        draw.line([(x + shift, 0), (x + shift, H)], fill=(0, 255, 255, 18), width=1)
    for y in range(-step, H + step, step):
        draw.line([(0, y + shift), (W, y + shift)], fill=(0, 255, 255, 18), width=1)


def typewriter_text(frame: int) -> tuple[str, bool]:
    type_frames = 28
    hold_frames = int(FPS * 1.0)
    delete_frames = 22
    gap = int(FPS * 0.25)
    cycle = type_frames + hold_frames + delete_frames + gap

    f = frame % (cycle * len(TAGLINES))
    idx = f // cycle
    local = f % cycle
    text = TAGLINES[idx]

    if local < type_frames:
        n = min(len(text), max(1, int((local + 1) * len(text) / type_frames)))
    elif local < type_frames + hold_frames:
        n = len(text)
    elif local < type_frames + hold_frames + delete_frames:
        elapsed = local - type_frames - hold_frames
        n = max(0, len(text) - int(elapsed * len(text) / delete_frames))
    else:
        n = 0

    show_cursor = frame % (FPS // 2) < (FPS // 2 - 1)
    return (text[:n] if n else ""), show_cursor


def render_frame(
    i: int,
    fonts: tuple,
    avatar: Image.Image,
    wave: Image.Image,
) -> Image.Image:
    title_font, tag_font, mono_font, small_font = fonts
    img = Image.new("RGBA", (W, H), (*BG, 255))
    draw = ImageDraw.Draw(img)

    # Glow pulse
    pulse = 0.5 + 0.5 * math.sin(i / FPS * math.pi * 2 * 0.6)
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(glow)
    cx, cy = 420, H // 2
    r = int(220 + 30 * pulse)
    gdraw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(0, 255, 255, int(18 + 14 * pulse)))
    glow = glow.filter(ImageFilter.GaussianBlur(40))
    img = Image.alpha_composite(img, glow)
    draw = ImageDraw.Draw(img)

    draw_grid(draw, i * 2.5)

    # Wave accent (site resume banner)
    wave_x = W - wave.width + int(20 * math.sin(i / FPS * math.pi))
    img.paste(wave, (wave_x, H - wave.height + 30), wave)
    draw = ImageDraw.Draw(img)

    # Terminal chrome
    tx, ty = 48, 32
    tw, th = 580, 230
    draw.rounded_rectangle((tx, ty, tx + tw, ty + th), radius=14, fill=(10, 14, 26, 230), outline=(30, 41, 59, 255), width=1)
    draw.rectangle((tx, ty, tx + tw, ty + 44), fill=(0, 0, 0, 160))
    for idx, color in enumerate([(255, 95, 86), (255, 189, 46), (39, 201, 63)]):
        draw.ellipse((tx + 18 + idx * 22, ty + 16, tx + 30 + idx * 22, ty + 28), fill=color)
    draw.text((tx + 96, ty + 12), "~/jm/portfolio", font=small_font, fill=MUTED)

    lx, ly = tx + 24, ty + 56
    draw.text((lx, ly), "❯", font=mono_font, fill=GREEN)
    draw.text((lx + 20, ly), "$ whoami", font=mono_font, fill=MUTED)

    draw.text((lx, ly + 34), "Jamie", font=title_font, fill=CYAN)

    tag_text, show_cursor = typewriter_text(i)
    prefix = "// "
    draw.text((lx, ly + 96), prefix + tag_text, font=tag_font, fill=CYAN_DIM)
    if show_cursor:
        bbox = draw.textbbox((0, 0), prefix + tag_text, font=tag_font)
        cw = bbox[2] - bbox[0]
        draw.text((lx + cw, ly + 96), "|", font=tag_font, fill=CYAN)

    draw.text((lx, ly + 132), "> AI PM & Builder · Shenzhen", font=small_font, fill=SUBTLE)

    badges = ["Huawei", "McGill", "WiT", "Vibe Coder"]
    bx = lx
    for badge in badges:
        bb = draw.textbbox((0, 0), badge, font=small_font)
        bw = bb[2] - bb[0] + 16
        draw.rounded_rectangle((bx, ly + 162, bx + bw, ly + 186), radius=6, outline=(0, 255, 255, 80), width=1)
        draw.text((bx + 8, ly + 166), badge, font=small_font, fill=SUBTLE)
        bx += bw + 8

    av_x = W - avatar.width - 56
    av_y = (H - avatar.height) // 2 + 10
    img.paste(avatar, (av_x, av_y), avatar)

    # Scanline
    scan_y = int((i / FRAMES) * (H + 40)) - 20
    scan = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(scan)
    sdraw.rectangle((0, scan_y, W, scan_y + 3), fill=(0, 255, 255, 35))
    img = Image.alpha_composite(img, scan)

    # Vignette
    vignette = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    vdraw = ImageDraw.Draw(vignette)
    vdraw.rectangle((0, 0, W, H), outline=(0, 0, 0, 120), width=0)
    for edge in range(40):
        alpha = int(edge * 2.2)
        vdraw.rectangle((edge, edge, W - edge, H - edge), outline=(0, 0, 0, alpha))
    img = Image.alpha_composite(img, vignette)

    return img.convert("P", palette=Image.ADAPTIVE, colors=256)


def main() -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    fonts = load_fonts()
    avatar = make_avatar()
    wave = make_wave_overlay()

    frames = [render_frame(i, fonts, avatar, wave) for i in range(FRAMES)]
    duration_ms = int(1000 / FPS)
    frames[0].save(
        OUT,
        save_all=True,
        append_images=frames[1:],
        duration=duration_ms,
        loop=0,
        optimize=True,
        disposal=2,
    )
    print(f"✅ wrote {OUT} ({len(frames)} frames, {W}x{H})")


if __name__ == "__main__":
    main()
