"""Refine the stone artwork so it shares the frost brick's bevel and the player sprites' outline.

Edits the native Piskel sources in assets/manual-redraw/piskel:
  * Rock / RockCracked: rebuilds the base layer on the same 19x9 bevel template as Brick
    (light top-left rim, inner highlight, flat body, 2px dark bottom-right shadow) in the
    paddle's blue-grey stone palette, with carved chips instead of frost glints.
  * sidebar landscape: adds (or replaces) a "Panel frame" layer that outlines the side panel
    with the same dark #315969 outline used by the ball and paddle, plus a bevel.

Run scripts/export_manual_art.py --install afterwards to export the game PNGs and Aseprite files.
"""
from pathlib import Path
from io import BytesIO
import base64
import json
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PISKEL = ROOT / "assets/manual-redraw/piskel"

# Shared stone palette (taken from the paddle and ball sprites).
OUTLINE = (0x31, 0x59, 0x69, 255)
TEXT_OUTLINE = (0x28, 0x49, 0x55, 255)
SHADOW = (0x3B, 0x62, 0x74, 255)
DARK = (0x48, 0x6E, 0x80, 255)
BODY = (0x66, 0x8B, 0x98, 255)
HIGHLIGHT = (0x91, 0xB8, 0xC0, 255)
RIM = (0xBD, 0xDF, 0xE5, 255)

# Same layout as Brick.png: a = rim, c = inner highlight, d = body, b = shadow.
# Frost glints are replaced with carved chips: e = dark cut, c = lit lower lip.
ROCK = [
    "aaaaaaaaaaaaaaaaaab",
    "acccccccccccccccccb",
    "acdddddedddddddcddb",
    "acdcddeedddddddeddb",
    "acddddedddcdddeeddb",
    "acdddddddcedddddedb",
    "acdedddddddcddddbbb",
    "bbbbbbbbbbbbbbbbbbb",
    "bbbbbbbbbbbbbbbbbbb",
]
ROCK_COLOURS = {"a": RIM, "c": HIGHLIGHT, "d": BODY, "e": DARK, "b": OUTLINE}


def decode(data_url):
    return Image.open(BytesIO(base64.b64decode(data_url.split(",", 1)[1]))).convert("RGBA")


def encode(image):
    stream = BytesIO()
    image.save(stream, format="PNG")
    return "data:image/png;base64," + base64.b64encode(stream.getvalue()).decode()


def layer(name, image, opacity=1):
    return json.dumps(dict(name=name, opacity=opacity, frameCount=1,
                           chunks=[dict(layout=[[0]], base64PNG=encode(image))]))


def load(name):
    path = PISKEL / (name + ".piskel")
    return path, json.loads(path.read_text(encoding="utf-8"))


def rock_image():
    assert all(len(row) == 19 for row in ROCK) and len(ROCK) == 9
    image = Image.new("RGBA", (19, 9))
    for y, row in enumerate(ROCK):
        for x, key in enumerate(row):
            image.putpixel((x, y), ROCK_COLOURS[key])
    return image


def replace_base(name, image):
    path, project = load(name)
    layers = project["piskel"]["layers"]
    title = json.loads(layers[0])["name"]
    layers[0] = layer(title, image)
    path.write_text(json.dumps(project), encoding="utf-8")


def panel_frame():
    size = (400, 300)
    left, top, right, bottom = 260, 0, 399, 299
    frame = Image.new("RGBA", size)
    px = frame.putpixel

    def ring(inset, top_left, bottom_right):
        l, t, r, b = left + inset, top + inset, right - inset, bottom - inset
        for x in range(l, r + 1):
            px((x, t), top_left)
            px((x, b), bottom_right)
        for y in range(t, b + 1):
            px((l, y), top_left)
            px((r, y), bottom_right)
        # Diagonal corners split light and shadow like the brick bevel.
        px((r, t), bottom_right)
        px((l, b), top_left)

    # Two-pixel dark outline: text-outline colour outside, sprite-outline colour inside.
    ring(0, TEXT_OUTLINE, TEXT_OUTLINE)
    ring(1, OUTLINE, OUTLINE)
    # Bevel: lit top/left rim, shaded bottom/right rim.
    ring(2, HIGHLIGHT, SHADOW)

    # 4x4 stone bolts in each corner, outlined like the ball.
    bolt = ["oooo", "orho", "ohdo", "oooo"]
    colours = {"o": OUTLINE, "r": RIM, "h": HIGHLIGHT, "d": DARK}
    for bx, by in [(left + 4, top + 4), (right - 7, top + 4),
                   (left + 4, bottom - 7), (right - 7, bottom - 7)]:
        for y, row in enumerate(bolt):
            for x, key in enumerate(row):
                px((bx + x, by + y), colours[key])
    return frame


def add_panel_frame():
    path, project = load("sidebar landscape")
    layers = [entry for entry in project["piskel"]["layers"]
              if json.loads(entry)["name"] != "Panel frame"]
    layers.append(layer("Panel frame", panel_frame()))
    project["piskel"]["layers"] = layers
    path.write_text(json.dumps(project), encoding="utf-8")


def main():
    rock = rock_image()
    replace_base("Rock", rock)
    replace_base("RockCracked", rock)
    add_panel_frame()
    print("Updated Rock, RockCracked and sidebar landscape Piskel sources.")


if __name__ == "__main__":
    main()
