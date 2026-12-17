"""Normalize player cutouts and signature masks. One process, model loaded once."""

import json
import sys

import numpy as np
from PIL import Image, ImageFilter, ImageOps

_SESSION = None


def log(message):
    print(message, file=sys.stderr, flush=True)


def session():
    global _SESSION
    if _SESSION is None:
        from rembg import new_session

        _SESSION = new_session('u2net_human_seg')
        log('rembg session ready')
    return _SESSION


def open_image(path):
    image = ImageOps.exif_transpose(Image.open(path))
    image = image.convert('RGBA')
    image.thumbnail((1000, 1000), Image.Resampling.LANCZOS)
    return image


def to_array(image):
    return np.array(image)


def from_array(array):
    return Image.fromarray(array.astype(np.uint8), 'RGBA')


def clean_alpha(array, cut):
    alpha = array[..., 3].astype(np.int16)
    alpha = np.where(alpha < cut, 0, alpha)
    soft = (alpha >= cut) & (alpha < 230)
    alpha = alpha.astype(np.float32)
    alpha[soft] = (alpha[soft] - cut) * (255.0 / max(1, 230 - cut))
    array[..., 3] = np.clip(alpha, 0, 255).astype(np.uint8)
    array[array[..., 3] == 0, :3] = 0
    return array


