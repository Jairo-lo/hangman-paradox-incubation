"""Exercise the deployed game using its keyboard, pointer and menus.

Requires Python Playwright and Chromium. Start the full Compose stack first.
"""
import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright


def stage(page, text):
    page.locator(".stage-label strong").filter(has_text=text).wait_for(timeout=45000)
    print(text, flush=True)


def dismiss_video(page):
    video = page.locator(".cinematic-video")
    if video.is_visible():
        page.locator(".cinematic-skip").click()


def move(page, key, seconds):
    page.keyboard.down(key)
    page.clock.run_for(int(seconds * 1000))
    page.keyboard.up(key)


def click_canvas(page, x, y):
    canvas = page.locator("#game canvas").bounding_box()
    if canvas is None:
        raise AssertionError("Canvas missing")
    page.mouse.click(canvas["x"] + x * canvas["width"] / 1920, canvas["y"] + y * canvas["height"] / 1080)


def menu_checks(page, url, output, expect_api):
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.goto(url, wait_until="domcontentloaded", timeout=65000)
    start = page.locator(".startup-ready")
    start.wait_for(timeout=65000)
    assert start.locator("progress").evaluate("(progress) => progress.value === progress.max")
    assert start.get_by_role("button").count() == 0
    page.keyboard.press("Enter")
    page.locator(".cinematic-skip, .hero-title").first.wait_for()
    intro = page.locator(".cinematic-screen video")
    if intro.is_visible():
        assert intro.evaluate("(video) => !video.muted && video.volume > 0")
    dismiss_video(page)
    page.locator(".hero-title").wait_for()
    if output:
        page.screenshot(path=str(output / "menu.png"))
    page.get_by_role("button", name="EN", exact=True).click()
    page.get_by_role("button", name="Settings").click()
    page.get_by_label("Reduce camera shake").check()
    page.get_by_label("Reduce flashes").check()
    page.get_by_role("button", name="Back").click()
    if expect_api:
        page.get_by_role("button", name="Leaderboard", exact=True).click()
        page.locator(".rankings").get_by_text("Loading leaderboard…").wait_for(state="hidden")
        assert "unavailable" not in page.locator(".rankings").inner_text()
        page.get_by_role("button", name="Back").click()
    page.get_by_role("button", name="Story", exact=False).first.click()
    dismiss_video(page)
    stage(page, "The Street")
    if output:
        page.screenshot(path=str(output / "street.png"))
    page.keyboard.press("Escape")
    page.get_by_role("heading", name="Paused").wait_for()
    page.get_by_role("button", name="Resume").click()
    assert page.get_by_role("heading", name="Paused").count() == 0
    return errors


def move_until(page, key, predicate, frames=75):
    page.keyboard.down(key)
    try:
        for _ in range(frames):
            page.clock.run_for(210)
            if predicate():
                return
    finally:
        page.keyboard.up(key)
    raise AssertionError(page.locator(".hud").inner_text())


def campaign(page, output):
    move_until(page, "d", lambda: "Bottle" in page.locator(".prompt").inner_text())
    page.keyboard.press("e")
    page.clock.run_for(150)
    assert "Bottle" in page.locator(".hud-right").inner_text()
    prompt = page.locator(".prompt")
    page.keyboard.press("w")
    page.clock.run_for(150)
    move_until(page, "d", lambda: "Enter" in prompt.inner_text(), frames=35)
    for _ in range(2):
        page.keyboard.press("s")
        page.clock.run_for(120)
        assert "Enter" not in prompt.inner_text()
        page.keyboard.press("e")
        page.clock.run_for(120)
        assert "The Building" not in page.locator(".stage-label strong").all_text_contents()
    for _ in range(2):
        page.keyboard.press("w")
        page.clock.run_for(120)
    assert "Enter" in prompt.inner_text()
    page.keyboard.press("e")
    page.clock.run_for(250)
    stage(page, "The Building")
    print("Street exit accepted only from the upper lane", flush=True)
    assert "1/3" in page.locator(".hud-right").inner_text()
    for floor in range(3):
        expected_floor = str(floor + 1) + "/3"
        assert expected_floor in page.locator(".hud-right").inner_text(), page.locator(".hud").inner_text()
        action = "Enter" if floor == 2 else "Take stairs"
        away, center = ("w", "s") if floor % 2 == 0 else ("s", "w")
        prompt = page.locator(".prompt")
        for _ in range(72):
            page.keyboard.press(away)
            page.keyboard.press(away)
            move(page, "d", 0.25)
            page.keyboard.press(center)
            page.clock.run_for(170)
            if action in prompt.inner_text():
                break
        else:
            raise AssertionError(f"Floor {floor + 1}: expected {action}. {page.locator('.hud').inner_text()}")
        page.keyboard.press("e")
        page.clock.run_for(260)
        if floor < 2:
            actual_floor = page.locator(".hud-right").inner_text()
            assert str(floor + 2) + "/3" in actual_floor, (
                f"Stairs did not change floor {floor + 1}. HUD: {page.locator('.hud').inner_text()}"
            )
            print(f"Reached floor {floor + 2}", flush=True)
    apartment_and_shooter(page, output)


