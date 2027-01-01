#!/usr/bin/env python3
"""Build the app's game page from the web game.

The web page (blackout-protocol/index.html) is the one source. This copies it into the app with
the app's own <head> (bundled fonts, no web manifest or icons) and every comment removed, and copies
the sound cues in blackout-protocol/sfx/ next to it (the app plays them natively, by file name).

  python3 sync-from-web.py           write CyberDefense/Game/index.html
  python3 sync-from-web.py --check   exit 1 if the app copy is out of date
"""
import re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
WEB = HERE.parent / 'blackout-protocol' / 'index.html'
APP = HERE / 'CyberDefense' / 'Game' / 'index.html'
SFX = WEB.parent / 'sfx'

APP_HEAD = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="color-scheme" content="dark">
<title>CyberDefense</title>
<style>
@font-face{font-family:"Michroma";src:url("Michroma-Regular.ttf") format("truetype");font-weight:400;font-display:block}
@font-face{font-family:"Oxygen";src:url("Oxygen-Light.ttf") format("truetype");font-weight:300;font-display:block}
@font-face{font-family:"Oxygen";src:url("Oxygen-Regular.ttf") format("truetype");font-weight:400;font-display:block}
@font-face{font-family:"Oxygen";src:url("Oxygen-Bold.ttf") format("truetype");font-weight:700;font-display:block}
'''

TRAILING = re.compile(r'(?<=[;{}),\]])\s+//\s.*$')


def strip(body: str) -> str:
    style_end = body.index('</style>')
    css, rest = body[:style_end], body[style_end:]
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    rest = re.sub(r'<!--.*?-->', '', rest, flags=re.S)
    out, in_block = [], False
    for line in (css + rest).split('\n'):
        t = line.strip()
        if in_block:
            in_block = '*/' not in t
            continue
        if t.startswith('/*'):
            in_block = '*/' not in t
            continue
        if t.startswith('//'):
            continue
        line = TRAILING.sub('', line).rstrip()
        if not line and out and not out[-1]:
            continue
        out.append(line)
    return '\n'.join(out)


def build() -> str:
    web = WEB.read_text()
    root = web.index('\n:root{') + 1
    return APP_HEAD + '\n' + strip(web[root:])


def sounds() -> dict:
    """What the app's Game folder should hold for sound: every cue the web has, by name."""
    return {f.name: f.read_bytes() for f in sorted(SFX.glob('*.wav'))}


if __name__ == '__main__':
    page, cues = build(), sounds()
    game = APP.parent
    have = {f.name: f.read_bytes() for f in game.glob('*.wav')}
    if '--check' in sys.argv:
        same = APP.exists() and APP.read_text() == page and have == cues
        print('app copy is in sync' if same else 'app copy is out of date: run python3 sync-from-web.py')
        sys.exit(0 if same else 1)
    APP.write_text(page)
    for name in have.keys() - cues.keys():
        (game / name).unlink()
    for name, data in cues.items():
        if have.get(name) != data:
            (game / name).write_bytes(data)
    print(f'wrote {APP.relative_to(HERE)} and {len(cues)} sounds from {WEB.parent.relative_to(HERE.parent)}')
