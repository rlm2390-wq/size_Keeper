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
Added 2026-12-02: gift notes + preferences stay visible after Save, code typed in gift notes/wishlist never runs,
no pet "size unknown" lines in the shopping list, growth updates current sizes (older entries don't) with
readable dates, babies shown in months, "1 member", duplicate group names blocked, New Group after a cancelled
Rename, 1800 birthdays blocked, duplicate-name heads-up, pet sizes in "Who wears?", one combined growth alert,
settings in backups, Enter moves to the next field, a visible × on every pop-up, new person visible when a
group filter is on, laptop/landscape windows (1280×700, 844×390) fit, page structure (pop-ups not inside the
tab bar), and everything saved afterwards.
Added 2026-12-03: reminder switches and "days in advance" saved as set, hand-me-downs passed to the kid you pick
(not always the first) and donate logged, purchase log on profile + history, fit feedback (stars, tags, note) saved,
shown and kept when Rate is reopened, delete group asks first, editing a person keeps wishlist/growth/groups,
very long text in every free-text field fits, a real reload brings back every feature, a full 320px small-phone pass,
and a first-time user who skips everything gets helpful empty screens with no errors.
Added 2026-12-04: gift history × removes the gift you tapped (not another), gift years must be real (1900 → next year),
favorite brands ignore upper/lower-case duplicates and remove cleanly, Brand Fit Map add / re-save updates / × removes,
outfit anchors add, reopen prefilled, delete the right one, code typed into What-Size or the Size Converter never runs,
Remove in a group takes the person out of that group only, and a 220-extra-people stress pass (every list under 400 ms,
the last person still shown, size search finds one in 220, saved data under the storage limit), and names made only of
invisible characters refused (hidden text-direction flips removed, emoji joiners kept).
Added 2026-12-04 (bug-fix pass): nonsense sizes refused (shirt "banana", shoe -3, ring "abc", pet weight -5, price "abc")
while real odd sizes (3XLT, 34×32 Husky, 13 EEEE, 7 3/8, N½, One size) still save, Vault switch above Save, bottom tabs
are keyboard/screen-reader buttons (Enter opens them), "Set up your profile" top emoji not cut off (375×812 and 320×568),
fonts bundled with the app (no Google Fonts; in the offline cache list), and the Pro pop-up's "get a key" line leads to early access.
Added 2026-12-05: Body Measurements (Edit opens with the saved numbers, changing one keeps the rest, nothing carries over
to the next person), Size Converter kids' shoes (9C, 4Y — never answered as men's), half and wide sizes (10.5, 10 Wide),
women's shoes and women's dress sizes (0–20), photos (add, show, in the backup, delete), a backup from an older app version
(missing fields, photos stored inline), a tampered backup (code in ids / avatar style / photo ids / photo data never runs),
Home group filter cleared when that group is deleted, swipe-to-delete (touch-friendly, asks first, a swipe never opens the
profile, a cancelled drag doesn't leave the card half-open), Fit DNA custom presets (create, reopen filled in, rename, apply,
no duplicate names, delete asks first), and deleting someone who is in groups and was handed clothes.
Added 2026-12-05 (#69/#70): Shop Mode sizes up/down every kind of size by brand fit (4T→5T, 5T→6, kids 10→12, 10 Husky,
Youth L (14)→Youth XL, 12-18M→18-24M, Girls 12, 3XLT→4XLT, 2X→3X, M Petite→L Petite, XL Tall→XXL Tall, 18W→20W, women's 8→10,
Patagonia sizes down), shoes never move, a size it can't adjust says so in the box, unknown brands say so; What Size? uses
the same rules; pets get Shop Mode with their own sizes (collar, harness…) and What Size? shows pet sizes (no clothing picker).
Added 2026-12-05 (#36, option A): no Pro license keys anywhere in the page (and no key pop-up), an old saved key is
ignored and cleared, nothing is locked, and "Pro" entry points open the early-access signup.
Added 2026-12-06: the bell number on Home matches the Alerts list, tapping an alert opens the right screen (no sizes → Edit,
birthday → Gift view), × hides an alert for good (badge drops, still gone after leaving), Enter/Go in pop-ups (next box, then
the main button: New Group, Add to Wishlist, Log Size Update), Fit DNA ↗ apply-to-others (no pets, saved, tap again removes),
the Brand Catalog count tells the truth with no brand listed twice, every kind of profile (me, partner, teen, baby, grandparent,
dog, cat) has no "undefined"/"NaN" and nothing off the edge, turning the phone sideways and back (one tab bar at the bottom,
open pop-up still fits, 812×375 / 568×320 / 320×568), and Settings → Reset asks first then wipes everything (incl. font style).
Added 2026-12-07: a 60-letter name in an alert wraps and its × stays on screen (#76), the More menu has a visible × (#77),
your own profile set up with an age opens Edit with the age (not a made-up birthday), Save keeps it, a real birthday replaces it (#78),
Scan Tag never shows a made-up scan result, keyboard-only use (every tappable row/card/icon on Home, Settings, Alerts and the More
menu can be reached with Tab and opened with Enter), focus moves into a pop-up and back to where you were when it closes,
Size Converter keeps its answer after Enter/Go, and 55 hidden (Vault) people are all in the Vault and never shown on Home,
Who wears?, Gift mode, Family, Shopping list, Alerts, a group's page/count or the Copy Sizes To list.
Added 2026-12-08: the "Your data never leaves this device" note on Home shows for a new user, × hides it and it stays hidden
after the app is really reopened with nobody added (#82); every visible button/tappable icon on Home, profile, Gift view, Family,
Groups, Settings, the Add form, Alerts and the tab bar has a spoken name with words (no bare "×", "+", "🛒" or empty icon);
keyboard-only on a kid's and a dog's profile, Gift view, Family and the Add form (every tappable thing has a Tab stop, Enter on a
relationship chip picks it, Enter on Edit opens the form filled in); a birthday alert dismissed this year comes back next year
(and not before); a "no sizes saved" alert comes back if sizes are added and later removed again (bell matches); wishlist
📷 Capture turns the camera off however it is closed (Done, Escape, tap outside, closed while the camera is still starting),
says so when the camera is blocked, refuses price "abc" and shows code typed in as text; right-to-left + emoji text in group
names, wishlist items and stores is kept exactly through a reload and fits the screen.
Added 2026-12-09: spoken names and Tab stops on the screens not scanned before (Shop Mode, What Size?, Brand Catalog, History,
Fit memory, Reminders, Vault, Who wears?, Shopping list, a group's page) and inside every pop-up (switches announce on/off,
rating stars say "3 stars", emoji pickers say "Emoji 🏠"); a kid with 22 growth entries over 9 years logged out of order
(newest sets the sizes, newest-first list, chart has no NaN and no overlapping date labels, all kept after reload); a backup
imported while Home is filtered by a group and a search is typed (the imported people show); a backup whose groups have no
name/emoji (no "undefined" anywhere); the contact card for a self profile set up with only an age has no made-up birthday,
and the dog's and baby's share text/contact are right; nothing covers a button (every tappable thing on 8 screens gets the tap
at its centre).

Added 2026-12-10: the header person icon with no profile of your own leads to setting it up (never to Grandma's page, #92);
leaving "Your Profile" setup by a tab doesn't turn the next person added (or edited) into "you" (#93); importing someone
else's backup that has their own "me" keeps one "me" and shows them on Home (a saved file with two is repaired, #94); the
growth chart climbs for mixed kinds of sizes (12-18M → 2T → 5 → Youth M; 13C → 1Y; adult S → XL, #95); Copy Sizes To asks
before replacing someone's sizes and says what changes (#96); a baby born today is not "Birthday today! Turning 0" (#97),
and leap-day and New Year birthdays count the right days.

Run from the repo root:

    python3 -m http.server 8765 &
    python3 tests/run.py http://localhost:8765/index.html

`tests/harness.js` is the list of checks. Add new checks there; every check is `ok(id, condition, detail)`.
