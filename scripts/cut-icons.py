"""Cuts the 12-icon sheet into transparent pictures. Input: design/higgsfield/icons-v1.png. Output: design/prototype/icons/*.webp"""
import cv2, numpy as np
from scipy import ndimage as ndi
NAMES = ['mic', 'book', 'parrot', 'palette', 'home', 'keys', 'dino', 'moon', 'octopus', 'dragon', 'pancake', 'duck']
im = cv2.imread('design/higgsfield/icons-v1.png').astype(np.float32) / 255; H, W = im.shape[:2]; cw, ch = W / 4, H / 3
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
for i, name in enumerate(NAMES):
    x, y = int((i % 4) * cw), int((i // 4) * ch); c = im[y:y + int(ch), x:x + int(cw)]
    edge = np.concatenate([c[:12].reshape(-1, 3), c[-12:].reshape(-1, 3), c[:, :12].reshape(-1, 3), c[:, -12:].reshape(-1, 3)]); bg = np.median(edge, 0)
    d = np.linalg.norm(c - bg, axis=2); core = ndi.binary_fill_holes(d > 0.085); lab, n = ndi.label(core); size = ndi.sum(core, lab, range(1, n + 1)); core = np.isin(lab, 1 + np.flatnonzero(size > 90))
    if name == 'palette': core &= ~(ndi.binary_opening(d < 0.05, iterations=6))
    sd = ndi.distance_transform_edt(core) - ndi.distance_transform_edt(~core); a = np.clip(sd / 2.4 + 0.35, 0, 1).astype(np.float32); a = blur(a, 0.7)
    inside = ndi.binary_erosion(core, iterations=3); w = blur(inside.astype(np.float32), 3) + 1e-4; near = blur(c * inside[..., None], 3) / w[..., None]; k = np.clip((sd - 1) / 4, 0, 1)[..., None]; col = c * k + np.where(w[..., None] > 0.01, near, c) * (1 - k)
    ys, xs = np.where(a > 0.02); p = 10; s = max(ys.max() - ys.min(), xs.max() - xs.min()) + 2 * p; cy, cx = (ys.max() + ys.min()) // 2, (xs.max() + xs.min()) // 2
    rgba = cv2.copyMakeBorder(np.dstack([col, a]), s, s, s, s, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0)); cy += s; cx += s; q = rgba[cy - s // 2:cy + s // 2, cx - s // 2:cx + s // 2]
    cv2.imwrite(f'design/prototype/icons/{name}.webp', (np.clip(cv2.resize(q, (360, 360), interpolation=cv2.INTER_AREA), 0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
