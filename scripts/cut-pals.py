"""Cuts the character sheet into animated layers: soft fur edges, clean colours, and a depth surface per layer.

Input:  design/higgsfield/plates-v1.png (sheet), cast-v1.png (Pobbo's floppy ear)
Output: design/prototype/pals/<pal>-<layer>.webp and pals.json
"""
import json, sys
from concurrent.futures import ThreadPoolExecutor
import cv2, numpy as np
from scipy import ndimage as ndi

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
SHEET = cv2.imread(f'{ROOT}/design/higgsfield/plates-v1.png').astype(np.float32) / 255
CAST = cv2.imread(f'{ROOT}/design/higgsfield/cast-v1.png').astype(np.float32) / 255
PX = 800.0      # sheet pixels per scene unit
OUT = 0.62      # texture scale
rng = np.random.default_rng(7)

def blur(a, s): return cv2.GaussianBlur(a, (0, 0), s)
def spread(img, mask, s):
    """Average colour of the masked pixels nearby (normalised blur)."""
    m = mask.astype(np.float32); w = blur(m, s) + 1e-5
    return blur(img * m[..., None], s) / w[..., None]
def spread_far(img, mask, s=12):
    out = spread(img, mask, s); known = blur(mask.astype(np.float32), s) > 0.02
    idx = ndi.distance_transform_edt(~known, return_distances=False, return_indices=True)
    return blur(out[idx[0], idx[1]], 5)
def smooth_poly(pts, n=14):
    """Closed Catmull-Rom curve through the points."""
    p = np.array(pts, float); out = []
    for i in range(len(p)):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % len(p)], p[(i + 2) % len(p)]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out)

def matte(img, keep, solid=None):
    """Alpha and decontaminated colour against a nearly flat background."""
    bg0 = np.array([230, 223, 211], np.float32) / 255
    d = np.linalg.norm(img - bg0, axis=2)
    core = ndi.binary_fill_holes(ndi.binary_opening((d > 0.17) & keep, iterations=3)) if keep is not None else d > .17
    if solid is not None: core = ((d > 0.1) & keep) | (core & solid)
    lab, n = ndi.label(core); sizes = ndi.sum(core, lab, range(1, n + 1)); core = np.isin(lab, 1 + np.flatnonzero(sizes > 4000))
    sure = ndi.binary_erosion(core, iterations=16); far = ~ndi.binary_dilation(core, iterations=34)
    B = spread_far(img, far & keep, 40) if (far & keep).sum() > 500 else np.broadcast_to(bg0, img.shape).copy()
    F = spread_far(img, sure, 10)
    v = F - B; a = ((img - B) * v).sum(2) / np.maximum((v * v).sum(2), 0.004)
    a = np.clip((a - 0.06) / 0.86, 0, 1); a[sure] = 1; a[far] = 0
    inner = ndi.distance_transform_edt(core); a = np.maximum(a, np.clip((inner - 5) / 9, 0, 1))
    C = np.where(a[..., None] > 0.03, (img - (1 - a[..., None]) * B) / np.maximum(a[..., None], 0.03), F)
    k = np.clip(a * 1.6 - 0.2, 0, 1)[..., None]
    return a, np.clip(C * k + F * (1 - k), 0, 1), core

def soft_mask(shape, pts, x0, y0, feather, ragged=0, grow=0):
    m = np.zeros(shape, np.uint8); poly = smooth_poly(pts) - [x0, y0]
    cv2.fillPoly(m, [np.round(poly * 16).astype(np.int32)], 1, shift=4)
    sd = ndi.distance_transform_edt(m) - ndi.distance_transform_edt(1 - m)
    if ragged:
        n = blur(rng.standard_normal(shape).astype(np.float32), 2.2); n = cv2.blur(n, (3, 15)); sd = sd + n / n.std() * ragged
    return np.clip((sd + grow) / feather + 0.5, 0, 1).astype(np.float32)

def heights(a, depth, cols=44):
    k = 1 / 8; s = cv2.resize(a, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); s = np.pad(s, 2)
    d = ndi.distance_transform_edt(s > 0.5); R = max(d.max(), 1); t = np.clip(d / R, 0, 1); z = np.sqrt(1 - (1 - t) ** 2) * R / k / PX * depth
    z = blur(z.astype(np.float32), 2.5)[2:-2, 2:-2]; rows = max(8, round(cols * a.shape[0] / a.shape[1]))
    return cols, rows, cv2.resize(z, (cols + 1, rows + 1), interpolation=cv2.INTER_AREA)

