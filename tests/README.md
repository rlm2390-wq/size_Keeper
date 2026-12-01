# SizeKeeper test suite

Runs the whole app on a phone-size screen (375×812, New York time) in headless Chrome and checks:
onboarding, a mom-of-5 / grandparents / aunt family, groups, bad input, code-in-names safety,
home duplicates and filters, birthdays, search, every tap target on every screen, backup import,
duplicate headings, covered tabs, render speed and console errors.
Added 2026-12-01: fit notes on the Add form, pet units and cat fields, new-pet form starts blank, wishlist
add/done/remove, shopping list copy (incl. empty), Copy Sizes To, share card + vCard, export → re-import
round trip, theme switch, every modal opens/closes (incl. Escape), delete asks first, long names (cap,
nothing wider than the screen, nothing chopped), emoji + right-to-left names, screen slide-in speed,
and saved data matching what's on screen.

Run from the repo root:

    python3 -m http.server 8765 &
    python3 tests/run.py http://localhost:8765/index.html

`tests/harness.js` is the list of checks. Add new checks there; every check is `ok(id, condition, detail)`.