def defringe(array):
    rgb = array[..., :3].astype(np.float32)
    alpha = array[..., 3].astype(np.float32) / 255.0
    rgb = (rgb - (1.0 - alpha[..., None]) * 255.0) / np.maximum(alpha[..., None], 0.05)
    array[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    array[array[..., 3] == 0, :3] = 0
    return array


def content_bbox(array, threshold=12):
    mask = array[..., 3] > threshold
    if not mask.any():
        return None
    ys, xs = np.where(mask)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def center_head(array):
    height, width = array.shape[:2]
    top = max(1, int(height * 0.32))
    region = array[:top, :, 3]
    ys, xs = np.where(region > 40)
    if len(xs) < 12:
        return array
    center = float(xs.mean())
    shift = int(round(width / 2 - center))
    limit = int(width * 0.12)
    shift = max(-limit, min(limit, shift))
    if abs(shift) < 6:
        return array
    moved = np.zeros_like(array)
    if shift > 0:
        moved[:, shift:] = array[:, : width - shift]
    elif shift < 0:
        moved[:, : width + shift] = array[:, -shift:]
    else:
        return array
    return moved


def fit_height(image, target=540):
    width, height = image.size
    if height < 8 or width < 8:
        return None
    scale = target / height
    resized = image.resize((max(2, int(round(width * scale))), target), Image.Resampling.LANCZOS)
    if resized.size[0] > 520:
        scale = 520 / resized.size[0]
        resized = resized.resize((520, max(2, int(round(resized.size[1] * scale)))), Image.Resampling.LANCZOS)
    width, height = resized.size
    pad_x = width % 2
    pad_y = height % 2
    if pad_x or pad_y:
        canvas = Image.new('RGBA', (width + pad_x, height + pad_y), (0, 0, 0, 0))
        canvas.paste(resized, (0, 0))
        resized = canvas
    return resized


def normalize(src, dest, rembg=False):
    image = open_image(src)
    if rembg:
        from rembg import remove

        image = remove(image, session=session())
        image = image.convert('RGBA')
    array = to_array(image)
    opaque = float(np.mean(array[..., 3] > 245))
    transparent = float(np.mean(array[..., 3] < 8))
    if not rembg and transparent < 0.04:
        return {'ok': False, 'reason': 'opaque'}
    if rembg:
        array = defringe(array)
        alpha = Image.fromarray(array[..., 3], 'L').filter(ImageFilter.MinFilter(3))
        array[..., 3] = np.array(alpha)
        array = clean_alpha(array, 24)
    else:
        array = clean_alpha(array, 14)
    box = content_bbox(array)
    if not box:
        return {'ok': False, 'reason': 'empty'}
    array = array[box[1]:box[3], box[0]:box[2]]
    height, width = array.shape[:2]
    if height < 48 or width < 36:
        return {'ok': False, 'reason': 'tiny'}
    if height / max(width, 1) > 2.05:
        array = array[: int(height * 0.6)]
        box = content_bbox(array)
        if not box:
            return {'ok': False, 'reason': 'empty-crop'}
        array = array[box[1]:box[3], box[0]:box[2]]
    array = center_head(array)
    box = content_bbox(array)
    if box:
        array = array[box[1]:box[3], box[0]:box[2]]
    image = fit_height(from_array(array), 540)
    if image is None:
        return {'ok': False, 'reason': 'fit'}
    if image.size[1] < 400 or image.size[1] > 640:
        return {'ok': False, 'reason': f'height {image.size[1]}'}
    image.save(dest, 'WEBP', quality=76, method=6)
    check = Image.open(dest)
    alpha = np.array(check.convert('RGBA'))[..., 3]
    if int(alpha.min()) > 0 or float(np.mean(alpha < 8)) < 0.02:
        return {'ok': False, 'reason': 'no-alpha'}
    return {
        'ok': True,
        'width': image.size[0],
        'height': image.size[1],
        'opaque': round(opaque, 3),
        'transparent': round(float(np.mean(alpha < 8)), 3),
    }


def signature_mask(src, dest):
    image = ImageOps.exif_transpose(Image.open(src)).convert('RGBA')
    image.thumbnail((1600, 900), Image.Resampling.LANCZOS)
    array = np.array(image)
    rgb = array[..., :3].astype(np.float32)
    alpha = array[..., 3].astype(np.float32)
    luminance = rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722
    transparent_bg = float(np.mean(alpha < 12))
    white_bg = float(np.mean((luminance > 185) & (alpha > 180)))
    if transparent_bg < 0.45 and white_bg < 0.58:
        return {'ok': False, 'reason': f'photo bg {transparent_bg:.2f}/{white_bg:.2f}'}
    saturation = rgb.max(axis=-1) - rgb.min(axis=-1)
    colorful = float(np.mean((saturation > 40) & (alpha > 100) & (luminance < 200)))
    if colorful > 0.08 and transparent_bg < 0.4:
        return {'ok': False, 'reason': f'colorful {colorful:.2f}'}
    if float(np.mean(alpha < 10)) > 0.12:
        ink = alpha
    else:
        ink = (255.0 - luminance) * (alpha / 255.0)
    ink = np.clip((ink - 18) * (255.0 / 190.0), 0, 255).astype(np.uint8)
    out = np.zeros_like(array)
    out[..., 3] = ink
    box = content_bbox(out, 20)
    if not box:
        return {'ok': False, 'reason': 'blank'}
    out = out[box[1]:box[3], box[0]:box[2]]
    coverage = float(np.mean(out[..., 3] > 30))
    if coverage < 0.004 or coverage > 0.42:
        return {'ok': False, 'reason': f'coverage {coverage:.3f}'}
    image = from_array(out)
    width, height = image.size
    scale = min(220 / max(height, 1), 760 / max(width, 1), 1.8)
    image = image.resize((max(2, int(width * scale)), max(2, int(height * scale))), Image.Resampling.LANCZOS)
    pad = 8
    canvas = Image.new('RGBA', (image.size[0] + pad * 2, image.size[1] + pad * 2), (0, 0, 0, 0))
    canvas.paste(image, (pad, pad), image)
    canvas.save(dest, 'PNG', optimize=True)
    return {'ok': True, 'width': canvas.size[0], 'height': canvas.size[1], 'coverage': round(coverage, 3)}


def run_batch(kind, jobs_path, report_path):
    jobs = json.load(open(jobs_path, encoding='utf-8'))
    report = {}
    for job in jobs:
        try:
            if kind == 'cutout':
                report[job['id']] = normalize(job['src'], job['dest'], rembg=bool(job.get('rembg')))
            else:
                report[job['id']] = signature_mask(job['src'], job['dest'])
        except Exception as error:
            report[job['id']] = {'ok': False, 'reason': str(error)}
        row = report[job['id']]
        log(f"{job['id']} {row.get('ok')} {row.get('reason', '')}")
    with open(report_path, 'w', encoding='utf-8') as handle:
        json.dump(report, handle)


def main():
    if len(sys.argv) < 2:
        raise SystemExit('usage: image_ops.py cutout|signature jobs.json report.json')
    kind = sys.argv[1]
    if kind not in {'cutout', 'signature'}:
        raise SystemExit(f'unknown {kind}')
    run_batch(kind, sys.argv[2], sys.argv[3])


if __name__ == '__main__':
    main()