def save(pal, name, a, C, box, cx, base, depth, order, extra=None):
    ys, xs = np.where(a > 0.01); pad = 6; y0, y1, x0, x1 = max(ys.min() - pad, 0), min(ys.max() + pad, a.shape[0]), max(xs.min() - pad, 0), min(xs.max() + pad, a.shape[1])
    a, C = a[y0:y1, x0:x1], C[y0:y1, x0:x1]
    rgba = np.dstack([C, a]); small = cv2.resize(rgba, None, fx=OUT, fy=OUT, interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{ROOT}/design/prototype/pals/{pal}-{name}.webp', (np.clip(small, 0, 1) * 255 + 0.5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
    cols, rows, z = heights(a, depth); X0, Y0 = box[0] + x0, box[1] + y0
    return dict(name=name, file=f'{pal}-{name}.webp', x=round((X0 - cx) / PX, 4), y=round((base - Y0) / PX, 4), w=round((x1 - x0) / PX, 4), h=round((y1 - y0) / PX, 4), cols=cols, rows=rows, z=[int(v) for v in np.round(z.ravel() * 1000)], order=order, **(extra or {}))

def mend_side(a, C, line, x0, y0, sign, inset=16):
    """Under the arm there is no body in the picture: mirror the body's own fur across the cut line."""
    a, C = a.copy(), C.copy(); ys = np.array([p[1] for p in line], float) - y0; xs = np.array([p[0] for p in line], float) - x0; W = a.shape[1]; jit = np.convolve(rng.standard_normal(a.shape[0]), np.ones(5) / 5, 'same') * 5
    for y in range(int(ys[0]), int(ys[-1])):
        xe = int(np.interp(y, ys, xs)) - sign * inset; n = 90; idx = xe + sign * np.arange(1, n); src = xe - sign * np.arange(1, n); ok = (idx >= 0) & (idx < W)
        C[y, idx[ok]] = C[y, src[ok]]; a[y, idx[ok]] = np.clip((inset + 9 + jit[y] - np.arange(1, n)[ok]) / 13 + 0.5, 0, 1)
    return a, C

def even_out(C, cx, cy, rx, ry, tone, strength=0.85):
    """Replaces only the low-frequency tone inside an ellipse, keeping every fur strand."""
    yy, xx = np.mgrid[:C.shape[0], :C.shape[1]]; r = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2); m = (np.clip((1.12 - r) / 0.6, 0, 1) ** 1.3 * strength)[..., None]
    low = blur(C, 22); shade = (1 + 0.06 * np.clip((cy - yy) / ry, -1, 1))[..., None]
    return np.clip(C + (np.array(tone, np.float32)[None, None] * shade - low) * m, 0, 1).astype(np.float32)

