"""Build the self-hosted Poppins file used by the site.

Poppins is published by the Indian Type Foundry under the SIL Open Font
License. The script downloads their variable font, keeps weights 300–700,
and subsets Latin plus Latin Extended so Czech diacritics remain.
The license is written next to the webfont.
"""

from __future__ import annotations

import io
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "assets" / "cihlovadlazba" / "fonts"
FONT_URL = (
    "https://raw.githubusercontent.com/itfoundry/Poppins/master/"
    "variable/TTF%20(Beta)/Poppins-VariableFont_wght.ttf"
)
OFL_URL = "https://raw.githubusercontent.com/itfoundry/Poppins/master/OFL.txt"
UNICODES = ",".join(
    [
        "U+0000-00FF",
        "U+0100-02BA",
        "U+02BD-02C5",
        "U+02C6-02CC",
        "U+02CE-02D7",
        "U+02DA",
        "U+02DC-02FF",
        "U+0304",
        "U+0308",
        "U+0329",
        "U+1D00-1DBF",
        "U+1E00-1E9F",
        "U+1EF2-1EFF",
        "U+2000-206F",
        "U+20A0-20C0",
        "U+2113",
        "U+2122",
        "U+2191",
        "U+2193",
        "U+2212",
        "U+2215",
        "U+2C60-2C7F",
        "U+A720-A7FF",
        "U+FEFF",
        "U+FFFD",
    ]
)
CZECH = "áčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ"


def set_family_name(font: TTFont, family: str) -> None:
    """The upstream variable file is named for its Devanagari default instance."""
    table = font["name"]
    targets = {1, 4, 16}
    for record in list(table.names):
        if record.nameID in targets:
            table.setName(family, record.nameID, record.platformID, record.platEncID, record.langID)
        elif record.nameID == 6:
            table.setName(
                family.replace(" ", ""),
                record.nameID,
                record.platformID,
                record.platEncID,
                record.langID,
            )


def download(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": "cihlovadlazba-font-build"})
    with urllib.request.urlopen(request) as response:
        return response.read()


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "OFL.txt").write_bytes(download(OFL_URL))

    source = TTFont(io.BytesIO(download(FONT_URL)))
    limited = instantiateVariableFont(source, {"wght": (300, 700)})

    with tempfile.TemporaryDirectory() as temporary:
        temp_path = Path(temporary) / "poppins-wght.ttf"
        limited.save(temp_path)
        destination = OUT_DIR / "poppins-latin.woff2"
        subprocess.run(
            [
                sys.executable,
                "-m",
                "fontTools.subset",
                str(temp_path),
                f"--unicodes={UNICODES}",
                f"--output-file={destination}",
                "--flavor=woff2",
                "--name-IDs+=13,14",
            ],
            check=True,
        )

    font = TTFont(destination)
    set_family_name(font, "Poppins")
    font.flavor = "woff2"
    font.save(destination)
    cmap = font.getBestCmap()
    missing = [char for char in CZECH if ord(char) not in cmap]
    axis = font["fvar"].axes[0]
    print(
        f"{destination.name} {destination.stat().st_size // 1024} KB, "
        f"wght {axis.minValue:g}–{axis.maxValue:g} default {axis.defaultValue:g}"
    )
    if missing:
        raise SystemExit(f"Missing Czech glyphs: {''.join(missing)}")
    print("Czech diacritics present")


if __name__ == "__main__":
    main()
