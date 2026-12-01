"""Write width-limited WebP variants for the gallery and the homepage hero.

Gallery originals stay as the lightbox source. A derivative is written only
when the original is wider than the target, so nothing is upscaled:

- ``{stem}-800.webp``
- ``{stem}-1200.webp``

The hero original is left untouched. Beside it the script writes 960 px and
1440 px copies when the source is wider than that.
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
GALLERY = ROOT / "assets" / "cihlovadlazba" / "realizace"
HERO = ROOT / "assets" / "cihlovadlazba" / "hero" / "dlazba_valtice_hero.webp"
GALLERY_WIDTHS = (800, 1200)
HERO_WIDTHS = (960, 1440)
QUALITY = 80


def write_width_variant(source: Path, target_width: int) -> Path | None:
    with Image.open(source) as image:
        width, height = image.size
        if width <= target_width:
            return None
        if image.mode not in {"RGB", "RGBA"}:
            image = image.convert("RGBA" if "A" in image.getbands() else "RGB")
        new_height = round(height * target_width / width)
        resized = image.resize((target_width, new_height), Image.Resampling.LANCZOS)
        destination = source.with_name(f"{source.stem}-{target_width}{source.suffix}")
        resized.save(destination, "WEBP", quality=QUALITY, method=6)
    return destination


VARIANT_SUFFIXES = ("-800", "-1200", "-960", "-1440")


def variant_sources(folder: Path) -> list[Path]:
    sources: list[Path] = []
    for path in sorted(folder.glob("*.webp")):
        if path.stem.endswith(VARIANT_SUFFIXES):
            continue
        sources.append(path)
    return sources


def convert_folder(folder: Path, widths: tuple[int, ...]) -> None:
    for source in variant_sources(folder):
        original_kb = source.stat().st_size / 1024
        written: list[str] = []
        for target in widths:
            destination = write_width_variant(source, target)
            if destination is None:
                continue
            written.append(f"{destination.name} {destination.stat().st_size / 1024:.0f} KB")
        detail = ", ".join(written) if written else "no smaller size"
        print(f"{source.name} ({original_kb:.0f} KB) -> {detail}")


def main() -> None:
    convert_folder(GALLERY, GALLERY_WIDTHS)
    if not HERO.exists():
        raise FileNotFoundError(HERO)
    with Image.open(HERO) as hero:
        print(f"hero {hero.size[0]}x{hero.size[1]}")
    convert_folder(HERO.parent, HERO_WIDTHS)


if __name__ == "__main__":
    main()
