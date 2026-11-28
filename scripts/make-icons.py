"""Draws the app icon (a generic car seen from the front, no brand) and writes every icon asset.

Same style as the other Pomwik apps: one green glyph with thick rounded strokes
on the paper background. Run from the project root: python3 scripts/make-icons.py
(needs Pillow).
"""
import math

from PIL import Image, ImageDraw

GREEN = (31, 111, 80)
PAPER = (246, 245, 241)
SS = 4  # supersampling factor
STROKE = 70
# Adaptive icon layers: keep the glyph inside the 66dp safe circle of the 108dp layer.
ADAPTIVE_SCALE = 0.94


def glyph_mask(size):
    """Glyph drawn on a 1024 grid, scaled by size / 1024 around the centre."""
    big = size * SS
    k = big / 1024
    mask = Image.new('L', (big, big), 0)
    d = ImageDraw.Draw(mask)
    w = STROKE * k

    def p(x, y):
        return (x * k, y * k)

    def stroke(points, closed=False):
        """Thick line with round joins and caps."""
        pts = [p(x, y) for x, y in points]
        if closed:
            pts = pts + pts[:1]
        # Discs stamped every w/16 along the path: exact width, round joins.
        for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
            n = max(1, int(((x2 - x1) ** 2 + (y2 - y1) ** 2) ** 0.5 / (w / 16)))
            for i in range(n + 1):
                x, y = x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n
                d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=255)

    # Car seen from the front: roof, body, headlights and wheels. Generic shape, no brand.
    stroke([(300, 455), (362, 285), (662, 285), (724, 455)])
    r = 46
    body = []
    for cx, cy, start in ((232 + r, 455 + r, 180), (792 - r, 455 + r, 270), (792 - r, 655 - r, 0), (232 + r, 655 - r, 90)):
        for i in range(0, 91, 6):
            t = math.radians(start + i)
            body.append((cx + r * math.cos(t), cy + r * math.sin(t)))
    stroke(body, closed=True)
    for hx in (285, 679):
        hr = 40 * k
        d.ellipse((hx * k - hr, 555 * k - hr, hx * k + hr, 555 * k + hr), fill=255)
    stroke([(318, 655), (318, 740)])
    stroke([(706, 655), (706, 740)])
    return mask.resize((size, size), Image.LANCZOS)


def place(canvas, scale, color, background=None):
    """Glyph scaled by `scale` (relative to the canvas) and centred."""
    size = round(canvas * scale)
    m = glyph_mask(size)
    full = Image.new('L', (canvas, canvas), 0)
    off = (canvas - size) // 2
    full.paste(m, (off, off))
    img = Image.new('RGBA', (canvas, canvas), background + (255,) if background else (0, 0, 0, 0))
    img.paste(Image.new('RGBA', (canvas, canvas), color + (255,)), (0, 0), full)
    return img


def main():
    place(1024, 1.0, GREEN, PAPER).convert('RGB').save('assets/icon.png')
    place(512, ADAPTIVE_SCALE, GREEN).save('assets/android-icon-foreground.png')
    Image.new('RGBA', (512, 512), PAPER + (255,)).save('assets/android-icon-background.png')
    place(432, ADAPTIVE_SCALE, (255, 255, 255)).save('assets/android-icon-monochrome.png')
    place(1024, 1.0, GREEN).save('assets/splash-icon.png')
    place(48, 1.0, GREEN, PAPER).save('assets/favicon.png')


if __name__ == '__main__':
    main()
