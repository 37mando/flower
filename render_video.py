#!/usr/bin/env python3
"""Render animation.html frame-by-frame with Playwright and encode to MP4.

Usage:
    python3 render_video.py                    # full 10s / 30fps render
    python3 render_video.py --preview 0.7 2.2  # just render frames at given times
"""
import os
import subprocess
import sys
import tempfile

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = "file://" + os.path.join(HERE, "animation.html")
FPS = 30
DURATION = 10.0
OUT = os.path.join(HERE, "flowers_animation.mp4")


def find_ffmpeg():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        return "ffmpeg"


def main():
    preview = None
    if len(sys.argv) > 2 and sys.argv[1] == "--preview":
        preview = [float(x) for x in sys.argv[2:]]

    frames_dir = os.environ.get("FRAMES_DIR") or tempfile.mkdtemp(prefix="frames_")
    os.makedirs(frames_dir, exist_ok=True)

    with sync_playwright() as p:
        exe = next(
            (c for c in (
                "/opt/pw-browsers/chromium",
                "/opt/pw-browsers/chromium-1194/chrome-linux/chrome",
            ) if os.path.isfile(c)),
            None,
        )
        browser = p.chromium.launch(executable_path=exe)
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        page.goto(PAGE)
        page.wait_for_function("typeof window.seekTo === 'function'")

        if preview:
            for t in preview:
                page.evaluate(f"seekTo({t})")
                path = os.path.join(frames_dir, f"preview_{t:.2f}.png")
                page.screenshot(path=path, clip={"x": 0, "y": 0, "width": 1280, "height": 720})
                print(path)
            browser.close()
            return

        total = int(FPS * DURATION)
        for i in range(total):
            page.evaluate(f"seekTo({i / FPS})")
            page.screenshot(
                path=os.path.join(frames_dir, f"frame_{i:04d}.png"),
                clip={"x": 0, "y": 0, "width": 1280, "height": 720},
            )
            if i % 60 == 0:
                print(f"frame {i}/{total}")
        browser.close()

    subprocess.run(
        [
            find_ffmpeg(), "-y", "-framerate", str(FPS),
            "-i", os.path.join(frames_dir, "frame_%04d.png"),
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "19",
            "-movflags", "+faststart", OUT,
        ],
        check=True,
    )
    print("wrote", OUT)


if __name__ == "__main__":
    main()
