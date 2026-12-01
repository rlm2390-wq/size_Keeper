# SizeKeeper test suite

Runs the whole app on a phone-size screen (375×812, New York time) in headless Chrome and checks:
onboarding, a mom-of-5 / grandparents / aunt family, groups, bad input, code-in-names safety,
home duplicates and filters, birthdays, search, every tap target on every screen, backup import,
duplicate headings, covered tabs, render speed and console errors.

Run from the repo root:

    python3 -m http.server 8765 &
    python3 tests/run.py http://localhost:8765/index.html

`tests/harness.js` is the list of checks. Add new checks there; every check is `ok(id, condition, detail)`.
