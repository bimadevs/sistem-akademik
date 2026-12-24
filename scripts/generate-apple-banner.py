#!/usr/bin/env python3
"""Generate Apple Obsidian/Silver-Blue architectural banners and app background textures.

Produces:
- assets/images/academic-banner.gif (900x360, 24 frames, 45ms/frame, loop=1)
- assets/images/academic-banner-still.png (900x360 RGBA, final resting frame)
- assets/images/academic-banner-light.gif (900x360, 24 frames, 45ms/frame, loop=1)
- assets/images/academic-banner-light-still.png (900x360 RGBA, final resting frame)
- assets/images/bg-texture-light.png (720x1280 RGB, porcelain dot matrix + fine matte grain)
- assets/images/bg-texture-dark.png (720x1280 RGB, carbon dot matrix + fine anodized grain)
"""

import math
import random
from pathlib import Path
from PIL import Image, ImageDraw

WIDTH, HEIGHT = 900, 360
SCALE = 2  # Supersampling factor for crisp anti-aliased geometry
SW, SH = WIDTH * SCALE, HEIGHT * SCALE

FRAMES = 24
FRAME_DURATION_MS = 45

DARK_THEME = {
    "bg": (21, 24, 30, 255),             # #15181E Deep slate-obsidian matching dark panel
    "grid": (33, 37, 45, 255),           # #21252D Architectural grid
    "grid_major": (41, 46, 56, 255),     # #292E38 Major rule
    "ring_outer": (48, 53, 64, 255),     # #303540 Titanium ring
    "ring_mid": (64, 70, 84, 255),       # #404654 Graphite ring
    "ring_inner": (54, 60, 72, 255),     # #363C48 Precision inner ring
    "crosshair": (64, 70, 84, 95),
    "tick": (86, 94, 110, 255),
    "outer_arc": (142, 152, 168, 155),
    "blue_core": (41, 151, 255, 255),    # #2997FF Sky Link Blue
    "blue_deep": (0, 113, 227, 255),     # #0071E3 Focus Blue
    "blue_dim": (0, 113, 227, 72),
    "blue_inner": (41, 151, 255, 175),
    "node_halo": (41, 151, 255, 72),
    "node_inner": (41, 151, 255, 225),
    "node_core": (255, 255, 255, 215),
    "center_dot": (99, 106, 120, 200),
    "ruler_line": (0, 113, 227, 135),
    "ruler_dot": (41, 151, 255, 195),
}

LIGHT_THEME = {
    "bg": (233, 239, 247, 255),          # #E9EFF7 Apple Silver-Blue
    "grid": (212, 223, 238, 255),        # #D4DFEE Delicate architectural grid
    "grid_major": (198, 212, 231, 255),  # #C6D4E7 Subtle major rule
    "ring_outer": (191, 205, 224, 255),  # #BFCDE0 Anodized silver ring
    "ring_mid": (174, 191, 214, 255),    # #AEBFD6 Cool steel ring
    "ring_inner": (184, 200, 221, 255),  # #B8C8DD Precision inner ring
    "crosshair": (152, 170, 194, 90),
    "tick": (132, 152, 178, 255),
    "outer_arc": (118, 138, 165, 145),
    "blue_core": (0, 113, 227, 255),     # #0071E3 Focus Blue
    "blue_deep": (0, 102, 204, 255),     # #0066CC Action Blue
    "blue_dim": (0, 102, 204, 48),
    "blue_inner": (0, 113, 227, 140),
    "node_halo": (0, 113, 227, 56),
    "node_inner": (0, 102, 204, 215),
    "node_core": (255, 255, 255, 245),
    "center_dot": (128, 146, 172, 190),
    "ruler_line": (0, 102, 204, 110),
    "ruler_dot": (0, 113, 227, 185),
}


