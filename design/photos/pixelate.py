"""Turn photos into pixel art that matches the site's sprites.

Each photo is cropped to 4:5, shrunk to a small grid (every grid cell becomes
one 4px "pixel" on the page, drawn with image-rendering: pixelated), given a
little more punch, and reduced to a small palette with no dithering.

    python3 design/photos/pixelate.py

Reads the originals listed in PHOTOS from design/photos/originals/ and writes
PNGs into public/photos/. Only the pixelated versions are served.
"""

from pathlib import Path

from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "design" / "photos" / "originals"
OUT = ROOT / "public" / "photos"

# name: (original file, grid width, grid height, crop anchor x, crop anchor y)
# The anchor says where to crop from, 0 = left/top, 1 = right/bottom.
# A 4-tuple box (left, top, right, bottom) instead of the anchors crops to
# exactly that part of the original first, e.g. close on a face.
PHOTOS = {
    # "portrait": ("hill-selfie.jpg", 72, 90, (330, 760, 1100, 1722)),  # not on the page for now
    "printing": ("3d-print.jpg", 64, 80, 0.5, 0.42),
    "printing-rayquaza": ("3d-print-rayquaza.jpg", 64, 80, (110, 600, 1070, 1800)),
    "printing-dragon": ("3d-print-dragon.jpg", 64, 80, 0.5, 0.5),
    "thailand": ("thailand.jpg", 64, 80, 0.5, 1.0),
    "spiti": ("spiti.jpg", 64, 80, 0.5, 0.3),
    "fort": ("rajasthan-fort.jpg", 64, 80, 0.45, 1.0),
}
COLOURS = 40


def crop_to(img: Image.Image, ratio: float, ax: float, ay: float) -> Image.Image:
    w, h = img.size
    if w / h > ratio:
        cw, ch = round(h * ratio), h
    else:
        cw, ch = w, round(w / ratio)
    x = round((w - cw) * ax)
    y = round((h - ch) * ay)
    return img.crop((x, y, x + cw, y + ch))


def pixelate(path: Path, gw: int, gh: int, ax: float, ay: float) -> Image.Image:
    img = Image.open(path).convert("RGB")
    img = crop_to(img, gw / gh, ax, ay)
    img = ImageEnhance.Contrast(img).enhance(1.12)
    img = ImageEnhance.Color(img).enhance(1.15)
    small = img.resize((gw, gh), Image.Resampling.BOX)
    return small.quantize(COLOURS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (file, gw, gh, *where) in PHOTOS.items():
        out = OUT / f"{name}.png"
        if len(where) == 1:
            img = Image.open(SRC / file).convert("RGB").crop(where[0])
            tmp = OUT / f".{name}.crop.png"
            img.save(tmp)
            pixelate(tmp, gw, gh, 0.5, 0.5).save(out, optimize=True)
            tmp.unlink()
        else:
            pixelate(SRC / file, gw, gh, *where).save(out, optimize=True)
        print(f"{out.relative_to(ROOT)}  {gw}x{gh}")


if __name__ == "__main__":
    main()
