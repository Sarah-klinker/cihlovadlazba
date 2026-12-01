import json
from collections import OrderedDict
from pathlib import Path

LABELS = {
    "obdelnikova-individualni-vyroba": "Obdélníková cihlová dlažba s individuální povrchovou úpravou · Chateau Valtice · Vinařská 100dola",
    "ctverec-pivovat-cesky-krumlov": "Čtvercová cihlová dlažba · Historický pivovar · PORT1560 · Český Krumlov",
    "obdelnik-zamek-zdar-nad-sazavou": "Obdélníková cihlová dlažba · Zámek · Žďár nad Sázavou · design Alexandra Dýcková",
    "ctverec-radnice-sklepeni-brandys-nad-labem": "Obdélníková cihlová dlažba · Sklepení radnice · Brandýs nad Labem · EHL & KOUMAR ARCHITEKTI",
    "ctverec-hrebcin-hermanuv-mestec": "Čtvercová cihlová dlažba · Hřebčín · Heřmanův Městec",
    "sestiuhelnik-hrad-rostejn": "Šestiúhelníková cihlová dlažba · Hrad Roštejn · Jakub Žák SGL Projekt",
    "obdelnik-habanske-sklepy": "Obdélníková cihlová dlažba · Habánské sklepy · Velké Bílovice",
    "sestiuhelnik-zamek-slavkov": "Šestiúhelníková cihlová dlažba · Zámek Slavkov",
    "ctverec-kaple-sv-anny-vyskov": "Čtvercová cihlová dlažba · Kaple sv. Anny · Vyškov",
    "obdelnik-restaurace": "Obdélníková cihlová dlažba · Stylová restaurace",
}

ROOT = Path(__file__).resolve().parent.parent
GALLERY_URL = "assets/cihlovadlazba/realizace"
manifest_path = ROOT / "assets" / "cihlovadlazba" / "realizace" / "manifest.json"
out_path = ROOT / "scripts" / "gallery-snippet.html"
page_path = ROOT / "realizace.html"


def slot_sizes(index: int, count: int) -> str:
    if count == 1:
        slot = "1140px"
    elif index == 0:
        slot = "680px"
    elif index == 1:
        slot = "480px"
    else:
        slot = "380px"
    return f"(max-width: 960px) 100vw, {slot}"


def image_candidates(file_name: str, full_width: int, count: int) -> list[tuple[str, int]]:
    stem = Path(file_name).stem
    full_url = f"{GALLERY_URL}/{file_name}"
    candidates: list[tuple[str, int]] = []
    for target in (800, 1200):
        if full_width > target:
            candidates.append((f"{GALLERY_URL}/{stem}-{target}.webp", target))
    has_1200 = any(width >= 1200 for _, width in candidates)
    if count == 1 or not has_1200:
        candidates.append((full_url, full_width))
    return candidates


def image_tag(item: dict, alt: str, index: int, count: int) -> str:
    file_name = item["file"]
    full_url = f"{GALLERY_URL}/{file_name}"
    full_width = int(item["width"])
    candidates = image_candidates(file_name, full_width, count)
    src = next((url for url, width in candidates if width == 800), full_url)
    responsive = ""
    if len(candidates) > 1:
        srcset = ", ".join(f"{url} {width}w" for url, width in candidates)
        responsive = f' srcset="{srcset}" sizes="{slot_sizes(index, count)}"'
    return (
        f'            <img src="{src}"{responsive} data-full="{full_url}" '
        f'alt="{alt}" loading="lazy" decoding="async" '
        f'width="{item["width"]}" height="{item["height"]}" />'
    )


manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
groups = OrderedDict((key, []) for key in LABELS)
for item in manifest:
    groups.setdefault(item["project"], []).append(item)

parts: list[str] = []
for project, items in groups.items():
    if not items:
        continue
    label = LABELS.get(project, project)
    parts.append('      <div class="gallery-group">')
    parts.append(f'        <h3 class="gallery-group-title">{label}</h3>')
    parts.append('        <div class="gallery">')
    for index, item in enumerate(items):
        featured = " featured" if index == 0 and len(items) > 1 else ""
        alt = label if len(items) == 1 else f"{label} — fotografie {index + 1}"
        parts.append(f'          <article class="gallery-item{featured}">')
        parts.append(image_tag(item, alt, index, len(items)))
        parts.append("          </article>")
    parts.append("        </div>")
    parts.append("      </div>")
    parts.append("")

snippet = "\n".join(parts)
if not snippet.endswith("\n"):
    snippet += "\n"
out_path.write_text(snippet, encoding="utf-8")
print(f"Wrote {out_path}")

page = page_path.read_text(encoding="utf-8")
start_marker = '<div class="wrap gallery-stack">'
end_marker = '  <section class="contact-band">'
start = page.index(start_marker)
end = page.index(end_marker)
block_end = page.rindex("    </div>", start, end)
page = page[: start + len(start_marker)] + "\n" + snippet + page[block_end:]
page_path.write_text(page, encoding="utf-8")
print(f"Updated {page_path}")
