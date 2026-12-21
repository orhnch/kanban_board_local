"""assets/kanban.ico simgesini üretir (Pillow gerekir; yalnızca simgeyi değiştirirken çalıştırılır).

Simge, arayüzdeki logoyla aynıdır: mor zemin üzerinde üç beyaz sütun.
"""

from pathlib import Path

from PIL import Image, ImageDraw

ACCENT = (84, 87, 214)
OUT = Path(__file__).resolve().parent.parent / "assets" / "kanban.ico"
SIZES = [16, 20, 24, 32, 40, 48, 64, 128, 256]


def blend(alpha: float) -> tuple[int, int, int]:
    """Beyazın verilen opaklıkla mor zemine karışmış rengi."""
    return tuple(round(255 * alpha + c * (1 - alpha)) for c in ACCENT)


def draw(size: int) -> Image.Image:
    scale = 8  # Kenarlar yumuşak olsun diye büyük çizip küçültüyoruz.
    s = size * scale
    unit = s / 32
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((0, 0, s - 1, s - 1), radius=7 * unit, fill=ACCENT)
    for x, height, alpha in ((6, 18, 1.0), (13.5, 12, 0.8), (21, 8, 0.6)):
        d.rounded_rectangle(
            (x * unit, 7 * unit, (x + 5) * unit, (7 + height) * unit),
            radius=1.5 * unit,
            fill=blend(alpha),
        )
    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    images = [draw(size) for size in SIZES]
    images[-1].save(OUT, sizes=[(s, s) for s in SIZES], append_images=images[:-1])
    print(f"Yazıldı: {OUT}")


if __name__ == "__main__":
    main()