def ease_out_cubic(t: float) -> float:
    return 1.0 - (1.0 - t) ** 3


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def render_frame(progress: float, theme: dict) -> Image.Image:
    e = ease_out_cubic(progress)
    img = Image.new("RGBA", (SW, SH), theme["bg"])
    overlay = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    odraw = ImageDraw.Draw(overlay)

    # Subtle architectural grid concentrated on the right two-thirds.
    # Left 340px stays serene for crisp primary typography.
    grid_step = 40 * SCALE
    start_x = 340 * SCALE
    for x in range(start_x, SW + 1, grid_step):
        fade = min(1.0, max(0.0, (x - start_x) / (180 * SCALE)))
        is_major = ((x - start_x) // grid_step) % 2 == 0
        base = theme["grid_major"] if is_major else theme["grid"]
        alpha = int(255 * fade * (0.9 if is_major else 0.6))
        odraw.line([(x, 0), (x, SH)], fill=(base[0], base[1], base[2], alpha), width=1 * SCALE)

    for y in range(grid_step, SH, grid_step):
        is_major = (y // grid_step) % 2 == 0
        base = theme["grid_major"] if is_major else theme["grid"]
        segments = 10
        for s in range(segments):
            x0 = start_x + (SW - start_x) * s / segments
            x1 = start_x + (SW - start_x) * (s + 1) / segments
            fade = (s + 0.5) / segments
            alpha = int(255 * (fade ** 1.1) * (0.75 if is_major else 0.45))
            odraw.line([(x0, y), (x1, y)], fill=(base[0], base[1], base[2], alpha), width=1 * SCALE)

    # Center of orbital assembly positioned cleanly inside the right canvas
    cx, cy = 720 * SCALE, 176 * SCALE

    # Subtle hairline crosshairs through orbital center
    cross_len = 198 * SCALE
    odraw.line([(cx - cross_len, cy), (cx + cross_len, cy)], fill=theme["crosshair"], width=1 * SCALE)
    odraw.line([(cx, cy - cross_len), (cx, cy + cross_len)], fill=theme["crosshair"], width=1 * SCALE)

    # Concentric orbital rings with subtle settle expansion
    rings = [
        (206, theme["ring_outer"], 1.4, 0.96),
        (158, theme["ring_mid"], 1.8, 0.94),
        (112, theme["ring_inner"], 1.3, 0.92),
        (68, theme["ring_mid"], 1.5, 0.90),
    ]
    for radius, color, width, start_scale in rings:
        r = radius * SCALE * lerp(start_scale, 1.0, e)
        bbox = [cx - r, cy - r, cx + r, cy + r]
        draw.ellipse(bbox, outline=color, width=max(1, int(round(width * SCALE))))

    # Precision degree ticks around the 158px ring
    tick_r_in = 150 * SCALE * lerp(0.94, 1.0, e)
    tick_r_out = 157 * SCALE * lerp(0.94, 1.0, e)
    tick_rgb = theme["tick"][:3]
    for deg in range(0, 360, 15):
        rad = math.radians(deg)
        length_boost = 5 * SCALE if deg % 45 == 0 else 0
        x0 = cx + math.cos(rad) * (tick_r_in - length_boost)
        y0 = cy + math.sin(rad) * (tick_r_in - length_boost)
        x1 = cx + math.cos(rad) * tick_r_out
        y1 = cy + math.sin(rad) * tick_r_out
        alpha = 180 if deg % 45 == 0 else 95
        odraw.line(
            [(x0, y0), (x1, y1)],
            fill=(tick_rgb[0], tick_rgb[1], tick_rgb[2], alpha),
            width=max(1, int((1.5 if deg % 45 == 0 else 1.0) * SCALE)),
        )

    # Secondary precision arc on 206px ring
    arc_r_outer = 206 * SCALE * lerp(0.96, 1.0, e)
    o_start = lerp(115, 148, e)
    o_end = lerp(195, 245, e)
    odraw.arc(
        [cx - arc_r_outer, cy - arc_r_outer, cx + arc_r_outer, cy + arc_r_outer],
        start=o_start,
        end=o_end,
        fill=theme["outer_arc"],
        width=int(2.2 * SCALE),
    )

    # Action Blue soft track halo on 158px ring
    r_blue = 158 * SCALE * lerp(0.94, 1.0, e)
    bbox_blue = [cx - r_blue, cy - r_blue, cx + r_blue, cy + r_blue]
    blue_start = lerp(70, 118, e)
    blue_span = lerp(42, 110, e)
    blue_end = blue_start + blue_span

    halo_pad = 3 * SCALE
    odraw.arc(
        [cx - r_blue - halo_pad, cy - r_blue - halo_pad, cx + r_blue + halo_pad, cy + r_blue + halo_pad],
        start=blue_start,
        end=blue_end,
        fill=theme["blue_dim"],
        width=int(7 * SCALE),
    )

    # Primary Action Blue deep arc + bright tip
    odraw.arc(bbox_blue, start=blue_start, end=blue_end, fill=theme["blue_deep"], width=int(3.6 * SCALE))
    tip_span = min(blue_span, 42.0)
    odraw.arc(bbox_blue, start=blue_end - tip_span, end=blue_end, fill=theme["blue_core"], width=int(3.6 * SCALE))

    # Inner crisp accent arc on 112px ring
    r_inner_arc = 112 * SCALE * lerp(0.92, 1.0, e)
    i_start = lerp(-150, -92, e)
    i_end = i_start + lerp(28, 72, e)
    odraw.arc(
        [cx - r_inner_arc, cy - r_inner_arc, cx + r_inner_arc, cy + r_inner_arc],
        start=i_start,
        end=i_end,
        fill=theme["blue_inner"],
        width=int(2.2 * SCALE),
    )

    # Precision nodal dot at leading tip of Action Blue arc
    tip_rad = math.radians(blue_end)
    nx = cx + math.cos(tip_rad) * r_blue
    ny = cy + math.sin(tip_rad) * r_blue
    glow_r = 10 * SCALE
    node_r = 4.6 * SCALE
    core_r = 2.0 * SCALE
    odraw.ellipse([nx - glow_r, ny - glow_r, nx + glow_r, ny + glow_r], fill=theme["node_halo"])
    odraw.ellipse([nx - node_r, ny - node_r, nx + node_r, ny + node_r], fill=theme["blue_core"])
    odraw.ellipse([nx - core_r, ny - core_r, nx + core_r, ny + core_r], fill=theme["node_core"])

    # Secondary node at inner arc tip
    in_rad = math.radians(i_end)
    ix = cx + math.cos(in_rad) * r_inner_arc
    iy = cy + math.sin(in_rad) * r_inner_arc
    ir = 3.0 * SCALE
    odraw.ellipse([ix - ir, iy - ir, ix + ir, iy + ir], fill=theme["node_inner"])

    # Center precision anchor dot
    cr = 3.0 * SCALE
    odraw.ellipse([cx - cr, cy - cr, cx + cr, cy + cr], fill=theme["center_dot"])

    # Subtle bottom-right architectural ruler mark
    rx = 470 * SCALE
    ry = 312 * SCALE
    line_len = lerp(52, 132, e) * SCALE
    odraw.line([(rx, ry), (rx + line_len, ry)], fill=theme["ruler_line"], width=int(1.6 * SCALE))
    odraw.ellipse([rx - 2.2 * SCALE, ry - 2.2 * SCALE, rx + 2.2 * SCALE, ry + 2.2 * SCALE], fill=theme["ruler_dot"])

    combined = Image.alpha_composite(img, overlay)
    return combined.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)


def save_banner_pair(out_dir: Path, stem: str, theme: dict) -> None:
    frames = [render_frame(i / (FRAMES - 1), theme) for i in range(FRAMES)]

    still_path = out_dir / f"{stem}-still.png"
    frames[-1].save(still_path, format="PNG", optimize=True)

    gif_path = out_dir / f"{stem}.gif"
    pal_frames = [
        f.convert("RGB").quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        for f in frames
    ]
    pal_frames[0].save(
        gif_path,
        format="GIF",
        save_all=True,
        append_images=pal_frames[1:],
        duration=FRAME_DURATION_MS,
        loop=1,
        optimize=True,
        disposal=2,
    )
    print(f"Wrote {still_path} ({still_path.stat().st_size} bytes)")
    print(f"Wrote {gif_path} ({gif_path.stat().st_size} bytes, {len(pal_frames)} frames)")


def generate_bg_texture(
    out_path: Path,
    base_rgb: tuple[int, int, int],
    sheen_rgb: tuple[int, int, int],
    dot_rgb: tuple[int, int, int],
    dot_alpha: int,
    seed: int,
    grain_amp: int = 3,
    spacing: int = 24,
) -> None:
    w, h = 720, 1280
    img = Image.new("RGB", (w, h), base_rgb)
    pixels = img.load()
    rng = random.Random(seed)

    # Whisper-soft top daylight/studio sheen + subtle deterministic micro-grain
    sheen_cx = w * 0.5
    sheen_cy = h * 0.08
    max_rx = w * 0.85
    max_ry = h * 0.52
    br, bg, bb = base_rgb
    sr, sg, sb = sheen_rgb

    for y in range(h):
        dy = (y - sheen_cy) / max_ry
        dy2 = dy * dy
        for x in range(w):
            dx = (x - sheen_cx) / max_rx
            dist2 = dx * dx + dy2
            if dist2 < 1.0:
                t = (1.0 - dist2) ** 1.7
            else:
                t = 0.0
            n = rng.randint(-grain_amp, grain_amp)
            r = max(0, min(255, int(round(br + (sr - br) * t)) + n))
            g = max(0, min(255, int(round(bg + (sg - bg) * t)) + n))
            b = max(0, min(255, int(round(bb + (sb - bb) * t)) + n))
            pixels[x, y] = (r, g, b)

    # Crisp architectural micro-dot matrix on an alpha overlay
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    odraw = ImageDraw.Draw(overlay)
    dot_fill = (dot_rgb[0], dot_rgb[1], dot_rgb[2], dot_alpha)
    offset = spacing // 2
    for y in range(offset, h, spacing):
        for x in range(offset, w, spacing):
            odraw.ellipse([x - 1, y - 1, x + 1, y + 1], fill=dot_fill)

    combined = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    combined.save(out_path, format="PNG", optimize=True)
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    out_dir = root / "assets" / "images"
    out_dir.mkdir(parents=True, exist_ok=True)

    save_banner_pair(out_dir, "academic-banner", DARK_THEME)
    save_banner_pair(out_dir, "academic-banner-light", LIGHT_THEME)

    generate_bg_texture(
        out_dir / "bg-texture-light.png",
        base_rgb=(241, 243, 247),    # #F1F3F7 porcelain-alabaster
        sheen_rgb=(249, 251, 255),   # #F9FBFF whisper daylight sheen
        dot_rgb=(196, 207, 224),     # #C4CFE0 subtle blueprint dots
        dot_alpha=120,
        seed=202601,
        grain_amp=3,
        spacing=24,
    )
    generate_bg_texture(
        out_dir / "bg-texture-dark.png",
        base_rgb=(11, 12, 14),       # #0B0C0E deep carbon
        sheen_rgb=(20, 24, 32),      # #141820 subtle graphite sheen
        dot_rgb=(45, 51, 64),        # #2D3340 quiet architectural dots
        dot_alpha=135,
        seed=202602,
        grain_amp=3,
        spacing=24,
    )


if __name__ == "__main__":
    main()
