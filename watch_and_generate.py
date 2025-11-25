#!/usr/bin/env python3
"""
Watch `site/images/` for changes (new/removed/modified files) and run
`scripts/generate_images.py` automatically when a change is detected.

Usage:
  python3 scripts/watch_and_generate.py

It uses simple polling (no external dependencies) and prints events.
"""
import time
import sys
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
IMAGES = ROOT / 'site' / 'images'
GENERATE = ROOT / 'scripts' / 'generate_images.py'
POLL = 2.0  # seconds

def snapshot():
    data = {}
    for p in IMAGES.rglob('*'):
        if p.is_file():
            # skip thumbs folder to avoid endless regeneration
            if 'thumbs' in p.parts:
                continue
            data[str(p.relative_to(IMAGES))] = p.stat().st_mtime
    return data


def run_generator():
    print('Running generator...')
    try:
        subprocess.run([sys.executable, str(GENERATE)], check=True)
    except subprocess.CalledProcessError as e:
        print('Generator failed:', e)


def main():
    if not IMAGES.exists():
        print('Images directory not found:', IMAGES)
        sys.exit(1)
    print('Watching', IMAGES)
    prev = snapshot()
    try:
        while True:
            time.sleep(POLL)
            cur = snapshot()
            if cur != prev:
                added = set(cur) - set(prev)
                removed = set(prev) - set(cur)
                modified = {p for p in cur if p in prev and cur[p] != prev[p]}
                if added:
                    print('Added:', ', '.join(sorted(added)))
                if removed:
                    print('Removed:', ', '.join(sorted(removed)))
                if modified:
                    print('Modified:', ', '.join(sorted(modified)))
                run_generator()
                prev = cur
    except KeyboardInterrupt:
        print('\nStopping watcher.')

if __name__ == '__main__':
    main()