def pobbo():
    box = (1740, 580, 3780, 2900); x0, y0, x1, y1 = box; img = SHEET[y0:y1, x0:x1].copy(); H, W = img.shape[:2]; cx, base = 2755, 2842
    keep = np.ones((H, W), bool); keep[:70] = False; keep[:640 - y0 + 30, 200:760] &= True
    a, C, core = matte(img, keep); M = lambda pts, f=16, r=0, g=0: soft_mask((H, W), pts, x0, y0, f, r, g)
    armL = [(2085, 1600), (2183, 1572), (2280, 1612), (2322, 1712), (2282, 1825), (2200, 1930), (2118, 2010), (2098, 2100), (2050, 2175), (1990, 2240), (1985, 2350), (1790, 2350), (1742, 2130), (1770, 1880), (1880, 1700), (1990, 1610)]
    armR = [(2 * 2755 - x + (0 if y > 1500 else 0), y) for x, y in armL]; armR = [(x - 0, y) for x, y in armR]
    side = [(2232, 1075), (2130, 1240), (2060, 1420), (2020, 1540), (1995, 1640), (2030, 1735), (2085, 1810), (2098, 2010), (2085, 2170), (2070, 2330)]
    body = side + [(2110, 2480), (2200, 2700), (2300, 2900), (3230, 2900), (3310, 2700), (3400, 2480)] + [(3440, 2330), (3425, 2170), (3412, 2010), (3425, 1810), (3480, 1735), (3515, 1640), (3490, 1540), (3450, 1420), (3385, 1240), (3290, 1110), (3215, 1010), (3090, 905), (2965, 828), (2860, 760), (2760, 690), (2640, 690), (2540, 735), (2462, 798), (2375, 862), (2295, 955)]
    C = even_out(C, 2745 - x0, 1470 - y0, 330, 250, (0.60, 0.77, 0.91)); layers = []
    bl = [(2075, 1790), (2100, 1850), (2098, 2010), (2100, 2168)]; bA, bC = mend_side(a, C, bl, x0, y0, -1); bA, bC = mend_side(bA, bC, [(2 * 2755 - x + 2, y) for x, y in bl], x0, y0, 1)
    layers.append(save('pobbo', 'body', np.minimum(bA, M(body, 18, 4, 6)), bC, box, cx, base, 0.62, 3))
    for n, p, s in (('armL', armL, -1), ('armR', armR, 1)):
        layers.append(save('pobbo', n, a * M(p, 24, 3), C, box, cx, base, 0.8, 6, dict(pivot=[round(s * 0.715, 3), round((base - 1712) / PX, 3)], hand=[round(s * 1.03, 3), round((base - 2190) / PX, 3)])))
    earL = [(2100, 640), (2560, 640), (2560, 900), (2420, 1000), (2330, 1090), (2200, 1090), (2100, 1000)]
    layers.append(save('pobbo', 'earL', a * M(earL, 16), C, box, cx, base, 0.6, 1, dict(pivot=[round((2360 - cx) / PX, 3), round((base - 930) / PX, 3)])))
    k = 1.854; e = CAST[170:440, 1380:1730]; e = cv2.resize(e, None, fx=k, fy=k, interpolation=cv2.INTER_LANCZOS4); ex, ey = 2813, 561
    bg = np.array(e[:20, -40:]).reshape(-1, 3).mean(0); d = np.linalg.norm(e - bg, axis=2); core = ndi.binary_fill_holes(d > 0.2); sure = ndi.binary_erosion(core, iterations=12); far = ~ndi.binary_dilation(core, iterations=26)
    B = spread_far(e, far, 40); F = spread_far(e, sure, 8); v = F - B; ea = np.clip((((e - B) * v).sum(2) / np.maximum((v * v).sum(2), .004) - .05) / .85, 0, 1); ea[sure] = 1; ea[far] = 0
    kk = np.clip(ea * 1.6 - .2, 0, 1)[..., None]; eC = np.clip(((e - (1 - ea[..., None]) * B) / np.maximum(ea[..., None], .05)) * kk + F * (1 - kk), 0, 1)
    flap = [(ex + 40, ey + 20), (ex + 330, ey - 10), (ex + 640, ey + 150), (ex + 640, ey + 360), (ex + 520, ey + 410), (ex + 430, ey + 480), (ex + 330, ey + 470), (ex + 180, ey + 380), (ex + 60, ey + 320), (ex + 20, ey + 180)]
    ea = ea * soft_mask(ea.shape, flap, ex, ey, 16)
    layers.append(save('pobbo', 'earR', ea.astype(np.float32), eC.astype(np.float32), (ex, ey), cx, base, 0.6, 1, dict(pivot=[round((3080 - cx) / PX, 3), round((base - 930) / PX, 3)])))
    return 'pobbo', layers

