"""Draws the Pobbo & Pals logo as vector files. The lettering is Gabarito (OFL-1.1) turned into outlines, so it looks the same everywhere.

Output in design/logo/ (and a copy for the prototype pages): logo, logo-stacked (each also -dark), mark, favicon
"""
import os
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

INK, HONEY, DEEP, CREAM, PAPER = '#1d333d', '#e0a552', '#c9781a', '#f6e7cb', '#fbfdfd'
OUT = ['design/logo/', 'design/prototype/logo/']

# Pobbo's head is the letter "o" and a speech bubble at once: two ears (one folded), a face, and a small tail because the pals talk back.
# Drawn in a 200-unit box; the head itself spans x 14 to 186 and y 34 to 190.
def head(line=INK, tail=True):
    t = f'<path fill="{HONEY}" d="M150 158c4 16 12 30 27 40 3.500 2.300 2 7.600-2.200 7.700-24 .8-46-8-60-24z"/>' if tail else ''
    return f'''{t}<circle cx="48" cy="46" r="30" fill="{HONEY}"/><circle cx="50" cy="49" r="15.500" fill="{CREAM}"/><circle cx="152" cy="46" r="30" fill="{HONEY}"/>
<ellipse cx="100" cy="112" rx="86" ry="78" fill="{HONEY}"/>
<path fill="{DEEP}" d="M121 33c5-15 20-23 36-19 17 4 28 19 28.500 36 .3 9.500-9.600 14.500-17.200 9-14-10.200-29.800-18.600-47.300-26z"/>
<ellipse cx="100" cy="140" rx="34" ry="26" fill="{CREAM}"/>
<circle cx="64" cy="108" r="13" fill="{line}"/><circle cx="136" cy="108" r="13" fill="{line}"/><circle cx="68.500" cy="103" r="4.600" fill="{PAPER}"/><circle cx="140.500" cy="103" r="4.600" fill="{PAPER}"/>
<ellipse cx="100" cy="128" rx="10" ry="7" fill="{line}"/><path fill="none" stroke="{line}" stroke-width="7" stroke-linecap="round" d="M84 143c7 10 25 10 32 0"/>'''

font = instantiateVariableFont(TTFont('design/prototype/fonts/gabarito-latin-wght-normal.woff2'), {'wght': 900})
glyphs, cmap, upm = font.getGlyphSet(), font.getBestCmap(), font['head'].unitsPerEm

def word(text, size, x, y, track):
    """Outlines for `text`; returns the path data, the pen position after it, and the box of each letter."""
    k, d, boxes = size / upm, [], []
    for ch in text:
        g = cmap[ord(ch)]; pen = SVGPathPen(glyphs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')); glyphs[g].draw(TransformPen(pen, (k, 0, 0, -k, x, y))); d.append(pen.getCommands())
        b = BoundsPen(glyphs); glyphs[g].draw(b); boxes.append([x + b.bounds[0] * k, y - b.bounds[3] * k, x + b.bounds[2] * k, y - b.bounds[1] * k] if b.bounds else None); x += glyphs[g].width * k + track * size
    return ''.join(d), x, boxes

def pobbo(size, x, y, ink):
    """The word Pobbo with the head as its last letter, a touch larger than a normal o."""
    d, _, boxes = word('Pobbo', size, x, y, -0.004); l, t, r, b = boxes[4]; d, _, _ = word('Pobb', size, x, y, -0.004); l += 0.012 * size; s = (r - l) * 1.24 / 172
    return f'<path fill="{ink}" d="{d}"/><g transform="translate({l - 14 * s:.2f} {b + 0.012 * size - 190 * s:.2f}) scale({s:.4f})">{head()}</g>', l + 172 * s

def write(name, w, h, body, label='Pobbo &amp; Pals'):
    for out in OUT: os.makedirs(out, exist_ok=True); open(out + name, 'w', encoding='utf8').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:g} {h:g}" role="img" aria-label="{label}">\n<title>{label}</title>\n{body}\n</svg>\n')

write('mark.svg', 200, 212, f'<g transform="translate(0 2)">{head()}</g>'); write('favicon.svg', 200, 200, f'<g transform="translate(3 -8) scale(.97)">{head(tail=False)}</g>')
for suffix, ink, second in (('', INK, DEEP), ('-dark', PAPER, HONEY)):
    first, end = pobbo(150, 6, 142, ink); d, right, _ = word('& Pals', 150, end + 36, 142, -0.004); write(f'logo{suffix}.svg', round(right + 4), 162, f'{first}<path fill="{second}" d="{d}"/>')
    first, end = pobbo(200, 6, 172, ink); d, right, _ = word('& Pals', 104, 0, 0, 0); d, _, _ = word('& Pals', 104, (end - right) / 2 + 4, 288, 0); write(f'logo-stacked{suffix}.svg', round(end + 8), 300, f'{first}<path fill="{second}" d="{d}"/>')
print('ok')
