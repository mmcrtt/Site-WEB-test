#!/usr/bin/env python3
"""
Scan site/images/ and write site/js/images.json.
Optionally generate thumbnails if Pillow is installed.

Usage:
  python3 scripts/generate_images.py

This script is safe to run locally. It writes `site/js/images.json` describing
all images and their optional thumbnail paths.
"""
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'site'
IMAGES_DIR = ROOT / 'images'
JS_DIR = ROOT / 'js'
OUT_FILE = JS_DIR / 'images.json'
THUMBS_DIR = IMAGES_DIR / 'thumbs'

IMAGE_EXTS = {'.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg'}


def find_images():
    items = []
    # Walk one level: capture files in IMAGES_DIR and in immediate subfolders
    for root, dirs, files in os.walk(IMAGES_DIR):
        root_path = Path(root)
        # skip thumbs folder to avoid recursion
        if root_path == THUMBS_DIR:
            continue
        rel_root = root_path.relative_to(IMAGES_DIR)
        category = str(rel_root) if str(rel_root) != '.' else 'Uncategorized'
        for f in files:
            p = root_path / f
            if p.suffix.lower() in IMAGE_EXTS:
                rel = p.relative_to(ROOT).as_posix()
                items.append({
                    'src': rel,
                    'name': p.stem,
                    'category': category
                })
    return items


def generate_thumbs(items):
    try:
        from PIL import Image
    except Exception:
        print('Pillow not available — skipping thumbnail generation.')
        return items

    THUMBS_DIR.mkdir(exist_ok=True)
    new_items = []
    for it in items:
        src_path = ROOT / it['src']
        if not src_path.exists():
            continue
        try:
            im = Image.open(src_path)
            im.thumbnail((800, 800))
            thumb_name = src_path.stem + '_thumb' + src_path.suffix
            thumb_path = THUMBS_DIR / thumb_name
            im.save(thumb_path, optimize=True, quality=85)
            it['thumb'] = str(thumb_path.relative_to(ROOT).as_posix())
        except Exception as e:
            print('Thumb failed for', src_path, e)
        new_items.append(it)
    return new_items


def update_inline_fallback(items, targets=None):
    """Update the <script id="images-data"> block inside target HTML files with the latest images JSON.

    By default updates both `index.html` and `gallery.html` if they exist.
    """
    if targets is None:
        targets = ['index.html', 'gallery.html']

    new_json = json.dumps({'images': items}, ensure_ascii=False, indent=2)
    start_tag = '<script id="images-data" type="application/json">'
    end_tag = '</script>'

    for t in targets:
        path = ROOT / t
        if not path.exists():
            # skip missing files silently
            continue
        try:
            with open(path, 'r', encoding='utf-8') as f:
                html = f.read()
            start_idx = html.find(start_tag)
            if start_idx == -1:
                print(f'No inline images-data block found in {t}, skipping')
                continue
            content_start = start_idx + len(start_tag)
            end_idx = html.find(end_tag, content_start)
            if end_idx == -1:
                print(f'Malformed {t}: no closing </script> for images-data, skipping')
                continue
            new_html = html[:content_start] + '\n' + new_json + '\n' + html[end_idx:]
            with open(path, 'w', encoding='utf-8') as f:
                f.write(new_html)
            print('Updated inline images-data in', path)
        except Exception as e:
            print('Failed to update inline images-data in', path, e)


def main():
    items = find_images()
    items = generate_thumbs(items)
    JS_DIR.mkdir(exist_ok=True)
    with open(OUT_FILE, 'w', encoding='utf-8') as f:
        json.dump({'images': items}, f, ensure_ascii=False, indent=2)
    print('Wrote', OUT_FILE)
    # Also update inline fallback in index.html and gallery.html if present
    try:
        update_inline_fallback(items)
    except Exception as e:
        print('Failed to update inline fallback in HTML files:', e)


if __name__ == '__main__':
    main()


def update_inline_fallback(items):
    """Update the <script id="images-data"> block inside site/index.html with the latest images JSON."""
    INDEX = ROOT / 'index.html'
    if not INDEX.exists():
        print('index.html not found, skipping inline fallback update')
        return
    with open(INDEX, 'r', encoding='utf-8') as f:
        html = f.read()

    start_tag = '<script id="images-data" type="application/json">'
    end_tag = '</script>'
    start_idx = html.find(start_tag)
    if start_idx == -1:
        print('No inline images-data block found in index.html')
        return
    # find the end tag after start_idx
    content_start = start_idx + len(start_tag)
    end_idx = html.find(end_tag, content_start)
    if end_idx == -1:
        print('Malformed index.html: no closing </script> for images-data')
        return

    new_json = json.dumps({'images': items}, ensure_ascii=False, indent=2)
    # build new html
    new_html = html[:content_start] + '\n' + new_json + '\n' + html[end_idx:]
    with open(INDEX, 'w', encoding='utf-8') as f:
        f.write(new_html)
    print('Updated inline images-data in', INDEX)