def snoozle():
    box = (3720, 700, 5300, 2900); x0, y0, x1, y1 = box; img = SHEET[y0:y1, x0:x1].copy(); H, W = img.shape[:2]; cx, base = 4495, 2850
    keep = np.ones((H, W), bool); keep[:45] = False; keep[:200, :300] = False; keep[: 960 - y0 - 20, : 4150 - x0] = False; keep[:60, 1200:] = False
    a, C, core = matte(img, keep); M = lambda pts, f=16, r=0, g=0: soft_mask((H, W), pts, x0, y0, f, r, g)
    armL = [(4010, 1885), (4095, 1855), (4180, 1890), (4215, 1975), (4185, 2070), (4110, 2160), (4035, 2220), (4018, 2275), (3960, 2350), (3915, 2440), (3755, 2440), (3725, 2230), (3800, 2010), (3900, 1890)]
    armR = [(2 * 4495 - x + 8, y) for x, y in armL]
    left = [(4090, 1840), (3995, 1890), (3985, 1985), (4025, 2070), (4028, 2160), (4016, 2280), (4022, 2420), (4060, 2600), (4120, 2760), (4120, 2900)]
    head = [(4160, 1060), (4060, 1180), (3990, 1300), (3940, 1440), (3930, 1560), (3960, 1690), (4030, 1800)]
    body = head + left + [(4880, 2900), (4880, 2760), (4935, 2600), (4975, 2420), (4982, 2280), (4970, 2160), (4973, 2070), (5013, 1985), (5003, 1890), (4908, 1840), (4960, 1800), (5030, 1700), (5060, 1730), (5160, 1770), (5290, 1700), (5290, 1500), (5230, 1100), (5100, 850), (4900, 740), (4600, 705), (4300, 800), (4160, 950)]
    C2 = even_out(C, 4495 - x0, 1590 - y0, 250, 190, (0.83, 0.75, 0.70), 0.55)
    bl = [(4022, 2020), (4030, 2090), (4028, 2180), (4018, 2290)]; bA, bC = mend_side(a, C2, bl, x0, y0, -1, 30); bA, bC = mend_side(bA, bC, [(2 * 4495 - x + 8, y) for x, y in bl], x0, y0, 1, 30)
    layers = [save('snoozle', 'body', np.minimum(bA, M(body, 18, 4, 6)), bC, box, cx, base, 0.62, 3)]
    for n, p, s in (('armL', armL, -1), ('armR', armR, 1)):
        layers.append(save('snoozle', n, a * M(p, 24, 3), C, box, cx, base, 0.8, 6, dict(pivot=[round(s * 0.50, 3), round((base - 1975) / PX, 3)], hand=[round(s * 0.80, 3), round((base - 2330) / PX, 3)])))
    earL = [(3880, 930), (4120, 930), (4165, 1000), (4150, 1120), (4110, 1230), (4050, 1330), (3930, 1330), (3870, 1200)]
    layers.append(save('snoozle', 'earL', a * M(earL, 16), C, box, cx, base, 0.6, 1, dict(pivot=[round((4110 - cx) / PX, 3), round((base - 1180) / PX, 3)])))
    return 'snoozle', layers

def spiral_tail(shape, x0, y0, tone):
    """Draws the tail as a shaded tube along a spiral. In the sheet the left arm covers part of it."""
    k = np.array([(1040, 2680, 74), (900, 2713, 72), (780, 2712, 70), (660, 2690, 66), (545, 2630, 62), (465, 2535, 59), (440, 2430, 57), (468, 2320, 56), (545, 2250, 55), (640, 2232, 53), (725, 2275, 50), (772, 2360, 48), (772, 2450, 45), (725, 2520, 42), (650, 2540, 40), (580, 2505, 37), (548, 2435, 35), (572, 2370, 33), (632, 2345, 30), (688, 2378, 28), (700, 2435, 26), (668, 2475, 24), (628, 2462, 21), (622, 2428, 18)], float)
    n = 40; pts = []
    for i in range(len(k) - 1):
        a, b, c, d = k[max(i - 1, 0)], k[i], k[i + 1], k[min(i + 2, len(k) - 1)]
        for t in np.linspace(0, 1, n, endpoint=False): pts.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    pts = np.array(pts); yy, xx = np.mgrid[:shape[0], :shape[1]].astype(np.float32); best = np.full(shape, 9.0, np.float32); nx = np.zeros(shape, np.float32); ny = np.zeros(shape, np.float32); w = np.ones(shape, np.float32)
    for x, y, r in pts:
        x -= x0; y -= y0; m = int(r) + 6; ya, yb, xa, xb = max(int(y) - m, 0), int(y) + m, max(int(x) - m, 0), int(x) + m
        dx, dy = (xx[ya:yb, xa:xb] - x) / r, (yy[ya:yb, xa:xb] - y) / r; q = np.hypot(dx, dy); better = q < best[ya:yb, xa:xb]
        for arr, val in ((best, q), (nx, dx), (ny, -dy), (w, np.full_like(q, r))): arr[ya:yb, xa:xb][better] = val[better]
    nz = np.sqrt(np.clip(1 - best ** 2, 0, 1)); lit = np.clip(0.34 * nx + 0.52 * ny + 0.78 * nz, 0, 1); shade = 0.60 + 0.62 * lit - 0.16 * (1 - nz) ** 2
    shade *= 1 - 0.30 * np.clip((xx + x0 - 760) / 260, 0, 1) * (yy + y0 > 2580); grain = blur(rng.standard_normal(shape).astype(np.float32), 2.0); shade += grain / grain.std() * 0.010
    a = np.clip((1 - best) * w / 2.5 + 0.5, 0, 1).astype(np.float32); return a, np.clip(tone[None, None] * blur(shade.astype(np.float32), 1.5)[..., None], 0, 1).astype(np.float32)

