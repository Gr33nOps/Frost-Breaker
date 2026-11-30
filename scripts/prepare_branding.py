import base64
import io
import json
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / 'docs/media'
SOURCE = ROOT / 'assets/branding'


def piskel(name, layers):
    output = []
    for title, image in layers:
        stream = io.BytesIO()
        image.save(stream, format='PNG')
        output.append(json.dumps(dict(name=title, opacity=1, frameCount=1, chunks=[dict(
            layout=[[0]], base64PNG='data:image/png;base64,' + base64.b64encode(stream.getvalue()).decode())])))
    project = dict(modelVersion=2, piskel=dict(name=name, description='Frost Breaker pixel-art branding',
                   fps=12, width=layers[0][1].width, height=layers[0][1].height,
                   layers=output, hiddenFrames=['']))
    (SOURCE / f'{name}.piskel').write_text(json.dumps(project), encoding='utf-8')


def build_icon_layers():
    """Author a crisp 32x32 pixel-art icon that stays razor-sharp at 16x16, 32x32 and 256x256."""
    badge = Image.new('RGBA', (32, 32))
    px = badge.putpixel
    outline = (0x1D, 0x36, 0x42, 255)
    rim_light = (0x91, 0xB8, 0xC0, 255)
    rim_dark = (0x31, 0x59, 0x69, 255)
    bg_mid = (0x24, 0x42, 0x50, 255)
    bg_light = (0x2E, 0x52, 0x62, 255)
    bg_dark = (0x1E, 0x39, 0x46, 255)

    for y in range(32):
        for x in range(32):
            # 2px chamfered pixel-art badge corners
            if (x + y < 3) or ((31 - x) + y < 3) or (x + (31 - y) < 3) or ((31 - x) + (31 - y) < 3):
                continue
            on_outer = (
                x in (0, 31) or y in (0, 31)
                or (x + y == 3) or ((31 - x) + y == 3)
                or (x + (31 - y) == 3) or ((31 - x) + (31 - y) == 3)
            )
            if on_outer:
                px((x, y), outline)
            elif x == 1 or y == 1 or (x + y == 4):
                px((x, y), rim_light if (x < 30 and y < 30) else rim_dark)
            elif x == 30 or y == 30 or ((31 - x) + (31 - y) == 4):
                px((x, y), rim_dark)
            else:
                # Subtle diagonal slate facet inside the dark badge
                if x + y < 22:
                    px((x, y), bg_light)
                elif x + y > 40:
                    px((x, y), bg_dark)
                else:
                    px((x, y), bg_mid)

    # Bold Frost Brick across the top (22x8, exact Frost Breaker brick bevel & glint palette)
    frost = Image.new('RGBA', (32, 32))
    fpx = frost.putpixel
    brick_rows = [
        "aaaaaaaaaaaaaaaaaaaaab",
        "accccccccccccccccccccb",
        "acddddadddddddcdddddd b".replace(" ", ""),
        "acdddadcdddddcdddddcbb",
        "acddadcdddddcdddddcbbb",
        "acdcdcdddddcdddddcbbbb",
        "bbbbbbbbbbbbbbbbbbbbbb",
        "bbbbbbbbbbbbbbbbbbbbbb",
    ]
    brick_colors = {
        "a": (0xDC, 0xFF, 0xFF, 255),
        "c": (0x53, 0xEA, 0xFA, 255),
        "d": (0x00, 0xCB, 0xE9, 255),
        "b": (0x00, 0x7F, 0x9C, 255),
    }
    for row_i, row in enumerate(brick_rows):
        for col_i, key in enumerate(row):
            fpx((5 + col_i, 4 + row_i), brick_colors[key])
    # 1px dark shadow under the frost brick for crisp separation
    for x in range(5, 27):
        fpx((x, 12), outline)

    # Glowing Lava Ball + Stone Paddle below (high-contrast fire-and-ice silhouette)
    player = Image.new('RGBA', (32, 32))
    ppx = player.putpixel
    ball_rows = [
        "..oooo..",
        ".oeeffo.",
        "oeyyffeo",
        "oeyfffeo",
        "oeffffeo",
        "oeeeeeoo",
        ".oeeooo.",
        "..oooo..",
    ]
    ball_colors = {
        "o": (0x30, 0x23, 0x2E, 255),
        "e": (0xEF, 0x5E, 0x33, 255),
        "f": (0xFF, 0xB7, 0x55, 255),
        "y": (0xFF, 0xF4, 0xB8, 255),
    }
    for row_i, row in enumerate(ball_rows):
        for col_i, key in enumerate(row):
            if key != ".":
                ppx((12 + col_i, 14 + row_i), ball_colors[key])

    # Crisp 2x2 frost spark chip flying off the brick impact
    ppx((10, 14), (0xDC, 0xFF, 0xFF, 255))
    ppx((9, 15), (0x53, 0xEA, 0xFA, 255))
    ppx((21, 14), (0xDC, 0xFF, 0xFF, 255))

    # Stone Paddle along the bottom (18x5, exact paddle palette)
    paddle_rows = [
        ".oooooooooooooooo.",
        "orrrhhhhhhhhhhhhoo",
        "ohbbbbbbbbbbbbbboo",
        "odddddddddddddddoo",
        ".oooooooooooooooo.",
    ]
    paddle_colors = {
        "o": (0x1D, 0x36, 0x42, 255),
        "r": (0xBD, 0xDF, 0xE5, 255),
        "h": (0x91, 0xB8, 0xC0, 255),
        "b": (0x66, 0x8B, 0x98, 255),
        "d": (0x48, 0x6E, 0x80, 255),
    }
    for row_i, row in enumerate(paddle_rows):
        for col_i, key in enumerate(row):
            if key != ".":
                ppx((7 + col_i, 23 + row_i), paddle_colors[key])

    return [('Dark slate badge', badge), ('Frost brick', frost), ('Lava ball and stone paddle', player)]