def apartment_and_shooter(page, output):
    stage(page, "The Apartment")
    move_until(page, "d", lambda: "Open drawer" in page.locator(".prompt").inner_text())
    page.keyboard.press("e")
    page.clock.run_for(120)
    stage(page, "The Fracture")
    if output:
        page.screenshot(path=str(output / "shooter.png"))
    for _ in range(98):
        for x, y in ((425, 477), (960, 415), (1500, 598)):
            click_canvas(page, x, y)
        page.clock.run_for(230)
        if page.locator(".cinematic-video").is_visible():
            video = page.locator(".cinematic-screen video")
            assert video.is_visible() and not video.evaluate("(video) => video.controls")
            assert page.locator(".cinematic-skip").inner_text() == "Skip ending"
            dismiss_video(page)
            print("Ending cinematic skipped", flush=True)
            page.clock.run_for(230)
            assert page.get_by_role("heading", name="End of story").is_visible()
            return
        stage_label = page.locator(".stage-label strong")
        if stage_label.count() and stage_label.text_content() == "The Voice":
            break
    stage(page, "The Voice")
    if output:
        page.screenshot(path=str(output / "reveal.png"))
    for _ in range(10):
        page.keyboard.press("e")
        page.clock.run_for(190)
        if page.get_by_role("heading", name="End of story").is_visible():
            break
    dismiss_video(page)
    assert page.get_by_role("heading", name="End of story").is_visible()


def campaign_layout(page):
    """Short traversal distances in the browser smoke without changing release assets."""
    layouts = {
        "street": (3100, {"bottle": 630, "tutorial": 850, "exit": 1200}),
        "building": (2100, {"exit": 1990, "stairs": 1990, "elevator": 1200}),
        "apartment": (1920, {"drawer": 740}),
    }

    def compact(route):
        name = route.request.url.rsplit("/", 1)[-1].split(".")[0]
        if name not in layouts:
            route.continue_()
            return
        response = route.fetch()
        data = response.json()
        length, positions = layouts[name]
        for prop in data["properties"]:
            if prop["name"] == "length":
                prop["value"] = length
        objects = data["layers"][0]["objects"]
        for marker in objects:
            marker["x"] = positions.get(marker["type"], marker["x"])
        data["layers"][0]["objects"] = [marker for marker in objects if marker["x"] < length - 75 and (name != "building" or marker["type"] != "door" or marker["x"] < 1740)]
        route.fulfill(response=response, body=json.dumps(data))

    page.route("**/assets/tilemaps/*.json", compact)


def run():
    cli = argparse.ArgumentParser()
    cli.add_argument("--url", default="http://localhost:8080")
    cli.add_argument("--output", type=Path)
    cli.add_argument("--campaign", action="store_true")
    cli.add_argument("--offline", action="store_true")
    args = cli.parse_args()
    if args.output:
        args.output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as browser:
        flags = ["--disk-cache-size=1048576", "--media-cache-size=1048576"]
        if args.campaign:
            flags.extend(["--disable-webgl", "--mute-audio"])
        else:
            flags.extend(["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        chromium = browser.chromium.launch(args=flags)
        page = chromium.new_page(viewport={"width": 1280, "height": 720})
        if args.campaign:
            campaign_layout(page)
            page.clock.install()
            page.add_init_script("""
                window.requestAnimationFrame = (callback) => setTimeout(() => callback(performance.now()), 85);
                window.cancelAnimationFrame = clearTimeout;
            """)
        errors = menu_checks(page, args.url, args.output, not args.offline)
        canvas = page.locator("#game canvas")
        renderer = "2d" if args.campaign else "webgl"
        assert canvas.evaluate("(canvas, renderer) => Boolean(canvas.getContext(renderer))", renderer)
        if args.campaign:
            campaign(page, args.output)
        assert not errors, errors
        print("Browser smoke passed" + (" with full campaign" if args.campaign else ""))


if __name__ == "__main__":
    run()