def ziggy():
    box = (340, 1000, 1720, 2900); x0, y0, x1, y1 = box; img = SHEET[y0:y1, x0:x1].copy(); H, W = img.shape[:2]; cx, base = 1130, 2856
    keep = np.ones((H, W), bool); torso = soft_mask((H, W), [(930, 2020), (1330, 2020), (1385, 2200), (1390, 2350), (1300, 2520), (1130, 2560), (960, 2520), (880, 2380), (880, 2200)], x0, y0, 2) > 0.5; torso |= soft_mask((H, W), [(720, 1480), (1130, 1150), (1540, 1480), (1560, 1660), (1400, 1850), (1130, 1900), (860, 1850), (700, 1660)], x0, y0, 2) > 0.5
    a, C, core = matte(img, keep, torso); M = lambda pts, f=10, r=0, g=0: soft_mask((H, W), pts, x0, y0, f, r, g)
    armL = [(905, 1965), (930, 2040), (892, 2092), (835, 2180), (785, 2270), (745, 2340), (733, 2405), (694, 2408), (688, 2440), (672, 2484), (630, 2478), (606, 2400), (603, 2330), (640, 2250), (720, 2160), (800, 2060), (858, 1990)]
    armR = [(1385, 1955), (1335, 1980), (1318, 2025), (1338, 2070), (1384, 2098), (1428, 2195), (1482, 2300), (1500, 2370), (1530, 2425), (1570, 2425), (1585, 2505), (1665, 2510), (1690, 2400), (1675, 2300), (1625, 2195), (1550, 2095), (1470, 1995), (1420, 1955)]
    body = [(1130, 1040), (1040, 1130), (980, 1200), (860, 1205), (770, 1270), (690, 1370), (665, 1480), (700, 1570), (655, 1660), (690, 1770), (800, 1880), (888, 1930), (898, 1990), (893, 2085), (864, 2165), (847, 2240), (844, 2310), (852, 2400), (872, 2470), (856, 2560), (852, 2625), (868, 2700), (858, 2748), (780, 2768), (730, 2800), (745, 2860), (900, 2880), (1130, 2880), (1400, 2880), (1540, 2870), (1545, 2780), (1420, 2740), (1430, 2600), (1400, 2470), (1425, 2370), (1430, 2270), (1400, 2150), (1378, 2090), (1374, 1990), (1376, 1930), (1470, 1880), (1580, 1770), (1615, 1660), (1575, 1560), (1595, 1470), (1570, 1370), (1500, 1260), (1400, 1205), (1280, 1200), (1220, 1130)]
    layers = [save('ziggy', 'body', np.minimum(a, M(body, 8, 0, 0)), C, box, cx, base, 0.62, 3)]
    right = a * M(armR, 16)
    layers.append(save('ziggy', 'armR', right, C, box, cx, base, 0.7, 6, dict(pivot=[round((1385 - cx) / PX, 3), round((base - 2030) / PX, 3)], hand=[round((1610 - cx) / PX, 3), round((base - 2410) / PX, 3)])))
    fx = 2 * cx - x1   # mirrored picture: its left edge, in sheet pixels
    layers.append(save('ziggy', 'armL', right[:, ::-1].copy(), np.clip(C[:, ::-1] * 0.84, 0, 1).copy(), (fx, y0, 0, 0), cx, base, 0.7, 6, dict(pivot=[round((cx - 1385) / PX, 3), round((base - 2030) / PX, 3)], hand=[round((cx - 1610) / PX, 3), round((base - 2410) / PX, 3)])))
    tA, tC = spiral_tail((H, W), x0, y0, C[(M([(400, 2300), (480, 2300), (480, 2560), (420, 2560)], 2) > 0.9) & core].mean(0))
    layers.append(save('ziggy', 'tail', tA, tC, box, cx, base, 0.6, 1, dict(pivot=[round((900 - cx) / PX, 3), round((base - 2690) / PX, 3)])))
    return 'ziggy', layers

if __name__ == '__main__':
    with ThreadPoolExecutor(3) as ex: result = dict(f.result() for f in [ex.submit(f) for f in (pobbo, ziggy, snoozle)])
    json.dump(result, open(f'{ROOT}/design/prototype/pals/pals.json', 'w'), separators=(',', ':'))
    print({k: [l['name'] for l in v] for k, v in result.items()})