def main():
    MEDIA.mkdir(parents=True, exist_ok=True)
    SOURCE.mkdir(parents=True, exist_ok=True)
    images = ROOT / 'assets/manual-redraw/png'
    layers = build_icon_layers()
    icon = Image.new('RGBA', (32, 32))
    for _, layer in layers:
        icon.alpha_composite(layer)
    icon.save(SOURCE / 'icon-native.png')
    icon.save(MEDIA / 'favicon-32.png')
    icon_64 = icon.resize((64, 64), Image.Resampling.NEAREST)
    icon_256 = icon.resize((256, 256), Image.Resampling.NEAREST)
    icon_256.save(MEDIA / 'icon.png')
    # Build crisp multi-size ICO using nearest-neighbor resizing at each size
    ico_sizes = [(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
    icon_256.save(MEDIA / 'frost-breaker.ico', sizes=ico_sizes)
    piskel('icon', layers)
    logo = Image.open(images / 'logo.png').convert('RGBA')
    logo.resize((580, 104), Image.Resampling.NEAREST).save(MEDIA / 'logo.png')
    for suffix in ['piskel', 'aseprite']:
        source = ROOT / f'assets/manual-redraw/{suffix}/logo.{suffix}'
        (SOURCE / f'logo.{suffix}').write_bytes(source.read_bytes())
    background = Image.open(images / 'menu background.png').convert('RGBA').crop((0, 0, 315, 250))
    wordmark = Image.new('RGBA', (315, 250))
    wordmark.alpha_composite(logo, (12, 34))
    emblem = Image.new('RGBA', (315, 250))
    emblem.alpha_composite(icon_64, (125, 118))
    cover = background.copy()
    cover.alpha_composite(wordmark)
    cover.alpha_composite(emblem)
    cover.resize((630, 500), Image.Resampling.NEAREST).save(MEDIA / 'itch-cover.png')
    piskel('itch-cover', [('Frost valley', background), ('Frosted wordmark', wordmark), ('Slate game emblem', emblem)])
    aseprite = Path('D:/aseprite/build/bin/aseprite.exe')
    if aseprite.exists():
        work = ROOT / 'build/branding'
        work.mkdir(parents=True, exist_ok=True)
        lua = ['local s = Sprite(32,32,ColorMode.RGB)']
        for index, (name, image) in enumerate(layers):
            path = work / f'layer-{index}.png'
            image.save(path)
            lua += [f'local layer = {"s.layers[1]" if index == 0 else "s:newLayer()"}; layer.name = {json.dumps(name)}',
                    f's:newCel(layer,1,Image{{fromFile={json.dumps(path.as_posix())}}},Point(0,0))']
        lua += [f's:saveAs({json.dumps((SOURCE / "icon.aseprite").as_posix())})']
        script = work / 'icon.lua'
        script.write_text('\n'.join(lua))
        subprocess.run([str(aseprite), '-b', '--script', str(script)], check=True, capture_output=True)
    print('Saved crisp 32x32 pixel-art icon, favicon-32.png, multi-size .ico, Aseprite/Piskel sources, and itch cover')


if __name__ == '__main__':
    main()
