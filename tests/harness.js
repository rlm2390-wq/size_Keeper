// SizeKeeper test harness. Runs inside the page. Returns a findings object.
// Each check pushes {id, ok, detail}. Kept generic so it can grow every day.
async () => {
  const R = [];
  const ok = (id, cond, detail) => R.push({ id, ok: !!cond, detail: detail === undefined ? '' : String(detail).slice(0, 300) });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const vis = e => e && e.offsetParent !== null;
  const setv = (id, v) => { const e = document.getElementById(id); if (!e) return false; e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; };
  const errs = window.__errs;
  const toastText = () => [...document.querySelectorAll('[class*=toast]')].map(t => t.textContent.trim()).filter(Boolean).join(' | ');

  // Safe stubs so nothing leaves the device during the crawl
  window.__ext = [];
  window.open = u => { window.__ext.push('open:' + u); return null; };
  try { navigator.share = async d => { window.__ext.push('share'); }; } catch (e) {}
  try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.__clipFull = String(t); window.__ext.push('clip:' + String(t).slice(0, 80)); }, write: async () => {} }, configurable: true }); } catch (e) {}
  HTMLAnchorElement.prototype.click = function () { window.__ext.push('anchor:' + (this.download ? 'download ' : '') + String(this.href).slice(0, 60)); };
  window.confirm = () => true; window.alert = () => {}; window.prompt = () => null;

  // ---------- 1. Onboarding ----------
  const obSeen = [];
  for (let i = 0; i < 8; i++) {
    const b = [...document.querySelectorAll('[onclick="obNext()"]')].find(vis);
    if (!b) break;
    const slideTitles = [...document.querySelectorAll('#screen-onboard h1, #screen-onboard h2, #screen-onboard [class*=title]')].filter(e => { const r = e.getBoundingClientRect(); return r.left >= -5 && r.right <= innerWidth + 5 && r.width > 0; }).map(e => e.textContent.trim()).join('/');
    const dot = [...document.querySelectorAll('#screen-onboard [class*=dot]')].findIndex(d => /on|active/.test(d.className));
    obSeen.push(`${b.textContent.trim()}#dot${dot}:${slideTitles.slice(0, 40)}`);
    b.click(); await sleep(700);
  }
  const startClicks = obSeen.filter(s => s.startsWith('Start')).length;
  ok('onboarding.single_start', startClicks <= 1, obSeen.join(' → '));

  // Self profile with age
  const selfBtn = document.querySelector("[onclick*=\"startFirstPerson('Myself'\"]");
  ok('onboarding.self_button', !!selfBtn);
  if (selfBtn) { selfBtn.click(); await sleep(600); }
  ok('self.title', /your profile/i.test(document.getElementById('add-title')?.textContent || ''), document.getElementById('add-title')?.textContent);
  setv('add-name', 'Jen'); setv('add-shirt', 'M'); setv('add-pants', '8'); setv('add-shoes', '7.5'); setv('add-age', '-5');
  [...document.querySelectorAll('#screen-add button')].find(b => b.textContent.trim() === 'Save')?.click(); await sleep(500);
  ok('input.bad_age_blocked_with_message', people.length === 0 && /age/i.test(toastText()), toastText());
  setv('add-age', '38');
  [...document.querySelectorAll('#screen-add button')].find(b => b.textContent.trim() === 'Save')?.click(); await sleep(900);
  const jen = people.find(p => p.isSelf);
  ok('self.saved', !!jen, people.length);
  const today = new Date(); const mmdd = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const tomorrow = new Date(Date.now() + 864e5); const mmdd2 = `${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
  ok('age.no_fake_birthday', !jen || !jen.birthday || jen.bdayApprox || !(jen.birthday.endsWith(mmdd) || jen.birthday.endsWith(mmdd2)), jen && (jen.birthday + ' approx:' + jen.bdayApprox));
  ok('onboard.persisted', JSON.parse(localStorage.getItem('sizekeeper_v1') || '{}').onboardDone === true);

  // ---------- 2. Personas ----------
  const add = async s => {
    const before = people.length;
    nav('home'); await sleep(200);
    document.querySelector('#screen-home button[onclick*="nav(\'add\')"]')?.click(); await sleep(300);
    const chip = [...document.querySelectorAll('#screen-add .rel-btn')].find(b => b.textContent.trim().endsWith(s.rel)); chip && chip.click(); await sleep(80);
    if (s.pet) { const pt = [...document.querySelectorAll('[onclick*=selectPetType]')].find(b => b.getAttribute('onclick').includes(s.pet)); pt && pt.click(); await sleep(80); }
    setv('add-name', s.name); for (const [k, v] of Object.entries(s.f || {})) setv(k, v);
    [...document.querySelectorAll('#screen-add button')].find(b => b.textContent.trim() === 'Save')?.click(); await sleep(400);
    return { added: people.length - before, toast: toastText() };
  };
  const fam = [
    { name: 'Mike', rel: 'Partner', f: { 'add-shirt': 'XL', 'add-pants': '36x32', 'add-shoes': '11', 'add-bday': '1986-06-14' } },
    { name: 'Mason', rel: 'Kid', f: { 'add-shirt': 'Youth L (14)', 'add-pants': '14', 'add-shoes': '6Y', 'add-bday': '2013-03-02' } },
    { name: 'Olivia', rel: 'Kid', f: { 'add-shirt': 'Girls 12', 'add-pants': '12', 'add-shoes': '4Y', 'add-bday': '2015-12-10' } },
    { name: 'Liam', rel: 'Kid', f: { 'add-shirt': '8', 'add-pants': '8', 'add-shoes': '2Y', 'add-bday': '2018-01-20' } },
    { name: 'Emma', rel: 'Kid', f: { 'add-shirt': '5T', 'add-pants': '5T', 'add-shoes': '11C', 'add-bday': '2021-04-05' } },
    { name: 'Baby Noah', rel: 'Kid', f: { 'add-shirt': '12-18M', 'add-pants': '12-18M', 'add-shoes': '4C', 'add-bday': '2025-07-01' } },
    { name: 'Grandma Rose', rel: 'Mom', f: { 'add-shirt': 'L', 'add-pants': '14', 'add-shoes': '8W', 'add-bday': '1955-09-09' } },
    { name: 'Grandpa Lou', rel: 'Dad', f: { 'add-shirt': 'XL Tall', 'add-pants': '38x30', 'add-shoes': '10.5 Wide', 'add-bday': '1952-02-28' } },
    { name: "Aunt Dee O'Brien", rel: 'Sibling', f: { 'add-shirt': 'S', 'add-pants': '4', 'add-shoes': '7', 'add-bday': '1990-12-24' } },
    { name: 'Uncle Ray', rel: 'Other', f: { 'add-shirt': 'L', 'add-pants': '34x30', 'add-shoes': '10' } },
    { name: 'Cousin Ty', rel: 'Other', f: { 'add-shirt': 'Youth M', 'add-shoes': '3Y' } },
    { name: 'Max', rel: 'Pet', pet: 'dog', f: { 'pet-collar': '16in', 'pet-harness': 'L', 'pet-weight': '65 lb', 'pet-breed': 'Lab' } },
    { name: 'Whiskers', rel: 'Pet', pet: 'cat', f: { 'pet-collar': '10in', 'pet-weight': '11 lb', 'pet-breed': 'Tabby' } },
  ];
  let famOk = 0; for (const p of fam) famOk += (await add(p)).added;
  ok('persona.family_added', famOk === fam.length, `${famOk}/${fam.length}`);

  // ---------- 3. Bad input ----------
  const bad = [
    ['empty', { name: '', rel: 'Other' }, 0],
    ['spaces', { name: '   ', rel: 'Other' }, 0],
    ['html', { name: '<img src=x onerror="window.__xss=1"><b>Bold</b>', rel: 'Friend', f: { 'add-shirt': 'M' } }, 1],
  ];
  for (const [id, s, expect] of bad) { const r = await add(s); ok('input.' + id, r.added === expect, JSON.stringify(r)); }
  const fut = await add({ name: 'Future Baby', rel: 'Kid', f: { 'add-bday': '2030-01-01' } });
  ok('input.future_birthday_blocked', fut.added === 0 || !people.find(p => p.name === 'Future Baby')?.birthday, JSON.stringify(fut));

  // ---------- 4. Groups ----------
  const mkGroup = async (name, emoji) => { document.querySelector("button[onclick=\"openModal('modal-add-group')\"]")?.click(); await sleep(300); setv('group-name', name); const e = [...document.querySelectorAll('[onclick*=selectGroupEmoji]')].find(x => x.textContent === emoji); e && e.click(); document.querySelector('button[onclick="saveGroup()"]')?.click(); await sleep(350); };
  nav('groups'); await sleep(300);
  for (const [n, e] of [['My 5 Kids', '🏠'], ['Grandkids', '❤️'], ["Dee's Christmas List", '🌍'], ['Pets', '🏠']]) await mkGroup(n, e);
  ok('groups.created', groups.length === 4, groups.map(g => g.name).join(','));
  // rename toast
  if (typeof editGroupName === 'function' && groups[0]) { try { editGroupName(groups[0].id); await sleep(300); setv('group-name', 'My Five Kids'); document.querySelector('button[onclick="saveGroup()"]')?.click(); await sleep(300); ok('groups.rename_toast', /updated|renamed|saved/i.test(toastText()), toastText()); } catch (e) { ok('groups.rename', false, e.message); } }
  const G = n => groups.find(g => g.name === n)?.id;
  const plan = { Mason: ['My Five Kids', 'Grandkids', "Dee's Christmas List"], Emma: ['My Five Kids', 'Grandkids', "Dee's Christmas List"], Max: ['Pets'], Whiskers: ['Pets'] };
  for (const [name, gs] of Object.entries(plan)) {
    const p = people.find(x => x.name === name); if (!p) continue;
    currentPersonId = p.id; nav('profile'); await sleep(250);
    [...document.querySelectorAll('#screen-profile button')].find(b => b.textContent.trim() === 'Edit')?.click(); await sleep(350);
    const chips = [...document.querySelectorAll('[onclick*=toggleGroupChip]')];
    for (const g of gs) chips.find(c => c.getAttribute('onclick').includes(G(g)))?.click();
    [...document.querySelectorAll('#screen-add button')].find(b => b.textContent.trim() === 'Save')?.click(); await sleep(350);
  }
  ok('groups.membership', (people.find(p => p.name === 'Mason')?.groupIds || []).length === 3);

  // ---------- 5. Rendering safety ----------
  nav('home'); await sleep(400);
  ok('security.no_html_in_names', !window.__xss && ![...document.querySelectorAll('#screen-home b')].some(b => b.textContent === 'Bold'), window.__xss ? 'onerror ran' : '');
  // Home: people shown once each, filter applies everywhere
  const homeNames = () => [...document.querySelectorAll('#screen-home *')].filter(e => vis(e) && e.children.length === 0 && people.some(p => p.name === e.textContent.trim())).map(e => e.textContent.trim());
  const hn = homeNames(); const dups = [...new Set(hn.filter((n, i) => hn.indexOf(n) !== i))];
  ok('home.no_duplicate_people', dups.length === 0, dups.join(','));
  const petsChip = [...document.querySelectorAll('#screen-home .filter-chip')].find(c => /Pets/.test(c.textContent));
  if (petsChip) { petsChip.click(); await sleep(400); const shown = [...new Set(homeNames())]; ok('home.filter_applies_everywhere', shown.every(n => ['Max', 'Whiskers'].includes(n)), shown.join(',')); const all = [...document.querySelectorAll('#screen-home .filter-chip')].find(c => /^All$/.test(c.textContent.trim())); all && all.click(); await sleep(300); }

  // ---------- 6. Birthdays (timezone) ----------
  nav('alerts'); await sleep(400);
  const alertsTxt = document.getElementById('screen-alerts')?.innerText || '';
  const m = alertsTxt.match(/Olivia's birthday[^\n]*\n[^\n]*?(December \d+)/);
  ok('birthday.correct_day', !m || m[1] === 'December 10', m ? m[1] : 'no Olivia alert (ok if not within window)');

  // ---------- 7. Search ----------
  nav('size-search'); await sleep(300);
  const si = document.getElementById('size-search-input');
  const q = async t => { if (!si) return ''; si.value = t; si.dispatchEvent(new Event('input', { bubbles: true })); si.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true })); await sleep(250); return document.getElementById('size-search-results')?.innerText || ''; };
  const rL = await q('L');
  ok('search.size_L_exact', !/Liam|Olivia/.test(rL) && !/\bXL\b/.test(rL.replace(/Shirt L/g, '')), rL.replace(/\s+/g, ' ').slice(0, 200));
  ok('search.5T', /Emma/.test(await q('5T')));

  // ---------- 8. Brand catalog: every brand tappable ----------
  nav('brands'); await sleep(300);
  const badHandlers = [...document.querySelectorAll('[onclick]')].filter(e => { try { new Function(e.getAttribute('onclick')); return false; } catch (x) { return true; } }).map(e => (e.textContent || '').trim().split('\n')[0].slice(0, 30));
  ok('handlers.all_parse', badHandlers.length === 0, badHandlers.join(', '));

  // ---------- 9. Import ----------
  if (typeof _doImport === 'function') {
    let crash = null; try { await _doImport({}); } catch (e) { crash = e.message; }
    ok('import.bad_file_no_crash', !crash, crash);
    const snap = JSON.parse(JSON.stringify({ people, groups }));
    await _doImport(snap); await sleep(200);
    ok('import.duplicate_message_honest', !/Imported \d+ profiles/.test(toastText()) || /Imported 0/.test(toastText()), toastText());
  }

  // ---------- 10. Crawl every screen ----------
  const BAD = /clearData|delete|Delete|swipeDelete|submitEarlyAccess|submitProKey|importData|_doImport|triggerPwaInstall|handlePhotoUpload|handleTagPhoto|handlePredictPhoto|location|finishOnboard|obNext|startFirstPerson|showConfirm|removeFromGroup/;
  const crawlProblems = []; let clicks = 0;
  const kid = people.find(p => p.name === 'Mason')?.id, pet = people.find(p => p.name === 'Max')?.id;
  const screens = [['home'], ['groups'], ['gift-list'], ['settings'], ['profile', kid], ['profile', pet], ['group-detail', null, groups[0]?.id], ['gift-detail', kid], ['family'], ['shopping-list'], ['alerts'], ['size-search'], ['what-size'], ['shop', kid], ['memory', kid], ['history', kid], ['brands'], ['vault'], ['reminder-settings']];
  for (const [scr, pid, gid] of screens) {
    const go = async () => { if (pid) currentPersonId = pid; if (gid) { try { currentGroupId = gid; } catch (e) {} } nav(scr); await sleep(150); };
    await go(); const root = document.getElementById('screen-' + scr); if (!root) { crawlProblems.push(scr + ': screen missing'); continue; }
    const sigs = [...new Set([...root.querySelectorAll('[onclick]')].filter(vis).map(e => e.getAttribute('onclick')))].filter(o => !BAD.test(o));
    for (const sig of sigs.slice(0, 60)) {
      const before = errs.length; await go();
      const el = [...document.querySelectorAll('#screen-' + scr + ' [onclick]')].find(e => e.getAttribute('onclick') === sig && vis(e)); if (!el) continue;
      try { el.click(); } catch (e) { errs.push('sync:' + e.message); } clicks++; await sleep(80);
      document.querySelectorAll('[id^=modal-]').forEach(m => { if (getComputedStyle(m).display !== 'none') { try { closeModal(m.id); } catch (e) {} } });
      try { closeConfirm(); } catch (e) {}
      if (errs.length > before) crawlProblems.push(`${scr}: ${sig.slice(0, 60)} → ${errs.slice(before).join(' | ').slice(0, 120)}`);
    }
  }
  ok('crawl.no_errors', crawlProblems.length === 0, `${clicks} taps; ` + crawlProblems.slice(0, 8).join(' ;; '));

  // ---------- 11. Doubles scan ----------
  const dupHeads = [];
  for (const [scr, pid] of [['profile', kid], ['home'], ['settings'], ['family']]) {
    if (pid) currentPersonId = pid; nav(scr); await sleep(200);
    const root = document.getElementById('screen-' + scr);
    const heads = [...root.querySelectorAll('[class*=sec-t],[class*=title],h1,h2,h3')].filter(e => vis(e) && e.children.length === 0).map(e => e.textContent.trim().toUpperCase()).filter(t => t.length > 2);
    const d = [...new Set(heads.filter((t, i) => heads.indexOf(t) !== i))]; if (d.length) dupHeads.push(scr + ':' + d.join('/'));
  }
  ok('visual.no_duplicate_headings', dupHeads.length === 0, dupHeads.join(' ; '));

  // ---------- 12. Overlap: fixed things covering the tab bar ----------
  const tabs = [...document.querySelectorAll('.tab')].filter(vis);
  const covered = tabs.filter(t => { const r = t.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return top && !t.contains(top) && !top.contains(t); }).map(t => t.textContent.trim());
  ok('layout.tabs_tappable', covered.length === 0, covered.join(','));

  // ---------- 12b. Day 2 checks (2026-12-01) ----------
  const P = n => people.find(p => p.name === n);
  const stored = () => JSON.parse(localStorage.getItem('sizekeeper_v1') || '{}');
  // Fit notes typed on the Add form are kept
  await add({ name: 'Fit Tester', rel: 'Friend', f: { 'add-shirt': 'M', 'add-fitnotes': 'Runs small, Long arms' } });
  ok('form.fit_notes_saved', (P('Fit Tester')?.fitNotes || []).includes('Runs small'), JSON.stringify(P('Fit Tester')?.fitNotes));
  // Pets: units not doubled, cat neck shown on profile
  const maxTxt = P('Max') ? buildSizeText(P('Max')) : '';
  ok('pet.no_double_units', maxTxt && !/lb\s*lbs|lbslbs|""/i.test(maxTxt), maxTxt);
  await add({ name: 'Mittens', rel: 'Pet', pet: 'cat', f: { 'pet-neck': '9in', 'pet-weight': '9' } });
  if (P('Mittens')) { currentPersonId = P('Mittens').id; nav('profile'); await sleep(250); }
  const pfTxt = document.getElementById('pf-sizes')?.innerText || '';
  const mps = P('Mittens')?.petSizes || {};
  ok('pet.new_pet_starts_blank', !mps.collar && !mps.harness && !mps.breed, JSON.stringify(mps));
  ok('pet.cat_neck_shown', /9in/.test(pfTxt), pfTxt.replace(/\s+/g, ' ').slice(0, 120));
  // Wishlist: add, mark done, remove — and it is saved
  const mason = P('Mason');
  currentPersonId = mason.id; nav('profile'); await sleep(250);
  document.querySelector("#screen-profile [onclick=\"openModal('modal-wish')\"]")?.click(); await sleep(250);
  setv('wish-item', 'Soccer cleats'); setv('wish-store', 'Dick’s'); setv('wish-price', '$45');
  document.querySelector('#modal-wish button[onclick="saveWish()"]')?.click(); await sleep(300);
  const wIdx = (mason.wishlist || []).findIndex(w => w.item === 'Soccer cleats');
  const wishShown = /Soccer cleats/.test(document.getElementById('pf-wishlist')?.innerText || '');
  document.querySelectorAll('#pf-wishlist .wish-check')[wIdx]?.click(); await sleep(200);
  const doneSaved = (stored().people || []).find(p => p.id === mason.id)?.wishlist?.[wIdx]?.done === true;
  ok('wishlist.add_and_done', wIdx >= 0 && wishShown && doneSaved, `idx ${wIdx} shown ${wishShown} doneSaved ${doneSaved}`);
  // Shopping list: undone wish appears; copy includes it; empty list doesn't copy just a header
  mason.wishlist[wIdx].done = false; saveData();
  nav('shopping-list'); await sleep(250);
  const slTxt = document.getElementById('shopping-list-wrap')?.innerText || '';
  window.__ext = []; copyShoppingList(); await sleep(150);
  const clip = window.__ext.find(e => e.startsWith('clip:')) || '';
  ok('shopping.wish_listed_and_copied', /Soccer cleats/.test(slTxt) && /Mason:[\s\S]*Soccer cleats/.test(window.__clipFull || ''), clip.slice(0, 120));
  const savedPeople = people; people = [];
  window.__ext = []; copyShoppingList(); await sleep(150);
  const emptyClip = window.__ext.find(e => e.startsWith('clip:')) ? window.__clipFull : null;
  people = savedPeople;
  ok('shopping.empty_copy_not_header_only', !emptyClip || !/^🛒 Shopping List\s*$/.test(emptyClip), emptyClip || toastText());
  // Remove wish
  currentPersonId = mason.id; nav('profile'); await sleep(250);
  const wl0 = mason.wishlist.length;
  [...document.querySelectorAll('#pf-wishlist [onclick^="removeWish"]')][wIdx]?.click(); await sleep(200);
  ok('wishlist.remove', mason.wishlist.length === wl0 - 1 && !(stored().people || []).find(p => p.id === mason.id).wishlist.some(w => w.item === 'Soccer cleats'));
  // Copy Sizes To: no pets / no self-copy in list, sizes land on the target
  openCopySizesModal(); await sleep(250);
  const csTxt = document.getElementById('copy-sizes-list')?.innerText || '';
  const ty = P('Cousin Ty');
  document.querySelector(`#copy-sizes-list [onclick="copySizesTo('${mason.id}','${ty.id}')"]`)?.click(); await sleep(250);
  if (document.getElementById('modal-confirm').classList.contains('show')) { closeConfirm(true); await sleep(200); } // Ty already has a shirt size: it asks first (#96)
  ok('copysizes.targets_and_result', !/\bMax\b|Whiskers|\bMason\b/.test(csTxt) && ty.pants === '14' && ty.shirt === 'Youth L (14)' && !document.getElementById('modal-copy-sizes').classList.contains('show'), `list:${csTxt.replace(/\s+/g, ' ').slice(0, 80)} ty:${ty.shirt}/${ty.pants}`);
  // Share card + vCard content
  const dee = P("Aunt Dee O'Brien"); currentPersonId = dee.id; nav('profile'); await sleep(200);
  openShareModal(); await sleep(250);
  const shTxt = document.getElementById('modal-share')?.innerText || '';
  closeModal('modal-share');
  const vcf = generateVcf({ ...dee, favBrands: ['Levi’s', 'J.Crew; Outlet'] });
  ok('share.card_and_vcard', /Aunt Dee O'Brien/.test(shTxt) && /Shirt/i.test(shTxt) && /\r\nFN:Aunt Dee O'Brien\r\n/.test(vcf) && /BDAY:19901224/.test(vcf) && /J\.Crew\\; Outlet/.test(vcf) && /Shirt: S/.test(vcf) && vcf.endsWith('END:VCARD'), vcf.replace(/\r\n/g, ' ⏎ ').slice(0, 200));
  // Export → wipe one person → re-import round trip
  let blobTxt = null; const _cou = URL.createObjectURL;
  URL.createObjectURL = b => { b.text().then(t => blobTxt = t); return 'blob:test'; };
  try { await exportData(); } catch (e) { errs.push('export:' + e.message); }
  await sleep(300); URL.createObjectURL = _cou;
  let rt = 'no export';
  if (blobTxt) {
    const bk = JSON.parse(blobTxt); const masonBefore = JSON.stringify({ s: mason.shirt, p: mason.pants, g: mason.groupIds });
    people = people.filter(p => p.id !== mason.id); saveData();
    await _doImport(bk); await sleep(200);
    const m2 = P('Mason');
    rt = m2 ? JSON.stringify({ s: m2.shirt, p: m2.pants, g: m2.groupIds }) === masonBefore && /Imported 1 new profile/.test(toastText()) && people.length === bk.people.length : 'Mason missing after import';
    ok('backup.export_reimport_roundtrip', rt === true, rt === true ? '' : rt + ' | ' + toastText());
  } else ok('backup.export_reimport_roundtrip', false, rt);
  // Theme switch persists
  applyTheme('forest'); await sleep(100);
  const thOk = document.body.classList.contains('theme-forest') && stored().theme === 'forest' && document.querySelectorAll('#theme-grid .theme-swatch.active').length <= 1;
  applyTheme('charcoal');
  ok('settings.theme_switch_persists', thOk && document.body.classList.contains('theme-charcoal') && !document.body.classList.contains('theme-forest'), document.body.className);
  // Every modal opens, has a way out, closes (button + Escape)
  const modalProblems = [];
  for (const m of document.querySelectorAll('.modal-overlay')) {
    if (m.id === 'modal-barcode') continue;
    openModal(m.id); await sleep(60);
    if (!m.classList.contains('show')) modalProblems.push(m.id + ': did not open');
    const exit = /closeModal|closeConfirm|close/i.test(m.getAttribute('onclick') || '') || [...m.querySelectorAll('[onclick]')].some(e => /closeModal|closeConfirm|close[A-Z]/.test(e.getAttribute('onclick')));
    if (!exit) modalProblems.push(m.id + ': no close control');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(60);
    if (m.classList.contains('show')) { modalProblems.push(m.id + ': Escape did not close'); closeModal(m.id); }
  }
  ok('modals.open_close_all', modalProblems.length === 0, modalProblems.join(', '));
  // Delete person asks first
  const fitT = P('Fit Tester');
  currentPersonId = fitT.id; nav('profile'); await sleep(200);
  [...document.querySelectorAll('#screen-profile button')].find(b => b.textContent.trim() === 'Edit')?.click(); await sleep(300);
  [...document.querySelectorAll('#screen-add [onclick="deletePerson()"]')].find(vis)?.click(); await sleep(250);
  const stillThere = !!P('Fit Tester'), askShown = document.getElementById('modal-confirm').classList.contains('show');
  if (askShown) { closeConfirm(true); await sleep(300); }
  ok('delete.person_confirms_first', stillThere && askShown && !P('Fit Tester') && !(stored().people || []).some(p => p.name === 'Fit Tester'), `stillThere:${stillThere} ask:${askShown} after:${!!P('Fit Tester')}`);
  // Very long name is capped; nothing wider than the screen
  const longName = 'Bartholomew'.repeat(15);
  await add({ name: longName, rel: 'Friend', f: { 'add-shirt': 'L' } });
  const ln = people.find(p => p.name.startsWith('BartholomewBartholomew'));
  ok('input.long_name_capped', ln && ln.name.length <= 60, ln ? ln.name.length + ' chars' : 'not saved');
  const wide = [];
  for (const [scr, pid] of [['home'], ['profile', ln?.id], ['groups'], ['gift-list'], ['shopping-list'], ['family']]) {
    if (pid) currentPersonId = pid; nav(scr); await sleep(450);
    const root = document.getElementById('screen-' + scr);
    const w = [...root.querySelectorAll('*')].filter(e => { if (!vis(e)) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 2 && !e.closest('[style*=overflow-x],[class*=scroll],[class*=chips],.filter-row'); });
    if (w.length) wide.push(scr + ':' + (w[0].className || w[0].tagName) + '(' + Math.round(w[0].getBoundingClientRect().right) + ')');
  }
  ok('layout.no_wider_than_screen', wide.length === 0, wide.join(' ; '));
  // Long names are never silently chopped (wrap or show "…")
  const chopped = [];
  for (const [scr, pid] of [['home'], ['profile', ln?.id], ['gift-list']]) {
    if (pid) currentPersonId = pid; nav(scr); await sleep(450);
    [...document.querySelectorAll('#screen-' + scr + ' *')].filter(e => vis(e) && e.children.length === 0 && e.textContent.includes('BartholomewBartholomew')).forEach(e => {
      let cut = false;
      for (let a = e; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (a.scrollWidth > a.clientWidth + 2 && cs.overflowX !== 'visible' && cs.textOverflow !== 'ellipsis' && !(a === e || cs.overflowX === 'auto' || cs.overflowX === 'scroll')) { cut = true; break; } if (a !== e && cs.overflowX !== 'visible') break; }
      const r = e.getBoundingClientRect(); if (r.right > innerWidth + 2) cut = true;
      if (cut) chopped.push(scr + ':' + (e.id || e.className || e.tagName));
    });
  }
  ok('layout.long_names_not_chopped', chopped.length === 0, chopped.join(' ; '));
  // Screens finish sliding in quickly (was ~1s on the live site)
  currentPersonId = P('Mason').id; nav('profile'); await sleep(400);
  const slideX = Math.round(document.getElementById('screen-profile').getBoundingClientRect().left);
  ok('motion.profile_in_place_400ms', slideX === 0, 'left=' + slideX);
  // Emoji + right-to-left name round trip
  await add({ name: 'سارة 🌸', rel: 'Friend', f: { 'add-shirt': 'S' } });
  activeGroupFilter = null; nav('home'); await sleep(250);
  ok('input.emoji_rtl_name', !!P('سارة 🌸') && (document.getElementById('screen-home').innerText || '').includes('سارة 🌸') && (stored().people || []).some(p => p.name === 'سارة 🌸'), `saved:${!!P('سارة 🌸')} names:${people.slice(-3).map(p => p.name).join('|')} toast:${toastText()}`);
  // Everything in memory is what's saved (reload persistence)
  const st = stored();
  ok('persist.memory_matches_storage', st.people?.length === people.length && st.groups?.length === groups.length && JSON.stringify(st.people.map(p => [p.id, p.shirt, (p.groupIds || []).length])) === JSON.stringify(people.map(p => [p.id, p.shirt, (p.groupIds || []).length])), `${st.people?.length}/${people.length}`);

  // ---------- 12c. Day 3 checks (2026-12-02) ----------
  const liam = P('Liam');
  // Gift notes + preferences stay on screen after Save (#37)
  currentPersonId = liam.id; nav('gift-detail'); await sleep(350);
  gfdToggleNotesEdit(); await sleep(80); setv('gfd-notes-wants', 'Lego Technic set'); gfdSaveNotes(); await sleep(250);
  const nView = document.getElementById('gfd-notes-view');
  ok('gift.notes_visible_after_save', vis(nView) && /Lego Technic/.test(nView.innerText) && !vis(document.getElementById('gfd-notes-edit')), `view:${vis(nView)} txt:${(nView?.innerText || '').slice(0, 60)}`);
  gfdTogglePrefsEdit(); await sleep(80); setv('gfd-pref-color', 'Green'); setv('gfd-pref-hobbies', 'Soccer, Minecraft'); gfdSavePrefs(); await sleep(250);
  const pView = document.getElementById('gfd-prefs-view');
  ok('gift.prefs_visible_after_save', vis(pView) && /Minecraft/.test(pView.innerText) && !vis(document.getElementById('gfd-prefs-edit')), `view:${vis(pView)} txt:${(pView?.innerText || '').slice(0, 60)}`);
  // Code typed into gift notes / wishlist never runs
  window.__xss2 = 0;
  gfdToggleNotesEdit(); await sleep(80); setv('gfd-notes-likes', '<img src=x onerror="window.__xss2=1">Dinosaurs'); gfdSaveNotes(); await sleep(300);
  nav('profile'); await sleep(250);
  openModal('modal-wish'); await sleep(150); setv('wish-item', '<img src=x onerror="window.__xss2=2">Bike'); setv('wish-store', ''); setv('wish-price', '');
  document.querySelector('#modal-wish button[onclick="saveWish()"]')?.click(); await sleep(300);
  nav('shopping-list'); await sleep(300); nav('gift-detail'); await sleep(300);
  ok('security.no_html_in_notes_or_wishlist', !window.__xss2 && !document.querySelector('img[src="x"]'), 'xss=' + window.__xss2);
  liam.wishlist = (liam.wishlist || []).filter(w => !/Bike/.test(w.item)); saveData();
  // Pets don't add "Shirt size unknown" lines to the shopping list (#38)
  nav('shopping-list'); await sleep(300);
  const petLines = [...document.querySelectorAll('#shopping-list-wrap > div')].filter(s => /^(Max|Whiskers|Mittens)$/m.test(s.innerText) && /size unknown/i.test(s.innerText)).map(s => s.innerText.split('\n')[0]);
  ok('shopping.no_pet_clothing_lines', petLines.length === 0, petLines.join(','));
  // Logging a growth update changes current sizes; an older entry doesn't (#40), and the date reads clearly (#50)
  const emma = P('Emma'); currentPersonId = emma.id; nav('profile'); await sleep(300);
  initGrowthModal(); await sleep(100); setv('gr-shirt', '6'); setv('gr-shoes', '12C'); setv('gr-date', todayStr()); saveGrowthEntry(); await sleep(300);
  const emSaved = (stored().people || []).find(p => p.id === emma.id) || {};
  ok('growth.updates_current_sizes', emma.shirt === '6' && emma.shoes === '12C' && emma.pants === '5T' && emSaved.shirt === '6' && /\b6\b/.test(document.getElementById('pf-sizes')?.innerText || ''), `${emma.shirt}/${emma.pants}/${emma.shoes} saved:${emSaved.shirt}`);
  initGrowthModal(); await sleep(100); setv('gr-shirt', '3T'); setv('gr-date', '2024-01-15'); saveGrowthEntry(); await sleep(300);
  ok('growth.older_entry_keeps_current', emma.shirt === '6' && emma.growth.length === 2, `shirt:${emma.shirt} entries:${emma.growth.length}`);
  const gDates = [...document.querySelectorAll('#pf-growth .growth-date')].map(e => e.textContent.trim());
  const expD = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  ok('growth.date_readable', gDates.includes(expD) && gDates.includes('Jan 15, 2024'), gDates.join(' | ') + ' expected ' + expD);
  // Babies show months, not "Age 0"/"Age 1" (#44)
  currentPersonId = P('Baby Noah').id; nav('profile'); await sleep(300);
  const relTxt = document.getElementById('pf-rel')?.textContent || '';
  ok('age.baby_shows_months', /\b\d+ months?\b/.test(relTxt) && !/Age \d/.test(relTxt), relTxt);
  // Groups: "1 member" (#42); duplicate group name blocked (#41)
  nav('groups'); await sleep(200);
  await mkGroup('Golf Buddies', '🌍'); const golf = groups.find(g => g.name === 'Golf Buddies');
  if (golf) { P('Uncle Ray').groupIds = [...(P('Uncle Ray').groupIds || []), golf.id]; saveData(); }
  nav('groups'); await sleep(250);
  const grTxt = document.getElementById('groups-list')?.innerText || '';
  ok('groups.member_count_grammar', /\b1 member\b/.test(grTxt) && !/\b1 members\b/.test(grTxt), grTxt.replace(/\s+/g, ' ').slice(0, 160));
  const gBefore = groups.length;
  await mkGroup('grandkids', '❤️');
  ok('groups.duplicate_name_blocked', groups.length === gBefore && /already/i.test(toastText()), `groups ${gBefore}→${groups.length} toast:${toastText()}`);
  try { closeModal('modal-add-group'); } catch (e) {}
  // Backing out of Rename, then "+ New" creates a new group instead of renaming the old one (#51)
  const g0name = groups[0].name, gCount = groups.length;
  editGroupName(groups[0].id); await sleep(150); document.getElementById('modal-add-group').click(); await sleep(150);
  await mkGroup('Book Club', '🌍');
  ok('groups.new_after_cancelled_rename', groups.length === gCount + 1 && groups[0].name === g0name && groups.some(g => g.name === 'Book Club'), `count ${gCount}→${groups.length} first:${groups[0].name}`);
  // Birthdays from 1800 rejected (#43)
  const ancient = await add({ name: 'Old Timer', rel: 'Other', f: { 'add-bday': '1800-01-01' } });
  ok('input.ancient_birthday_blocked', ancient.added === 0 || !P('Old Timer')?.birthday, JSON.stringify(ancient));
  if (P('Old Timer')) { people = people.filter(p => p.name !== 'Old Timer'); saveData(); }
  // Duplicate person name gets a heads-up (#20)
  const dupR = await add({ name: 'Liam', rel: 'Kid', f: { 'add-shirt': '8' } });
  ok('input.duplicate_name_heads_up', /already/i.test(dupR.toast), JSON.stringify(dupR));
  people = people.filter(p => !(p.name === 'Liam' && p.id !== liam.id)); saveData();
  // "Who wears?" says which pet size matched (#45)
  nav('size-search'); await sleep(250);
  const rL2 = await q('L');
  ok('search.pet_size_shown', /Harness L/.test(rL2), rL2.replace(/\s+/g, ' ').slice(0, 200));
  // One combined "start tracking growth" alert, not one per kid (#22)
  nav('alerts'); await sleep(300);
  const trackAlerts = [...document.querySelectorAll('#alerts-list .alert-title')].filter(e => /Start tracking/i.test(e.textContent)).length;
  ok('alerts.growth_start_grouped', trackAlerts <= 1, trackAlerts + ' "Start tracking" alerts');
  // Backups include settings (#49)
  let bk2 = null; const _cou2 = URL.createObjectURL;
  URL.createObjectURL = b => { b.text().then(t => bk2 = JSON.parse(t)); return 'blob:test'; };
  try { await exportData(); } catch (e) { errs.push('export2:' + e.message); }
  await sleep(300); URL.createObjectURL = _cou2;
  ok('backup.includes_settings', !!bk2 && !!bk2.settings && bk2.settings.theme === currentTheme && !!bk2.settings.reminderSettings && 'currentFontPair' in bk2.settings, bk2 ? JSON.stringify(bk2.settings || null).slice(0, 120) : 'no export');
  // Enter in the Name field moves on instead of doing nothing (#48)
  nav('home'); await sleep(200);
  document.querySelector('#screen-home button[onclick*="nav(\'add\')"]')?.click(); await sleep(300);
  const nameEl = document.getElementById('add-name'); nameEl.focus(); setv('add-name', 'Enter Tester');
  nameEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await sleep(250);
  const ae = document.activeElement;
  ok('input.enter_in_name_moves_on', (ae && ae !== nameEl && ae.closest('#screen-add') && /INPUT|SELECT|TEXTAREA/.test(ae.tagName)) || !!P('Enter Tester'), 'active=' + (ae?.id || ae?.tagName));
  if (P('Enter Tester')) { people = people.filter(p => p.name !== 'Enter Tester'); saveData(); }
  nav('home'); await sleep(200);
  // Every pop-up has a visible Cancel / × / Close (#46)
  const noBtn = [];
  for (const m of document.querySelectorAll('.modal-overlay')) {
    if (m.id === 'modal-barcode') continue;
    openModal(m.id); await sleep(40);
    const has = [...m.querySelectorAll('*')].some(e => e !== m && vis(e) && (/^(Cancel|Close|×|✕|Done|Not now|Maybe later|Skip)$/i.test(e.textContent.trim()) || /closeModal|closeConfirm/.test(e.getAttribute('onclick') || '')));
    if (!has) noBtn.push(m.id.replace('modal-', ''));
    closeModal(m.id); try { closeConfirm(); } catch (e) {}
  }
  ok('modals.visible_close_button', noBtn.length === 0, noBtn.join(', '));
  // After adding someone while a group filter is on, they still show on Home (#35)
  const filtG = groups.find(g => g.name === 'Grandkids');
  activeGroupFilter = filtG?.id || null; nav('home'); await sleep(200);
  const filterWasOn = !!activeGroupFilter;
  await add({ name: 'Neighbor Sam', rel: 'Friend', f: { 'add-shirt': 'M' } });
  nav('home'); await sleep(300);
  ok('home.new_person_visible_after_filter', filterWasOn && homeNames().includes('Neighbor Sam'), 'filter=' + activeGroupFilter + ' shown:' + [...new Set(homeNames())].slice(0, 6).join(','));
  activeGroupFilter = null; nav('home'); await sleep(200);
  // Wide-but-short windows (laptop, phone sideways): tab bar reachable (#39)
  const frameCheck = async (w, h) => {
    const f = document.createElement('iframe'); f.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;border:0;visibility:hidden;`;
    f.src = location.href; document.body.appendChild(f); await new Promise(r => { f.onload = r; setTimeout(r, 4000); }); await sleep(900);
    let res = 'no frame';
    try { const d = f.contentDocument; const tb = d.querySelector('.tab-bar').getBoundingClientRect(); const ph = d.querySelector('.phone').getBoundingClientRect(); res = (tb.bottom <= h + 1 && ph.top >= -1 && tb.height > 0) ? true : `${w}x${h}: phone top ${Math.round(ph.top)} tabs bottom ${Math.round(tb.bottom)}`; } catch (e) { res = e.message; }
    f.remove(); return res;
  };
  const fl = await frameCheck(1280, 700), fp = await frameCheck(844, 390);
  ok('layout.wide_short_window_fits', fl === true && fp === true, `${fl} ; ${fp}`);
  // Page structure: tab bar holds only tabs; every pop-up and the toast sit in the app frame, not inside the tab bar
  const tbKids = [...document.querySelector('.tab-bar').children].filter(c => !c.classList.contains('tab')).map(c => c.className || c.tagName);
  const strayModals = [...document.querySelectorAll('.modal-overlay')].filter(m => m.parentElement.closest('.tab-bar') || !m.closest('.phone')).map(m => m.id);
  ok('layout.html_structure', tbKids.length === 0 && strayModals.length === 0 && !document.querySelector('.tab-bar .toast, .tab-bar .home-indicator'), `tab-bar extras: ${tbKids.slice(0, 4).join(',')} (${tbKids.length}); stray modals: ${strayModals.length}`);
  // Everything still saved after all of the above
  const st2 = stored();
  ok('persist.after_day3_features', JSON.stringify(st2.people.map(p => [p.id, p.shirt, p.giftNotes?.wants || '', (p.growth || []).length])) === JSON.stringify(people.map(p => [p.id, p.shirt, p.giftNotes?.wants || '', (p.growth || []).length])) && st2.groups.length === groups.length, `${st2.people.length}/${people.length}`);

  // ---------- 12d. Day 4 checks (2026-12-03) ----------
  // Reminder switches: the switch you just flipped is what gets saved (and survives reload)
  nav('settings'); await sleep(300);
  const remStale = document.getElementById('rem-stale'); const wasOn = remStale?.classList.contains('on');
  toggleSetting('rem-stale'); await sleep(100);
  const remSaved = stored().reminderSettings || {};
  ok('settings.reminder_toggle_saved', remStale && remSaved.stale === !wasOn && reminderSettings.stale === !wasOn, `switch was ${wasOn}, saved stale=${remSaved.stale}, in memory ${reminderSettings.stale}`);
  toggleSetting('rem-stale'); await sleep(80);
  const daysSel = document.getElementById('rem-bday-days');
  const pickDays = daysSel ? [...daysSel.options].map(o => o.value).find(v => v !== String(reminderSettings.bdayDays)) : null;
  if (daysSel && pickDays) { daysSel.value = pickDays; daysSel.dispatchEvent(new Event('change', { bubbles: true })); await sleep(100); }
  ok('settings.bday_days_saved', !!pickDays && String(stored().reminderSettings?.bdayDays) === pickDays, `picked ${pickDays}, saved ${stored().reminderSettings?.bdayDays}`);
  // Hand-me-downs: mom of 5 can choose WHICH kid gets Liam's shirt (not always the first one)
  const liam4 = P('Liam'), olivia = P('Olivia'), noah = P('Baby Noah');
  const noahShirtBefore = noah.shirt, oliviaShirtBefore = olivia.shirt;
  openHandMeDown(liam4.id, 'shirt', '8'); await sleep(150);
  openHmdPass(); await sleep(200);
  const pickEls = [...document.querySelectorAll('.modal-overlay.show [onclick*="resolveHandMeDown(\'pass:"]')].filter(vis);
  const pickNames = pickEls.map(e => e.textContent.trim());
  const noahPick = pickEls.find(e => e.getAttribute('onclick').includes(noah.id));
  if (noahPick) { noahPick.click(); await sleep(300); }
  const noahSaved = (stored().people || []).find(p => p.id === noah.id) || {};
  ok('handmedown.pass_to_chosen_kid', !!noahPick && noah.shirt === '8' && noahSaved.shirt === '8' && olivia.shirt === oliviaShirtBefore && !pickNames.some(n => /Max|Whiskers|Mittens/.test(n)) && !document.querySelector('.modal-overlay.show'), `choices: ${pickNames.join(',').slice(0, 120)} | Noah ${noahShirtBefore}→${noah.shirt}, Olivia ${oliviaShirtBefore}→${olivia.shirt}`);
  document.querySelectorAll('.modal-overlay.show').forEach(m => closeModal(m.id)); try { closeConfirm(); } catch (e) {}
  noah.shirt = noahShirtBefore; saveData();
  openHandMeDown(liam4.id, 'pants', '8'); await sleep(120);
  document.querySelector('#modal-handmedown [onclick="resolveHandMeDown(\'donate\')"]')?.click(); await sleep(250);
  const hmdSaved = ((stored().people || []).find(p => p.id === liam4.id)?.handMeDowns || []);
  ok('handmedown.donate_logged', hmdSaved.some(h => h.action === 'donate' && h.field === 'pants') && /donation/i.test(toastText()) && !document.getElementById('modal-handmedown').classList.contains('show'), JSON.stringify(hmdSaved).slice(0, 120) + ' ' + toastText());
  // Purchase log → shows on profile + history; fit feedback saved, shown, and not wiped when you open Rate again
  currentPersonId = mason.id; nav('profile'); await sleep(250);
  openModal('modal-purchase'); await sleep(100);
  setv('pur-item', 'Nike Dri-FIT Tee'); setv('pur-size', 'Youth L'); setv('pur-fit', 'Runs small');
  document.querySelector('#modal-purchase button[onclick="savePurchase()"]')?.click(); await sleep(300);
  const mh = (stored().people || []).find(p => p.id === mason.id)?.history || [];
  const pfHist = document.getElementById('pf-history')?.innerText || '';
  nav('history'); await sleep(250);
  const histTxt = document.getElementById('history-list')?.innerText || '';
  ok('purchase.logged_shown_saved', mh[0]?.item === 'Nike Dri-FIT Tee' && mh[0]?.size === 'Youth L' && mh[0]?.fit === 'Runs small' && /Nike Dri-FIT Tee/.test(pfHist) && /Nike Dri-FIT Tee/.test(histTxt), `saved:${JSON.stringify(mh[0] || null).slice(0, 90)} profile:${/Nike/.test(pfHist)} history:${/Nike/.test(histTxt)}`);
  nav('profile'); await sleep(250);
  openFitFeedback(0); await sleep(150); setFfStar(4);
  [...document.querySelectorAll('#modal-fitfb .ff-btn')].find(b => b.textContent.trim() === 'Too slim')?.click();
  setv('fitfb-note', 'Tight in the shoulders'); saveFitFeedback(); await sleep(300);
  const mh2 = (stored().people || []).find(p => p.id === mason.id)?.history?.[0] || {};
  const pfHist2 = document.getElementById('pf-history')?.innerText || '';
  nav('history'); await sleep(250); const histTxt2 = document.getElementById('history-list')?.innerText || '';
  ok('fitfeedback.saved_and_shown', mh2.stars === 4 && (mh2.fitTags || []).includes('Too slim') && mh2.ffNote === 'Tight in the shoulders' && /⭐⭐⭐⭐/.test(pfHist2) && /Too slim/.test(pfHist2 + histTxt2) && /⭐⭐⭐⭐/.test(histTxt2), `saved:${JSON.stringify(mh2).slice(0, 120)} | profile:${pfHist2.replace(/\s+/g, ' ').slice(0, 80)} | history:${histTxt2.replace(/\s+/g, ' ').slice(0, 80)}`);
  nav('profile'); await sleep(250);
  openFitFeedback(0); await sleep(150);
  const starsShown = document.querySelectorAll('#modal-fitfb .ff-star.on').length, tagShown = [...document.querySelectorAll('#modal-fitfb .ff-btn.on')].map(b => b.textContent.trim()).join(','), noteShown = document.getElementById('fitfb-note')?.value;
  saveFitFeedback(); await sleep(250);
  const mh3 = (stored().people || []).find(p => p.id === mason.id)?.history?.[0] || {};
  ok('fitfeedback.reopen_keeps_rating', starsShown === 4 && /Too slim/.test(tagShown) && noteShown === 'Tight in the shoulders' && mh3.stars === 4 && (mh3.fitTags || []).includes('Too slim'), `reopened: ${starsShown} stars, tags "${tagShown}", note "${noteShown}" → saved stars ${mh3.stars}`);
  // Delete a group asks first; people stay, nobody keeps the old group
  nav('groups'); await sleep(200);
  const bc = groups.find(g => g.name === 'Book Club'); const pplBefore = people.length;
  if (bc) { P('Neighbor Sam').groupIds = [...(P('Neighbor Sam').groupIds || []), bc.id]; saveData(); }
  deleteGroup(bc?.id); await sleep(200);
  const gAsk = document.getElementById('modal-confirm').classList.contains('show'), gStill = groups.some(g => g.id === bc?.id);
  if (gAsk) { closeConfirm(true); await sleep(300); }
  ok('groups.delete_confirms_first', !!bc && gAsk && gStill && !groups.some(g => g.id === bc.id) && people.length === pplBefore && !people.some(p => (p.groupIds || []).includes(bc.id)) && !(stored().groups || []).some(g => g.id === bc.id) && !/Book Club/.test(document.getElementById('groups-list')?.innerText || ''), `ask:${gAsk} stillBefore:${gStill} people ${pplBefore}→${people.length}`);
  // Editing a person changes only what you changed (wishlist, growth, groups, purchases kept; no duplicate)
  const em = P('Emma'); const emBefore = JSON.stringify({ g: em.groupIds, gr: (em.growth || []).length, b: em.birthday, w: (em.wishlist || []).length });
  const cnt = people.length;
  currentPersonId = em.id; nav('profile'); await sleep(250);
  [...document.querySelectorAll('#screen-profile button')].find(b => b.textContent.trim() === 'Edit')?.click(); await sleep(350);
  setv('add-shoes', '13C');
  [...document.querySelectorAll('#screen-add button')].find(b => b.textContent.trim() === 'Save')?.click(); await sleep(400);
  const em2 = P('Emma'); const emSaved2 = (stored().people || []).find(p => p.id === em.id) || {};
  ok('person.edit_keeps_everything', people.length === cnt && people.filter(p => p.name === 'Emma').length === 1 && em2.shoes === '13C' && emSaved2.shoes === '13C' && JSON.stringify({ g: em2.groupIds, gr: (em2.growth || []).length, b: em2.birthday, w: (em2.wishlist || []).length }) === emBefore, `count ${cnt}→${people.length} shoes ${em2.shoes} before ${emBefore} after ${JSON.stringify({ g: em2.groupIds, gr: (em2.growth || []).length, b: em2.birthday, w: (em2.wishlist || []).length })}`);
  // Very long text in every free-text field fits on screen (wishlist, store, purchase, gift notes, measurements, brand fit)
  const LONG = 'Supercalifragilisticexpialidocious'.repeat(8);
  const ol = P('Olivia'); currentPersonId = ol.id; nav('profile'); await sleep(200);
  openModal('modal-wish'); setv('wish-item', LONG); setv('wish-store', LONG); setv('wish-price', '$' + '9'.repeat(40)); saveWish(); await sleep(200);
  openModal('modal-purchase'); setv('pur-item', LONG); setv('pur-size', LONG); savePurchase(); await sleep(200);
  openModal('modal-meas'); setv('meas-chest', LONG); saveMeasurements(); await sleep(200);
  nav('gift-detail'); await sleep(250); gfdToggleNotesEdit(); await sleep(60); setv('gfd-notes-wants', LONG); setv('gfd-notes-likes', LONG); gfdSaveNotes(); await sleep(200);
  const wide2 = [];
  for (const [scr] of [['profile'], ['gift-detail'], ['shopping-list'], ['history'], ['family']]) {
    currentPersonId = ol.id; nav(scr); await sleep(450);
    const root = document.getElementById('screen-' + scr);
    const w = [...root.querySelectorAll('*')].filter(e => { if (!vis(e)) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 2 && !e.closest('[style*=overflow-x],[class*=scroll],[class*=chips],.filter-row'); });
    if (w.length) wide2.push(scr + ':' + (w[0].className || w[0].tagName) + '(' + Math.round(w[0].getBoundingClientRect().right) + ')');
  }
  ok('layout.long_text_every_field_fits', wide2.length === 0, wide2.join(' ; '));
  ol.wishlist = (ol.wishlist || []).filter(w => w.item !== LONG); ol.history = (ol.history || []).filter(h => h.item !== LONG); ol.measurements = {}; ol.giftNotes = {}; saveData();
  // Helper: open the app in a hidden frame of a given size (shares this page's saved data)
  const openFrame = async (w, h) => {
    const f = document.createElement('iframe'); f.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;border:0;visibility:hidden;`;
    f.src = location.href; document.body.appendChild(f); await new Promise(r => { f.onload = r; setTimeout(r, 4000); }); await sleep(900); return f;
  };
  // Reload: every feature comes back exactly (people, groups, wishlist, growth, purchases + ratings, hand-me-downs, gift notes, settings, theme)
  applyTheme('rose'); saveData();
  const fingerprint = (ppl, grps, rs, th) => JSON.stringify({ ppl: ppl.map(p => [p.id, p.name, p.shirt, p.pants, p.shoes, p.birthday || '', (p.groupIds || []).join(), (p.wishlist || []).map(w => w.item + w.done).join(), (p.growth || []).length, (p.history || []).map(x => x.item + (x.stars || 0)).join(), (p.handMeDowns || []).length, JSON.stringify(p.giftNotes || {}), JSON.stringify(p.petSizes || {}), !!p.vault, !!p.isSelf]), grps: grps.map(g => g.id + g.name), rs, th });
  const fr = await openFrame(375, 812);
  let reloadRes = 'frame failed';
  try { const fw = fr.contentWindow; reloadRes = fingerprint(fw.eval('people'), fw.eval('groups'), fw.eval('JSON.stringify(reminderSettings)'), fw.eval('currentTheme')) === fingerprint(people, groups, JSON.stringify(reminderSettings), currentTheme) ? true : `people ${fw.eval('people.length')}/${people.length}, theme ${fw.eval('currentTheme')}/${currentTheme}, rs ${fw.eval('JSON.stringify(reminderSettings)')} vs ${JSON.stringify(reminderSettings)}`; } catch (e) { reloadRes = e.message; }
  fr.remove(); applyTheme('charcoal'); saveData();
  ok('persist.reload_every_feature', reloadRes === true, reloadRes);
  // Small phone (320px wide): nothing wider than the screen on the main screens
  const f320 = await openFrame(320, 640); const w320 = [];
  try {
    const fw = f320.contentWindow, fd = f320.contentDocument;
    for (const [scr, pid] of [['home'], ['profile', mason.id], ['profile', P('Max').id], ['groups'], ['gift-list'], ['gift-detail', mason.id], ['settings'], ['family'], ['shopping-list'], ['alerts'], ['size-search'], ['add']]) {
      fw.eval(`${pid ? `currentPersonId=${JSON.stringify(pid)};` : ''}nav(${JSON.stringify(scr)})`); await sleep(450);
      const root = fd.getElementById('screen-' + scr); if (!root) continue;
      const bad = [...root.querySelectorAll('*')].filter(e => { if (e.offsetParent === null) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.right > 322 && !e.closest('[style*=overflow-x],[class*=scroll],[class*=chips],.filter-row'); });
      if (bad.length) w320.push(scr + ':' + (bad[0].id || bad[0].className || bad[0].tagName).toString().slice(0, 30) + '(' + Math.round(bad[0].getBoundingClientRect().right) + ')');
    }
  } catch (e) { w320.push('error ' + e.message); }
  f320.remove();
  ok('layout.320px_no_overflow', w320.length === 0, w320.join(' ; '));
  // First-time user who skips everything: empty screens explain themselves, nothing breaks, Skip sticks after reload
  const SKKEY = 'sizekeeper_v1', keep = localStorage.getItem(SKKEY);
  localStorage.removeItem(SKKEY);
  let emptyRes = [];
  try {
    const fe = await openFrame(375, 812); const fw = fe.contentWindow, fd = fe.contentDocument;
    const onOnboard = vis(fd.getElementById('screen-onboard')) || fd.getElementById('screen-onboard')?.classList.contains('active');
    const skip = [...fd.querySelectorAll('#screen-onboard button')].find(b => b.textContent.trim() === 'Skip'); skip ? skip.click() : emptyRes.push('no Skip on intro'); await sleep(500);
    const later = [...fd.querySelectorAll('[onclick]')].find(e => e.textContent.trim() === 'Skip for now' && e.offsetParent !== null); later ? later.click() : emptyRes.push('no "Skip for now"'); await sleep(400);
    if (!onOnboard) emptyRes.push('intro not shown first');
    for (const [scr, want] of [['home', /add your first/i], ['groups', /no groups/i], ['gift-list', /no people/i], ['family', /no family/i], ['shopping-list', /caught up|nothing|empty/i], ['alerts', /all clear|no alerts/i], ['vault', /empty/i], ['size-search', /./]]) {
      fw.eval(`nav(${JSON.stringify(scr)})`); await sleep(250);
      const t = fd.getElementById('screen-' + scr)?.innerText || '';
      if (!want.test(t)) emptyRes.push(`${scr}: "${t.replace(/\s+/g, ' ').slice(0, 50)}"`);
    }
    const ferrs = (fw.__errs || []).slice(); if (ferrs.length) emptyRes.push('errors: ' + ferrs.join('|').slice(0, 80));
    const savedEmpty = JSON.parse(localStorage.getItem(SKKEY) || '{}');
    if (savedEmpty.onboardDone !== true) emptyRes.push('Skip not saved');
    fe.remove();
  } catch (e) { emptyRes.push('error ' + e.message); }
  if (keep) localStorage.setItem(SKKEY, keep); saveData();
  ok('empty.first_timer_skips_everything', emptyRes.length === 0, emptyRes.join(' ; '));

  // ---------- Day 5 (2026-12-04): the aunt who buys for everyone + deeper profile tools ----------
  {
  // Gift history: log three gifts out of order, remove the newest one shown → that exact gift goes (not another)
  const dee = P("Aunt Dee O'Brien") || P('Olivia'); currentPersonId = dee.id; nav('gift-detail'); await sleep(250);
  dee.giftHistory = []; saveData(); renderGiftDetail();
  for (const [item, year, occ] of [['Pajamas', '2023', 'Xmas'], ['Rain boots', '2025', 'Birthday'], ['Puzzle', '2024', 'Xmas']]) { gfdAddGiftHistory(); setv('gfd-hist-item', item); setv('gfd-hist-year', year); setv('gfd-hist-occasion', occ); gfdSaveGiftHistory(); await sleep(120); }
  const ghRows = () => [...document.querySelectorAll('#gfd-gift-history > div')].map(r => r.innerText.split('\n')[1] || r.innerText).map(s => s.trim());
  const firstShown = (document.querySelector('#gfd-gift-history > div')?.innerText || '').split('\n').map(s => s.trim()).filter(Boolean)[1] || '';
  [...document.querySelectorAll('#gfd-gift-history [onclick^="removeGiftHistoryItem"]')][0]?.click(); await sleep(200);
  const ghLeft = (P(dee.name).giftHistory || []).map(h => h.item).sort().join(','), ghSaved = ((stored().people || []).find(p => p.id === dee.id)?.giftHistory || []).map(h => h.item).sort().join(',');
  ok('gift.history_remove_right_item', firstShown === 'Rain boots' && ghLeft === 'Pajamas,Puzzle' && ghSaved === ghLeft && !/Rain boots/.test(document.getElementById('gfd-gift-history')?.innerText || ''), `top row "${firstShown}" removed → left [${ghLeft}] saved [${ghSaved}]`);
  // Gift history year must be a real year (typo 20255 or 1825 is refused with a message)
  const ghN = (P(dee.name).giftHistory || []).length;
  gfdAddGiftHistory(); setv('gfd-hist-item', 'Typo gift'); setv('gfd-hist-year', '20255'); gfdSaveGiftHistory(); await sleep(150);
  const yrToast = toastText(); const yrBad = (P(dee.name).giftHistory || []).find(h => h.item === 'Typo gift');
  ok('gift.history_year_sane', !yrBad || (yrBad.year >= 1900 && yrBad.year <= new Date().getFullYear() + 1), yrBad ? `saved year ${yrBad.year}` : `refused: ${yrToast}`);
  if (yrBad) { P(dee.name).giftHistory = P(dee.name).giftHistory.filter(h => h !== yrBad); saveData(); }
  gfdCancelGiftHistory();
  // Favorite brands: "nike" after "Nike" is a duplicate; removing works and is saved
  dee.favBrands = []; saveData(); renderGiftDetail();
  for (const b of ['Nike', 'nike ', "Levi's"]) { gfdAddBrand(); setv('gfd-brand-input', b); gfdSaveBrand(); await sleep(120); }
  const fbAfterAdd = (P(dee.name).favBrands || []).join('|');
  [...document.querySelectorAll('#gfd-brands [onclick^="removeGiftBrand"]')][0]?.click(); await sleep(150);
  const fbSaved = ((stored().people || []).find(p => p.id === dee.id)?.favBrands || []).join('|');
  ok('gift.brands_no_case_duplicates_and_remove', fbAfterAdd === "Nike|Levi's" && fbSaved === "Levi's" && !/Nike/.test(document.getElementById('gfd-brands')?.innerText || ''), `after adds: [${fbAfterAdd}] after remove saved: [${fbSaved}]`);
  dee.favBrands = []; dee.giftHistory = []; saveData();
  // Brand Fit Map on an adult profile: add, re-save same brand updates (no duplicate row), × removes, all saved
  const mike = P('Mike'); currentPersonId = mike.id; nav('profile'); await sleep(250); mike.bfm = []; saveData();
  openModal('modal-bfm'); setv('bfm-brand', 'Zara'); setv('bfm-tops', 'small'); saveBfm(); await sleep(120);
  openModal('modal-bfm'); setv('bfm-brand', 'Zara '); setv('bfm-tops', 'true'); setv('bfm-shoes', 'large'); saveBfm(); await sleep(120);
  openModal('modal-bfm'); setv('bfm-brand', 'Gap'); setv('bfm-tops', ''); setv('bfm-bottoms', 'large'); setv('bfm-shoes', ''); saveBfm(); await sleep(120);
  const bfmRows = [...document.querySelectorAll('#pf-bfm tr')].slice(1).map(r => r.cells[0]?.textContent.trim());
  const zara = (mike.bfm || []).filter(r => /^zara$/i.test(r.brand.trim()));
  const bfmModalClosed = !document.getElementById('modal-bfm').classList.contains('show');
  [...document.querySelectorAll('#pf-bfm [onclick^="deleteBfmRow"]')].pop()?.click(); await sleep(150);
  const bfmSaved = ((stored().people || []).find(p => p.id === mike.id)?.bfm || []).map(r => r.brand + ':' + r.tops + '/' + r.bottoms + '/' + r.shoes).join(',');
  ok('brandfit.add_update_remove', zara.length === 1 && zara[0].tops === 'true' && bfmRows.join() === 'Zara,Gap' && bfmModalClosed && bfmSaved === 'Zara:true//large', `rows [${bfmRows}] zara entries ${zara.length} saved [${bfmSaved}]`);
  // Outfit anchors: add two, tap one to edit (prefilled), × deletes the right one, saved
  mike.anchors = []; saveData(); renderAnchors(mike);
  openAnchorModal('jeans'); setv('anchor-item', "Levi's 501 34x32"); setv('anchor-note', 'Dark wash'); saveAnchor(); await sleep(120);
  openAnchorModal(null); selectAnchorCat('tee', document.querySelector('#anchor-cat-picker .fitdna-chip')); setv('anchor-item', 'Uniqlo U tee L'); saveAnchor(); await sleep(120);
  openAnchorModal('jeans'); const preItem = document.getElementById('anchor-item').value, preNote = document.getElementById('anchor-note').value; closeModal('modal-anchor');
  const anchorDel = [...document.querySelectorAll('#pf-anchors .anchor-row')].findIndex(r => /Uniqlo/.test(r.innerText));
  [...document.querySelectorAll('#pf-anchors .anchor-row')][anchorDel]?.querySelector('[onclick*=deleteAnchor]')?.click(); await sleep(150);
  const ancSaved = ((stored().people || []).find(p => p.id === mike.id)?.anchors || []).map(a => a.cat + ':' + a.item).join(',');
  ok('anchors.add_edit_delete', preItem === "Levi's 501 34x32" && preNote === 'Dark wash' && ancSaved === "jeans:Levi's 501 34x32" && /501/.test(document.getElementById('pf-anchors')?.innerText || '') && !/Uniqlo/.test(document.getElementById('pf-anchors')?.innerText || ''), `prefill "${preItem}"/"${preNote}" saved [${ancSaved}]`);
  mike.anchors = []; mike.bfm = []; saveData();
  // Code typed into the What-Size brand box or the Size Converter never runs
  window.__xss3 = 0;
  const CODE = '<img src=x onerror="window.__xss3=1">';
  currentPersonId = mike.id; nav('what-size'); await sleep(250); setv('ws-brand', CODE); calcWhatSize(); await sleep(250);
  openModal('modal-converter'); setv('conv-input', CODE); runConverter(); await sleep(250); closeModal('modal-converter');
  ok('security.no_code_in_whatsize_converter', !window.__xss3 && !document.querySelector('#ws-result img, #conv-result img'), window.__xss3 ? 'onerror ran' : (document.querySelector('#ws-result img, #conv-result img') ? 'img element created' : ''));
  // Invisible-character names (#57): zero-width-only name refused; a hidden direction flip is removed, emoji joiners kept
  {
    const r1 = await add({ name: '\u200B\u200B\uFEFF', rel: 'Other' }), t1 = r1.toast;
    const r2 = await add({ name: '\u202Eevil name', rel: 'Friend' }); const flip = people.find(p => /evil name|eman live/.test(p.name));
    const r3 = await add({ name: 'Fam \u{1F468}\u200D\u{1F469}\u200D\u{1F467}', rel: 'Friend' }); const fam3 = people.find(p => p.name.startsWith('Fam '));
    ok('input.invisible_name_cleaned', r1.added === 0 && /name/i.test(t1) && !!flip && flip.name === 'evil name' && !!fam3 && fam3.name.includes('\u200D'), `zero-width added:${r1.added} (${t1}); flip saved as ${JSON.stringify(flip && flip.name)}; emoji kept joiner:${!!fam3 && fam3.name.includes('\u200D')}`);
    people = people.filter(p => p !== flip && p !== fam3); saveData();
  }
  // Group detail: Remove takes the person out of that group only (person and their other groups stay), saved, list updates
  const gk = groups.find(g => g.name === 'Grandkids'); const ms = P('Mason');
  const otherG = (ms.groupIds || []).filter(id => id !== gk?.id).join();
  if (gk) { currentGroupId = gk.id; nav('group-detail'); await sleep(250); }
  const rmBtn = [...document.querySelectorAll('#gd-list .card')].find(c => /Mason/.test(c.innerText) && /Remove/.test(c.innerText))?.querySelector('[onclick^="removeFromGroup"]');
  rmBtn?.click(); await sleep(250);
  const msSaved = (stored().people || []).find(p => p.id === ms.id) || {};
  const inMembers = [...document.querySelectorAll('#gd-list .card')].some(c => /Mason/.test(c.innerText) && /Remove/.test(c.innerText));
  ok('groups.remove_member_only_that_group', !!gk && !!rmBtn && !!P('Mason') && !(msSaved.groupIds || []).includes(gk.id) && (msSaved.groupIds || []).filter(id => id !== gk.id).join() === otherG && !inMembers, `btn:${!!rmBtn} saved groups ${(msSaved.groupIds || []).length} still listed:${inMembers}`);
  if (gk) { ms.groupIds = [...(ms.groupIds || []), gk.id]; saveData(); }
  }

  // ---------- Open-polish fixes (2026-12-04 "Fix bugs"): #21 #23 #24 #25 #26 #47 ----------
  {
    // #21 nonsense sizes refused with a message; real odd-looking sizes still save
    const nonsense = [['shirt banana', { name: 'NS1', rel: 'Other', f: { 'add-shirt': 'banana' } }], ['shoe -3', { name: 'NS2', rel: 'Other', f: { 'add-shoes': '-3' } }], ['ring abc', { name: 'NS3', rel: 'Other', f: { 'add-ring': 'abc' } }], ['pet weight -5', { name: 'NS4', rel: 'Pet', pet: 'dog', f: { 'pet-weight': '-5' } }]];
    const nsRes = [];
    for (const [lbl, spec] of nonsense) { const r = await add(spec); if (r.added !== 0 || !/size|negative|number|letter/i.test(r.toast)) nsRes.push(`${lbl}: added ${r.added} "${r.toast}"`); }
    const real = await add({ name: 'Real Odd Sizes', rel: 'Other', f: { 'add-shirt': '3XLT', 'add-pants': '34×32 Husky', 'add-shoes': '13 EEEE', 'add-hat': '7 3/8', 'add-ring': 'N½', 'add-hoodie': 'One size' } });
    if (real.added !== 1) nsRes.push('real sizes refused: ' + real.toast);
    const mk = P('Mike'); currentPersonId = mk.id; nav('profile'); await sleep(150);
    openModal('modal-wish'); setv('wish-item', 'Price test'); setv('wish-price', 'abc'); saveWish(); await sleep(150);
    if ((mk.wishlist || []).some(w => w.item === 'Price test')) nsRes.push('wishlist price "abc" saved');
    setv('wish-price', '$25'); saveWish(); await sleep(150);
    if (!(mk.wishlist || []).some(w => w.item === 'Price test' && w.price === '$25')) nsRes.push('wishlist price $25 refused');
    try { closeModal('modal-wish'); } catch (e) {}
    mk.wishlist = (mk.wishlist || []).filter(w => w.item !== 'Price test'); people = people.filter(p => !/^NS\d$|^Real Odd Sizes$/.test(p.name)); saveData();
    ok('input.nonsense_sizes_refused', nsRes.length === 0, nsRes.join(' ; '));
    // #23 Vault switch sits above Save on the Add form
    nav('add'); await sleep(250);
    const vt = document.getElementById('vault-toggle'), sv = [...document.querySelectorAll('#screen-add button')].find(b => b.textContent.trim() === 'Save');
    ok('layout.vault_switch_above_save', !!vt && !!sv && (vt.compareDocumentPosition(sv) & Node.DOCUMENT_POSITION_FOLLOWING) && vt.getBoundingClientRect().top < sv.getBoundingClientRect().top, vt && sv ? `vault top ${Math.round(vt.getBoundingClientRect().top)} save top ${Math.round(sv.getBoundingClientRect().top)}` : 'missing');
    cancelAddPerson && cancelAddPerson(); nav('home'); await sleep(200);
    // #24 bottom tabs are buttons a keyboard / screen reader can use (Enter opens the tab)
    const tabs = [...document.querySelectorAll('.tab-bar .tab')];
    const tabsOk = tabs.length === 4 && tabs.every(t => t.getAttribute('role') === 'button' && t.tabIndex === 0 && (t.getAttribute('aria-label') || '').length > 0);
    const ft = document.getElementById('tab-family'); ft.focus(); ft.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await sleep(350);
    const viaKey = currentScreen === 'family' && ft.getAttribute('aria-current') === 'page';
    nav('home'); await sleep(200);
    ok('a11y.tabs_are_keyboard_buttons', tabsOk && viaKey, `roles:${tabs.map(t => t.getAttribute('role')).join(',')} enter→${currentScreen === 'home' && viaKey ? 'family' : viaKey}`);
    // #25 "Set up your profile": top emoji fully visible at 375×812 and on a short 320×568 phone
    const fpRes = [];
    for (const [w, h] of [[375, 812], [320, 568]]) {
      const f = document.createElement('iframe'); f.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;border:0;visibility:hidden;`; f.src = location.href; document.body.appendChild(f);
      await new Promise(r => { f.onload = r; setTimeout(r, 4000); }); await sleep(900);
      try { f.contentWindow.eval("nav('first-person')"); await sleep(450); const scr = f.contentDocument.getElementById('screen-first-person'); const em = [...scr.querySelectorAll('div')].find(d => d.textContent.trim() === '👤'); const sc = scr.querySelector('.scroll-c'); sc.scrollTop = 0; await sleep(50);
        const r = em.getBoundingClientRect(), top = Math.max(0, scr.getBoundingClientRect().top, sc.getBoundingClientRect().top);
        if (r.top < top - 1) fpRes.push(`${w}×${h}: emoji top ${Math.round(r.top)} above visible ${Math.round(top)}`);
        if (sc.scrollHeight > sc.clientHeight + 2 && !(sc.scrollHeight - sc.clientHeight > 0)) fpRes.push('cannot scroll');
      } catch (e) { fpRes.push(e.message); }
      f.remove();
    }
    ok('layout.first_person_top_not_cut', fpRes.length === 0, fpRes.join(' ; '));
    // #26 fonts come with the app (no Google Fonts), are loaded, and are in the offline cache list
    const extFont = [...document.querySelectorAll('link[href*="fonts.googleapis"],link[href*="fonts.gstatic"]')].length;
    const localCss = !!document.querySelector('link[href="fonts/fonts.css"]');
    let swList = ''; try { swList = await (await fetch('sw.js')).text(); } catch (e) {}
    await document.fonts.load("16px 'Inter'"); await document.fonts.load("16px 'DM Mono'");
    const fontsOk = document.fonts.check("16px 'Inter'") && [...document.fonts].some(f => f.family.replace(/['"]/g, '') === 'Inter' && f.status === 'loaded') && [...document.fonts].some(f => f.family.replace(/['"]/g, '') === 'DM Mono' && f.status === 'loaded');
    ok('offline.fonts_bundled', extFont === 0 && localCss && fontsOk && /fonts\/fonts\.css/.test(swList) && /fonts\/inter-latin-wght-normal\.woff2/.test(swList), `google links ${extFont}, local css ${localCss}, loaded ${fontsOk}, in sw ${/fonts\/fonts\.css/.test(swList)}`);
    // #36 no Pro license keys anywhere in the app; #47 anything "Pro" leads to early access (no dead end)
    let src = ''; try { src = await (await fetch(location.href.split('#')[0], { cache: 'no-store' })).text(); } catch (e) {}
    const keysInPage = (src.match(/SK-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{3,4}/g) || []).filter(k => k !== 'SK-XXXX-XXXX-XXXX');
    ok('pro.no_license_keys_in_app', src.length > 1000 && keysInPage.length === 0 && !/PRO_KEYS|checkProKey|submitProKey|modal-pro-key/.test(src) && typeof submitProKey === 'undefined', `keys:${keysInPage.slice(0, 3).join(',')} size:${src.length}`);
    localStorage.setItem('SK_PRO_KEY', 'SK-RIZZ-2025-PRO1'); initProState();
    const oldKeyIgnored = !isPro() && !localStorage.getItem('SK_PRO_KEY') && proGate('Anything') === true;
    openProModal(); await sleep(250);
    const eaOpen = document.getElementById('modal-early-access')?.classList.contains('show');
    try { closeModal('modal-early-access'); } catch (e) {}
    ok('pro.no_dead_contact_line', oldKeyIgnored && eaOpen && !/contact us to get one/i.test(src), `oldKeyIgnored:${oldKeyIgnored} opens early access:${eaOpen}`);
  }

  // ---------- 13. Bulk load / speed ----------
  const t0 = performance.now(); for (let i = 0; i < 3; i++) renderHome(); const ms = Math.round((performance.now() - t0) / 3);
  ok('speed.home_render_under_100ms', ms < 100, ms + ' ms for ' + people.length + ' people');
  // ---------- Stress: 220 extra people (a big extended family + class list) ----------
  {
    const base = JSON.parse(JSON.stringify(P('Mason'))); const realIds = new Set(people.map(p => p.id));
    for (let i = 0; i < 220; i++) people.push(Object.assign(JSON.parse(JSON.stringify(base)), { id: 'stress_' + i, name: 'Stress Kid ' + i, isSelf: false, wishlist: [{ item: 'Toy ' + i, done: false }], groupIds: [] }));
    P('Stress Kid 150').shirt = 'XXS Petite'; saveData();
    const times = {};
    const timeIt = (k, fn) => { const t = performance.now(); try { fn(); } catch (e) { times[k] = 'ERR ' + e.message; return; } times[k] = Math.round(performance.now() - t); };
    nav('home'); await sleep(300);
    timeIt('home', () => renderHome()); timeIt('family', () => renderFamilyDashboard()); timeIt('shopping', () => renderShoppingList()); timeIt('giftlist', () => renderGiftList()); timeIt('alerts', () => renderAlerts());
    await sleep(200);
    const homeTxt = document.getElementById('screen-home')?.innerText || '';
    const lastShown = /Stress Kid 219/.test(homeTxt);
    nav('size-search'); await sleep(200);
    const ssIn = document.querySelector('#screen-size-search input'); let ssOk = false;
    if (ssIn) { ssIn.value = 'XXS Petite'; ssIn.dispatchEvent(new Event('input', { bubbles: true })); await sleep(350); ssOk = /Stress Kid 150/.test(document.getElementById('screen-size-search')?.innerText || ''); }
    const bytes = (localStorage.getItem('sizekeeper_v1') || '').length;
    const slow = Object.entries(times).filter(([k, v]) => typeof v !== 'number' || v > 400).map(([k, v]) => k + ':' + v);
    ok('stress.220_people', slow.length === 0 && lastShown && (stored().people || []).length === people.length && bytes < 4.5e6 && errs.length === 0, `times ${JSON.stringify(times)} lastShown:${lastShown} search:${ssOk} storage ${Math.round(bytes / 1024)}KB errs:${errs.length}`);
    ok('stress.search_finds_one_of_220', ssOk, ssIn ? '' : 'no search box');
    people = people.filter(p => realIds.has(p.id)); saveData(); nav('home'); await sleep(200);
  }


  // ---------- Added 2026-12-05: measurements, converter kids/women, photos, old/bad backups, swipe, custom presets, delete in groups ----------
  try { document.querySelectorAll('.modal-overlay.show').forEach(m => closeModal(m.id)); closeConfirm(); } catch (e) {}
  // Body Measurements: Edit opens with the saved numbers, changing one keeps the rest, nothing carries over to the next person
  {
    const ms = P('Mason'), li = P('Liam');
    const measIds = ['chest','waist','hips','inseam','shoulder','sleeve','neck','thigh'];
    const clearMeas = () => measIds.forEach(f => { const e = document.getElementById('meas-' + f); if (e) e.value = ''; });
    const openMeas = async () => { [...document.querySelectorAll('#screen-profile [onclick]')].find(e => /modal-meas|openMeasModal/.test(e.getAttribute('onclick')))?.click(); await sleep(250); };
    clearMeas(); currentPersonId = ms.id; nav('profile'); await sleep(250); await openMeas();
    setv('meas-chest', '34'); setv('meas-waist', '28'); setv('meas-inseam', '30'); saveMeasurements(); await sleep(200);
    clearMeas(); // like opening the app fresh
    nav('profile'); await sleep(250); await openMeas();
    const pre = { chest: document.getElementById('meas-chest').value, waist: document.getElementById('meas-waist').value, inseam: document.getElementById('meas-inseam').value };
    ok('meas.edit_opens_with_saved_numbers', pre.chest === '34' && pre.waist === '28' && pre.inseam === '30', JSON.stringify(pre));
    setv('meas-waist', '29'); saveMeasurements(); await sleep(200);
    const msm = ((stored().people || []).find(p => p.id === ms.id) || {}).measurements || {};
    const pfTxt = document.getElementById('screen-profile')?.innerText || '';
    ok('meas.change_one_keeps_the_rest', msm.chest === '34' && msm.waist === '29' && msm.inseam === '30' && /29/.test(pfTxt) && /34/.test(pfTxt), JSON.stringify(msm));
    currentPersonId = li.id; nav('profile'); await sleep(250); await openMeas();
    const carried = measIds.map(f => document.getElementById('meas-' + f)?.value).filter(Boolean);
    closeModal('modal-meas');
    ok('meas.no_carry_over_to_next_person', carried.length === 0 && !Object.keys(li.measurements || {}).length, carried.join(','));
  }
  // Size Converter: kids' shoes (9C, 4Y), half sizes, women's shoes and women's numeric dress sizes give the right answer, not men's
  {
    const conv = async (type, v) => { const sel = document.getElementById('conv-type'); const has = [...sel.options].some(o => o.value === type); if (!has) return 'NO TYPE ' + type; sel.value = type; sel.dispatchEvent(new Event('change')); setv('conv-input', v); runConverter(); await sleep(60); return document.getElementById('conv-result').innerText.replace(/\s+/g, ' '); };
    openModal('modal-converter'); await sleep(150);
    const k9 = await conv('shoes', '9C'), k4 = await conv('shoes', '4Y'), m105 = await conv('shoes', '10.5'), m10w = await conv('shoes', '10 Wide');
    ok('conv.kids_shoes_not_mens', /\b26\b/.test(k9) && !/\b42\b/.test(k9) && /\b36\b/.test(k4) && !/No match/i.test(k4), `9C: ${k9} | 4Y: ${k4}`);
    ok('conv.half_and_wide_shoe_sizes', /\b44\b/.test(m105) && /9\.5/.test(m105) && !/43-44/.test(m105) && /43-44/.test(m10w), `10.5: ${m105} | 10 Wide: ${m10w}`);
    const w7 = await conv('shoes-w', '7'), d8 = await conv('dresses', '8'), d2 = await conv('dresses', '2'), dJunk = await conv('dresses', 'banana');
    ok('conv.womens_shoes_and_dress_sizes', /\b38\b/.test(w7) && /\bUK\s*5\b/i.test(w7) && /\b38\b/.test(d8) && /\b12\b/.test(d8) && /\b32\b/.test(d2) && /No match/i.test(dJunk), `W7: ${w7} | D8: ${d8} | D2: ${d2} | junk: ${dJunk}`);
    setv('conv-input', ''); document.getElementById('conv-type').value = 'tops'; closeModal('modal-converter');
  }
  // Photos: add, show, back up with the picture, delete
  {
    const li = P('Liam'); currentPersonId = li.id; nav('profile'); await sleep(250);
    const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const bin = Uint8Array.from(atob(PNG), c => c.charCodeAt(0));
    const fakeIn = { files: [new File([bin], 'a.png', { type: 'image/png' })], value: 'x' };
    await handlePhotoUpload({ target: fakeIn }); await sleep(600);
    const pid = (li.photos || [])[0];
    const thumb = pid && document.getElementById('pt-' + pid);
    let backupHasPic = false; const _cou = URL.createObjectURL; let blob = null;
    URL.createObjectURL = b => { blob = b; return 'blob:x'; };
    try { await exportData(); await sleep(100); if (blob) { const d = JSON.parse(await blob.text()); const lp = d.people.find(p => p.id === li.id); backupHasPic = !!(lp && lp.photoData && /^data:image\/png/.test(lp.photoData[0] || '')); } } finally { URL.createObjectURL = _cou; }
    await deletePhoto(pid); await sleep(300);
    const left = await idbGet(pid).catch(() => 'err');
    ok('photos.add_show_backup_delete', !!pid && thumb && /^data:image/.test(thumb.src) && backupHasPic && (li.photos || []).length === 0 && left === undefined && !(stored().people.find(p => p.id === li.id).photos || []).length, `id:${pid} thumb:${thumb && thumb.src.slice(0, 20)} backup:${backupHasPic} left:${left} now:${(li.photos || []).length}`);
  }
  // A backup from an older app version (people with missing fields, photos stored inline) imports cleanly and shows
  {
    const PNGURL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const before = errs.length;
    await _doImport({ people: [{ id: 'oldv1', name: 'Old Timer', shirt: 'L', photos: [PNGURL] }], groups: [] }); await sleep(500);
    const ot = P('Old Timer');
    const screensTxt = [];
    for (const s of ['home', 'family', 'gift-list', 'shopping-list', 'alerts', 'groups']) { try { nav(s); await sleep(200); screensTxt.push(document.getElementById('screen-' + s)?.innerText || ''); } catch (e) { errs.push('nav ' + s + ': ' + e.message); } }
    currentPersonId = ot && ot.id; nav('profile'); await sleep(500);
    const th = document.querySelector('#pf-photos img.photo-thumb');
    const und = screensTxt.concat([document.getElementById('screen-profile')?.innerText || '']).some(t => /\bundefined\b|\bNaN\b/.test(t));
    ok('import.old_version_backup', !!ot && document.getElementById('pf-title')?.textContent === 'Old Timer' && !und && errs.length === before && th && /^data:image/.test(th.src) && !(ot.photos || []).some(x => /^data:/.test(x)), `found:${!!ot} undefinedShown:${und} errs:${errs.slice(before).join('|')} thumb:${th && th.src.slice(0, 15)} photos:${JSON.stringify((ot && ot.photos || []).map(x => x.slice(0, 12)))}`);
    if (ot) { idbDeleteAll(personPhotoIds(ot)); people = people.filter(p => p !== ot); saveData(); }
  }
  // A tampered backup (code hidden in ids, avatar style, photo ids and photo data) never runs code anywhere
  {
    window.__pwned = 0;
    await _doImport({ people: [{ id: "e1');window.__pwned=1;//", name: 'Evil Id', rel: 'Kid', av: 'E', avClass: 'av1" onclick="window.__pwned=2" x="', groupIds: ["g1');window.__pwned=5;//"], photos: ["ph');window.__pwned=3;//"], photoData: ['x" onerror="window.__pwned=4" y="'] }],
      groups: [{ id: "g1');window.__pwned=5;//", name: 'Evil Group', emoji: '🎯' }] }); await sleep(400);
    const ev = P('Evil Id');
    const clickAll = async sel => { for (const e of [...document.querySelectorAll(sel)].filter(vis).slice(0, 60)) { if (/delete|Delete|remove/i.test(e.getAttribute('onclick') || '')) continue; try { e.click(); } catch (x) {} await sleep(15); } };
    for (const s of ['home', 'groups', 'gift-list', 'family']) { nav(s); await sleep(200); await clickAll('#screen-' + s + ' [onclick], #screen-' + s + ' .av'); }
    if (ev) { currentPersonId = ev.id; nav('profile'); await sleep(400); await clickAll('#pf-photos img, #screen-profile .av'); document.querySelectorAll('.modal-overlay.show').forEach(m => closeModal(m.id)); }
    const g = groups.find(x => x.name === 'Evil Group');
    ok('import.tampered_backup_never_runs_code', !window.__pwned && !!ev && /^[A-Za-z0-9_-]+$/.test(ev.id) && !!g && /^[A-Za-z0-9_-]+$/.test(g.id) && (ev.groupIds || []).includes(g.id) && !/["<>]/.test(ev.avClass || '') && (ev.photos || []).every(x => /^[A-Za-z0-9_-]+$/.test(x)), `pwned:${window.__pwned} id:${ev && ev.id} g:${g && g.id} gids:${JSON.stringify(ev && ev.groupIds)} av:${ev && ev.avClass} photos:${JSON.stringify(ev && ev.photos)}`);
    document.querySelectorAll('.viewer-overlay, .phone > div[style*="z-index:500"]').forEach(e => e.remove());
    if (ev) { idbDeleteAll(personPhotoIds(ev)); people = people.filter(p => p !== ev); }
    groups = groups.filter(x => x !== g); saveData(); nav('home'); await sleep(200);
  }
  // Filtering Home by a group, then deleting that group, must not leave Home stuck on "No results"
  {
    const tmp = { id: 'gtmpfilter', name: 'Temp Filter', emoji: '🧪' }; groups.push(tmp);
    const someone = people.find(p => !p.isSelf && !p.vault); if (someone) someone.groupIds = [...(someone.groupIds || []), tmp.id];
    saveData(); nav('home'); await sleep(250);
    [...document.querySelectorAll('#filter-row .filter-chip')].find(c => /Temp Filter/.test(c.textContent))?.click(); await sleep(200);
    const filteredOn = activeGroupFilter === tmp.id;
    deleteGroup(tmp.id); await sleep(150); closeConfirm(true); await sleep(250);
    nav('home'); await sleep(300);
    const shown = [...document.querySelectorAll('#screen-home .card-swipe-wrap')].filter(vis).length;
    const visibleOthers = people.filter(p => !p.isSelf && !p.vault).length;
    ok('home.filter_cleared_when_group_deleted', filteredOn && !groups.some(g => g.id === tmp.id) && shown === visibleOthers && !/No results/.test(document.getElementById('screen-home').innerText), `filteredOn:${filteredOn} shown:${shown}/${visibleOthers}`);
  }
  // Swipe-to-delete on Home: works with touch (page can still scroll up/down), shows Delete, asks first, a swipe never opens the profile
  {
    nav('home'); await sleep(400);
    const wrap = [...document.querySelectorAll('#screen-home .card-swipe-wrap')].find(vis);
    let res = 'no card';
    if (wrap) {
      const ta = getComputedStyle(wrap).touchAction;
      const pid = wrap.dataset.pid; const name = (people.find(p => p.id === pid) || {}).name;
      const r = wrap.getBoundingClientRect(); const y = r.top + r.height / 2;
      const pe = (t, x) => wrap.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: y, pointerType: 'touch', isPrimary: true }));
      pe('pointerdown', r.right - 20); pe('pointermove', r.right - 60); pe('pointermove', r.right - 120); pe('pointerup', r.right - 120);
      wrap.querySelector('.card').dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.right - 120, clientY: y }));
      await sleep(300);
      const stayed = currentScreen === 'home';
      const del = wrap.querySelector('.card-swipe-delete'); const dr = del.getBoundingClientRect();
      const top = document.elementFromPoint(dr.left + dr.width / 2, dr.top + dr.height / 2);
      const tappable = !!top && (top === del || del.contains(top));
      if (tappable) del.click(); await sleep(250);
      const asked = document.getElementById('modal-confirm').classList.contains('show');
      closeConfirm(false); await sleep(200);
      const kept = people.some(p => p.id === pid);
      // a cancelled pointer (browser took over the gesture) must not leave a closed card half-open
      wrap.classList.remove('swiped', 'swiping'); wrap.querySelector('.card').style.transform = '';
      pe('pointerdown', r.right - 20); pe('pointermove', r.right - 40); wrap.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerType: 'touch' })); await sleep(300);
      const card = wrap.querySelector('.card'); const stuck = (card.style.transform && card.style.transform !== 'none' && !/translateX\(0/.test(card.style.transform)) || wrap.classList.contains('swiping') && !wrap.classList.contains('swiped');
      res = { ta, stayed, tappable, asked, kept, stuck, name };
      ok('home.swipe_delete', /pan-y/.test(ta) && stayed && tappable && asked && kept && !stuck, JSON.stringify(res));
      wrap.classList.remove('swiped', 'swiping'); card.style.transform = '';
    } else ok('home.swipe_delete', false, res);
  }
  // Fit DNA custom presets: create, reopen filled in, rename, apply, delete (asks first)
  {
    const ol = P('Olivia'); currentPersonId = ol.id; nav('profile'); await sleep(300);
    ol.fitDna = []; ol.customPresets = [];
    openNewCustomPreset(); await sleep(150);
    setv('cp-name', 'Gym Fit');
    const chips = [...document.querySelectorAll('#cp-chip-grid .cp-chip')]; chips[0]?.click(); chips[4]?.click();
    saveCustomPreset(); await sleep(200);
    const pr = (ol.customPresets || [])[0];
    let reopen = '';
    if (pr) { openEditCustomPreset(pr.id); await sleep(150); reopen = document.getElementById('cp-name').value + '|' + document.querySelectorAll('#cp-chip-grid .cp-chip.on').length; setv('cp-name', 'Gym Fit 2'); saveCustomPreset(); await sleep(200); }
    const one = (ol.customPresets || []).length === 1 && (ol.customPresets[0] || {}).label === 'Gym Fit 2';
    if (pr) { applyCustomPreset(pr.id); await sleep(150); }
    const applied = pr && pr.ids.every(id => (ol.fitDna || []).includes(id));
    // a second preset with the same name is refused
    openNewCustomPreset(); await sleep(100); setv('cp-name', 'gym fit 2'); const ch2 = [...document.querySelectorAll('#cp-chip-grid .cp-chip')]; ch2[1]?.click(); ch2[2]?.click(); saveCustomPreset(); await sleep(200);
    const dupBlocked = (ol.customPresets || []).length === 1; closeModal('modal-custom-preset');
    let asked = false, gone = false;
    if (pr) { openEditCustomPreset(pr.id); await sleep(150); deleteCustomPreset(); await sleep(200); asked = document.getElementById('modal-confirm').classList.contains('show'); if (asked) { closeConfirm(true); await sleep(200); } gone = !(ol.customPresets || []).length && !((stored().people.find(p => p.id === ol.id) || {}).customPresets || []).length; }
    closeModal('modal-custom-preset');
    ok('fitdna.custom_presets', !!pr && pr.ids.length === 2 && reopen === 'Gym Fit|2' && one && applied && dupBlocked && asked && gone, `made:${!!pr} reopen:${reopen} renamedOnce:${one} applied:${applied} dupBlocked:${dupBlocked} askedBeforeDelete:${asked} gone:${gone}`);
    ol.fitDna = []; saveData();
  }
  // Deleting someone who is in groups and was handed clothes: group counts drop, no blank rows or errors anywhere
  {
    const ty = P('Cousin Ty'), li = P('Liam');
    const before = errs.length;
    if (ty && li) {
      const g = groups[0]; if (g) { ty.groupIds = [...new Set([...(ty.groupIds || []), g.id])]; }
      openHandMeDown(li.id, 'shirt', '8'); await sleep(100); resolveHandMeDown('pass:' + ty.id); await sleep(200);
      const cntBefore = g ? people.filter(p => (p.groupIds || []).includes(g.id)).length : 0;
      currentPersonId = ty.id; nav('profile'); await sleep(250);
      deletePerson(); await sleep(200); closeConfirm(true); await sleep(400);
      const txt = [];
      for (const s of ['home', 'groups', 'family', 'shopping-list', 'gift-list', 'alerts']) { nav(s); await sleep(200); txt.push(document.getElementById('screen-' + s)?.innerText || ''); }
      const cntAfter = g ? people.filter(p => (p.groupIds || []).includes(g.id)).length : 0;
      const grpTxt = txt[1];
      ok('delete.person_in_groups_and_handmedowns', !P('Cousin Ty') && cntAfter === cntBefore - 1 && !txt.some(t => /Cousin Ty|undefined/.test(t)) && errs.length === before, `before:${cntBefore} after:${cntAfter} errs:${errs.slice(before).join('|')} mentions:${txt.map((t, i) => /Cousin Ty|undefined/.test(t) ? i : '').join('')}`);
    } else ok('delete.person_in_groups_and_handmedowns', false, 'missing people');
  }

  // ---------- Added 2026-12-05 (#69/#70): Shop Mode / What Size? adjust every kind of size; pets get their own sizes ----------
  {
    const tmpKid = { id: 'tmpshopkid', name: 'Shop Kid', rel: 'Kid', av: 'S', avClass: 'av-bl', shirt: '', pants: '', shoes: '9C', hoodie: '' };
    const tmpAdult = { id: 'tmpshopadult', name: 'Shop Adult', rel: 'Other', av: 'A', avClass: 'av-gr', shirt: '', pants: '34x32', shoes: '13 EEEE', hoodie: '' };
    people.push(tmpKid, tmpAdult);
    const shopFor = async (person, shirt, brand) => {
      person.shirt = shirt; currentPersonId = person.id; nav('shop'); await sleep(120);
      setv('shop-store', brand); renderShop(); await sleep(40);
      const boxes = [...document.querySelectorAll('#shop-sizes .shop-sz-big')].map(e => e.textContent.trim());
      return boxes[0];
    };
    const cases = [
      [tmpKid, '4T', 'Zara', '5T'], [tmpKid, '5T', 'Zara', '6'], [tmpKid, '10', 'Zara', '12'], [tmpKid, '10 Husky', 'Zara', '12 Husky'],
      [tmpKid, 'Youth L (14)', 'Nike', 'Youth XL'], [tmpKid, '12-18M', 'Nike', '18-24M'], [tmpKid, 'Girls 12', 'Nike', 'Girls 14'], [tmpKid, '4T', 'Patagonia', '3T'],
      [tmpAdult, '3XLT', 'Nike', '4XLT'], [tmpAdult, '2X', 'Nike', '3X'], [tmpAdult, 'M Petite', 'Zara', 'L Petite'], [tmpAdult, 'XL Tall', 'Zara', 'XXL Tall'],
      [tmpAdult, 'L', 'Nike', 'XL'], [tmpAdult, '18W', 'Nike', '20W'], [tmpAdult, '8', 'Zara', '10'], [tmpAdult, 'M', 'Patagonia', 'S'], [tmpAdult, 'L', 'Adidas', 'L'],
    ];
    const bad = [];
    for (const [pp, sz, br, want] of cases) { const got = await shopFor(pp, sz, br); if (got !== want) bad.push(`${sz}+${br}→${got} (want ${want})`); }
    ok('shop.size_up_every_kind_of_size', bad.length === 0, bad.join(' ; '));
    // shoes never move; a size it can't adjust says so in the box; unknown brand says so
    await shopFor(tmpAdult, 'One size', 'Zara');
    const tx1 = document.getElementById('shop-sizes').innerText;
    const shoeBox = [...document.querySelectorAll('#shop-sizes .shop-sz-big')].map(e => e.textContent.trim())[3];
    await shopFor(tmpAdult, 'L', 'Brandnobodyknows');
    const tx2 = document.getElementById('shop-sizes').innerText;
    ok('shop.cant_adjust_says_so', /One size/.test(tx1) && /runs small/i.test(tx1) && shoeBox === '13 EEEE' && /No fit notes/i.test(tx2) && /\bL\b/.test(tx2), `oneSize:${tx1.replace(/\s+/g, ' ').slice(0, 160)} | shoe:${shoeBox} | unknown:${tx2.replace(/\s+/g, ' ').slice(0, 80)}`);
    // What Size? uses the same rules
    tmpKid.shirt = '4T'; currentPersonId = tmpKid.id; nav('what-size'); await sleep(150);
    setv('ws-brand', 'Zara'); document.getElementById('ws-cat').value = 'shirt'; calcWhatSize(); await sleep(60);
    const ws1 = document.querySelector('#ws-result .ws-size')?.textContent.trim(); const wsTxt = document.getElementById('ws-result').innerText;
    document.getElementById('ws-cat').value = 'shoes'; calcWhatSize(); await sleep(60);
    const ws2 = document.querySelector('#ws-result .ws-size')?.textContent.trim();
    ok('whatsize.size_up_kids_and_shoes_stay', ws1 === '5T' && /saved size 4T/.test(wsTxt) && ws2 === '9C', `shirt:${ws1} shoes:${ws2} txt:${wsTxt.replace(/\s+/g, ' ').slice(0, 100)}`);
    people = people.filter(p => p !== tmpKid && p !== tmpAdult); saveData();
  }
  {
    const dog = people.find(p => p.isPet && (p.petSizes || {}).type === 'dog'), cat = people.find(p => p.isPet && (p.petSizes || {}).type === 'cat');
    let res = 'no dog/cat';
    if (dog && cat) {
      currentPersonId = dog.id; nav('profile'); await sleep(250);
      const shopBtnShown = vis(document.getElementById('pf-btn-shop')), buyHidden = !vis(document.getElementById('pf-btn-buysize'));
      document.getElementById('pf-btn-shop').click(); await sleep(200);
      setv('shop-store', 'Ruffwear'); renderShop(); await sleep(60);
      const st = document.getElementById('shop-sizes').innerText.replace(/\s+/g, ' ');
      const dogOk = /Harness/i.test(st) && /Collar/i.test(st) && (dog.petSizes.harness ? st.includes(dog.petSizes.harness) : true) && !/Shirt|Pants|Hoodie/i.test(st) && /girth/i.test(st);
      currentPersonId = cat.id; nav('what-size'); await sleep(150);
      const catHidden = !vis(document.getElementById('ws-cat'));
      setv('ws-brand', ''); calcWhatSize(); await sleep(60);
      const wt = document.getElementById('ws-result').innerText.replace(/\s+/g, ' ');
      const catOk = /pet sizes/i.test(wt) && /Weight/.test(wt) && !/No (shirt|shoes|pants) size/i.test(wt);
      res = { shopBtnShown, buyHidden, dogOk, st: st.slice(0, 120), catHidden, catOk, wt: wt.slice(0, 120) };
      ok('pets.shop_and_whatsize_show_pet_sizes', shopBtnShown && buyHidden && dogOk && catHidden && catOk, JSON.stringify(res));
    } else ok('pets.shop_and_whatsize_show_pet_sizes', false, res);
    setv('shop-store', ''); setv('ws-brand', ''); nav('home'); await sleep(150);
  }

  // ---------- Added 2026-12-06: alerts, Enter in pop-ups, preset sharing, brand count, every profile type, rotation, Reset ----------
  // Alerts: the bell number on Home matches the list; tapping an alert goes somewhere useful; × hides it for good (badge drops, stays gone)
  {
    const nos = { id: 'alertnosz', name: 'No Size Nan', rel: 'Other', av: 'N', avClass: 'av-bl', shirt: '', pants: '', shoes: '', hoodie: '' };
    const soon = new Date(Date.now() + 3 * 864e5);
    const bdp = { id: 'alertbday', name: 'Bday Bea', rel: 'Friend', av: 'B', avClass: 'av-gr', shirt: 'M', pants: '8', shoes: '7', hoodie: '', birthday: `1990-${String(soon.getMonth() + 1).padStart(2, '0')}-${String(soon.getDate()).padStart(2, '0')}` };
    const rsBefore = JSON.stringify(reminderSettings);
    Object.assign(reminderSettings, { bday: true, bdayDays: 14, stale: true, growth: true });
    people.push(nos, bdp); saveData();
    nav('home'); await sleep(250);
    const badgeHome = +document.getElementById('bell-badge').textContent || 0;
    nav('alerts'); await sleep(250);
    const rows = () => [...document.querySelectorAll('#alerts-list .alert-item')];
    const n0 = rows().length;
    const go = async re => { nav('alerts'); await sleep(200); const r = rows().find(a => re.test(a.innerText)); r?.querySelector('[onclick*=handleAlertAction]')?.click(); await sleep(350); return !!r; };
    const staleRow = await go(/No Size Nan has no sizes/);
    const staleOk = staleRow && currentScreen === 'add' && document.getElementById('add-name').value === 'No Size Nan' && /Edit/i.test(document.getElementById('add-title').textContent);
    editingPersonId = null;
    const bdRow = await go(/Bday Bea's birthday/);
    const bdOk = bdRow && currentScreen === 'gift-detail' && currentPersonId === bdp.id;
    nav('alerts'); await sleep(200);
    const target = rows().find(a => /No Size Nan/.test(a.innerText));
    target?.querySelector('.alert-dismiss')?.click(); await sleep(250);
    const n1 = rows().length, badge1 = +document.getElementById('bell-badge').textContent || 0;
    nav('home'); await sleep(200); const badge2 = +document.getElementById('bell-badge').textContent || 0;
    nav('alerts'); await sleep(250);
    const stillGone = !rows().some(a => /No Size Nan/.test(a.innerText));
    ok('alerts.badge_matches_and_actions_work', badgeHome === n0 && staleOk && bdOk && n1 === n0 - 1 && badge1 === n1 && badge2 === n1 && stillGone,
      `homeBadge:${badgeHome} list:${n0} staleOpensEdit:${staleOk} bdayOpensGift:${bdOk} afterX:${n1} badgeAfterX:${badge1}/${badge2} staysGone:${stillGone}`);
    people = people.filter(p => p !== nos && p !== bdp); reminderSettings = JSON.parse(rsBefore); saveData(); nav('home'); await sleep(150);
  }
  // Enter/Go on the keyboard in pop-ups: moves to the next box, and on the last box does the main action
  {
    const enter = el => { el.focus(); el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); };
    const res = {};
    nav('groups'); await sleep(200);
    openModal('modal-add-group'); await sleep(150); setv('group-name', 'Enter Key Club'); enter(document.getElementById('group-name')); await sleep(300);
    const eg = groups.find(g => g.name === 'Enter Key Club');
    res.group = !!eg && !document.getElementById('modal-add-group').classList.contains('show');
    const em = P('Emma'); currentPersonId = em.id; nav('profile'); await sleep(250);
    const wl = (em.wishlist || []).length;
    openModal('modal-wish'); await sleep(150); setv('wish-item', 'Rain jacket'); enter(document.getElementById('wish-item')); await sleep(80);
    res.wishMoves = document.activeElement && document.activeElement.id === 'wish-store';
    setv('wish-store', 'Target'); enter(document.getElementById('wish-store')); await sleep(80); setv('wish-price', '25'); enter(document.getElementById('wish-price')); await sleep(300);
    res.wishSaved = (em.wishlist || []).length === wl + 1 && (stored().people.find(p => p.id === em.id).wishlist || []).some(w => w.item === 'Rain jacket');
    const gl = (em.growth || []).length;
    initGrowthModal(); await sleep(150);
    setv('gr-shirt', '6'); enter(document.getElementById('gr-shirt')); await sleep(80);
    res.growthMoves = document.activeElement && document.activeElement.id === 'gr-pants';
    closeModal('modal-growth');
    res.growthNotSavedEarly = (em.growth || []).length === gl;
    if (eg) { groups = groups.filter(g => g !== eg); saveData(); }
    if (em.wishlist) { em.wishlist = em.wishlist.filter(w => w.item !== 'Rain jacket'); saveData(); }
    ok('keyboard.enter_in_popups', Object.values(res).every(Boolean), JSON.stringify(res));
  }
  // Fit DNA ↗ "apply to others": lists people (no pets, not the person you're on), Apply gives them the preset (saved), tapping again takes it off
  {
    const mike = P('Mike'), mason = P('Mason');
    currentPersonId = mike.id; nav('profile'); await sleep(250);
    const pre = FIT_DNA_PRESETS[0]; const had = pre.ids.every(id => (mike.fitDna || []).includes(id));
    if (!had) { applyFitDnaPreset(pre.id); await sleep(200); }
    document.querySelector('[onclick*="openPresetSync"]')?.click(); await sleep(250);
    const open = document.getElementById('modal-preset-sync').classList.contains('show');
    const rowsTxt = [...document.querySelectorAll('#ps-people-list > div')].map(d => d.innerText);
    const listOk = rowsTxt.some(t => /Mason/.test(t)) && !rowsTxt.some(t => /\bMike\b|\bMax\b|Whiskers/.test(t));
    const masonBtn = () => [...document.querySelectorAll('#ps-people-list > div')].find(d => /Mason/.test(d.innerText))?.querySelector('button');
    const mBefore = [...(mason.fitDna || [])];
    masonBtn()?.click(); await sleep(150);
    const applied = pre.ids.every(id => ((stored().people.find(p => p.id === mason.id) || {}).fitDna || []).includes(id)) && /Applied/.test(masonBtn()?.textContent || '');
    closeModal('modal-preset-sync'); document.querySelector('[onclick*="openPresetSync"]')?.click(); await sleep(200);
    const reopenShows = /Applied/.test(masonBtn()?.textContent || '');
    masonBtn()?.click(); await sleep(150);
    const removed = !pre.ids.every(id => ((stored().people.find(p => p.id === mason.id) || {}).fitDna || []).includes(id));
    closeModal('modal-preset-sync');
    mason.fitDna = mBefore; if (!had) { mike.fitDna = (mike.fitDna || []).filter(id => !pre.ids.includes(id)); } saveData();
    ok('fitdna.preset_apply_to_others', open && listOk && applied && reopenShows && removed, `open:${open} list:${listOk} applied:${applied} reopenShowsApplied:${reopenShows} tapAgainRemoves:${removed}`);
  }
  // Settings "Brand Catalog — N brands" tells the truth (it said 71)
  {
    nav('settings'); await sleep(200);
    const lbl = [...document.querySelectorAll('#screen-settings .set-sub')].map(e => e.textContent).find(t => /brands/i.test(t)) || '';
    nav('brands'); await sleep(250);
    const names = [...document.querySelectorAll('#brand-list .brand-name')].map(e => e.textContent.trim().toLowerCase());
    const dups = names.filter((n, i) => names.indexOf(n) !== i);
    ok('settings.brand_count_true_no_duplicate_brands', parseInt(lbl, 10) === names.length && names.length > 0 && dups.length === 0, `label:"${lbl}" shown:${names.length} duplicates:${dups.join(',')}`);
    nav('home'); await sleep(150);
  }
  // Every kind of profile (me, partner, teen, baby, grandparent, dog, cat): no "undefined"/"NaN"/"null", no empty section titles, nothing off the edge
  {
    const bad = [];
    for (const who of [people.find(p => p.isSelf), P('Mike'), P('Mason'), P('Baby Noah'), P('Grandpa Lou'), P('Max'), P('Whiskers')]) {
      if (!who) { bad.push('missing'); continue; }
      currentPersonId = who.id; nav('profile'); await sleep(650);
      const root = document.getElementById('screen-profile'); const tx = root.innerText;
      if (/\bundefined\b|\bNaN\b|\bnull\b|\[object/.test(tx)) bad.push(who.name + ':' + (tx.match(/.{0,20}(undefined|NaN|null|\[object).{0,10}/) || [''])[0]);
      const wide = [...root.querySelectorAll('*')].filter(e => e.offsetParent !== null && e.getBoundingClientRect().right > innerWidth + 2 && !e.closest('[style*=overflow-x],[class*=scroll],[class*=chips]'));
      if (wide.length) bad.push(who.name + ':wide ' + (wide[0].id || wide[0].className));
      if (!new RegExp(who.name.split(' ')[0]).test(tx)) bad.push(who.name + ':name not shown');
    }
    ok('profile.every_type_clean', bad.length === 0, bad.join(' ; '));
    nav('home'); await sleep(150);
  }
  // Turning the phone sideways and back: one tab bar, still at the bottom, nothing wider than the screen, an open pop-up still fits
  {
    const fr = await openFrame(375, 812); const fw = fr.contentWindow, fd = fr.contentDocument; const out = [];
    try {
      fw.eval(`currentPersonId=${JSON.stringify(P('Mason').id)};nav('profile')`); await sleep(400);
      fw.eval(`openModal('modal-wish')`); await sleep(250);
      for (const [w, h] of [[812, 375], [375, 812], [568, 320], [320, 568]]) {
        fr.style.width = w + 'px'; fr.style.height = h + 'px'; await sleep(450);
        const bars = [...fd.querySelectorAll('.tab-bar')].filter(e => e.offsetParent !== null);
        const r = bars[0] && bars[0].getBoundingClientRect();
        const sheet = fd.querySelector('#modal-wish .modal-sheet').getBoundingClientRect();
        if (bars.length !== 1) out.push(`${w}x${h}: ${bars.length} tab bars`);
        else if (r.bottom > h + 1 || r.bottom < h - 90) out.push(`${w}x${h}: tab bar at ${Math.round(r.top)}-${Math.round(r.bottom)}`);
        if (fd.documentElement.scrollWidth > w + 1) out.push(`${w}x${h}: page ${fd.documentElement.scrollWidth} wide`);
        if (sheet.right > w + 1 || sheet.left < -1 || sheet.width < 200) out.push(`${w}x${h}: pop-up ${Math.round(sheet.left)}-${Math.round(sheet.right)}`);
      }
    } catch (e) { out.push('error ' + e.message); }
    fr.remove();
    ok('layout.rotate_back_and_forth', out.length === 0, out.join(' ; '));
  }

  // ---------- 2026-12-07 ----------
  const saveBtn = () => [...document.querySelectorAll('#screen-add button')].find(b => b.textContent.trim() === 'Save');
  // #76 A 60-letter name with no spaces in an alert wraps; the alert and its × stay on screen
  {
    const nm = 'A'.repeat(60); const tmp = { ...JSON.parse(JSON.stringify(P('Uncle Ray'))), id: 'plong' + Date.now(), name: nm, shirt: '', pants: '', shoes: '', hoodie: '', groupIds: [] };
    const _st = reminderSettings.stale; reminderSettings.stale = true; people.push(tmp); saveData(); localStorage.removeItem('SK_ALERTS_DISMISSED');
    nav('alerts'); await sleep(350);
    const item = [...document.querySelectorAll('#alerts-list .alert-item')].find(e => e.textContent.includes(nm.slice(0, 30)));
    const r = item && item.getBoundingClientRect(); const x = item && item.querySelector('.alert-dismiss').getBoundingClientRect();
    const sw = document.getElementById('screen-alerts').scrollWidth;
    ok('alerts.long_name_wraps_dismiss_on_screen', !!item && r.right <= innerWidth + 1 && x.right <= innerWidth + 1 && x.left >= 0 && x.width > 0 && sw <= innerWidth + 1,
      item ? `alert ${Math.round(r.left)}-${Math.round(r.right)} ×:${Math.round(x.left)}-${Math.round(x.right)} screen:${sw}` : 'alert not found: ' + document.getElementById('alerts-list').innerText.slice(0, 120));
    people.splice(people.indexOf(tmp), 1); reminderSettings.stale = _st; saveData(); nav('home'); await sleep(150);
  }
  // #77 The More menu has a visible × that closes it (like every other pop-up)
  {
    document.getElementById('tab-more')?.click(); await sleep(300);
    const m = document.getElementById('modal-more'); const opened = m.classList.contains('show');
    const x = [...m.querySelectorAll('.modal-x, button')].find(b => b.offsetParent !== null && /^(×|✕|Close)$/.test(b.textContent.trim()));
    const r = x && x.getBoundingClientRect();
    const onScreen = !!r && r.width >= 24 && r.height >= 24 && r.right <= innerWidth && r.top >= 0 && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === x;
    x?.click(); await sleep(250);
    ok('more_menu.visible_close_button', opened && onScreen && !m.classList.contains('show'), `opened:${opened} x:${!!x} onScreen:${onScreen} closed:${!m.classList.contains('show')}`);
    closeModal('modal-more');
  }
  // #78 Self profile set up with an age: Edit shows the age (not an invented birthday); Save keeps it; typing a real birthday replaces it
  {
    const me = people.find(p => p.isSelf); const keep = { birthday: me.birthday, bdayApprox: me.bdayApprox }; const out = [];
    if (!me.bdayApprox) out.push('setup age not approximate');
    editingPersonId = me.id; nav('add'); await sleep(350);
    const ageRow = document.getElementById('age-row'), bdRow = document.getElementById('bday-row');
    const ageShown = ageRow.offsetParent !== null && document.getElementById('add-age').value === String(ageYears(me.birthday));
    const bdShown = document.getElementById('add-bday').value;
    if (!ageShown) out.push(`age box shown:${ageRow.offsetParent !== null} value:"${document.getElementById('add-age').value}"`);
    if (bdShown) out.push('birthday box shows ' + bdShown);
    if (bdRow.offsetParent === null) out.push('no way to enter a real birthday');
    saveBtn()?.click(); await sleep(450);
    const me2 = people.find(p => p.isSelf);
    if (me2.birthday !== keep.birthday || !me2.bdayApprox) out.push(`save changed it: ${me2.birthday} approx:${me2.bdayApprox}`);
    editingPersonId = me.id; nav('add'); await sleep(350);
    setv('add-bday', '1988-05-05'); saveBtn()?.click(); await sleep(450);
    const me3 = people.find(p => p.isSelf);
    if (me3.birthday !== '1988-05-05' || me3.bdayApprox) out.push(`real birthday not taken: ${me3.birthday} approx:${me3.bdayApprox}`);
    editingPersonId = me.id; nav('add'); await sleep(350);
    if (document.getElementById('add-bday').value !== '1988-05-05' || document.getElementById('age-row').offsetParent !== null) out.push('real birthday not shown on next Edit');
    nav('home'); await sleep(150);
    Object.assign(people.find(p => p.isSelf), keep); saveData();
    ok('edit.self_age_not_invented_birthday', out.length === 0, out.join(' ; '));
  }
  // Scan Tag: never shows a made-up "scan" (random product, "Matches saved size"); its button does something real
  {
    currentPersonId = P('Mason').id; nav('scan'); await sleep(300);
    const scr = document.getElementById('screen-scan');
    const btns = [...scr.querySelectorAll('button')].filter(b => b.offsetParent !== null && !b.classList.contains('nav-back'));
    for (const b of btns) { b.click(); await sleep(250); }
    const txt = scr.innerText;
    const fake = /simulate|SCANNED|Matches saved size|Check against saved sizes/i.test(txt);
    const anyOpen = !!document.querySelector('.modal-overlay.show');
    document.querySelectorAll('.modal-overlay.show').forEach(m => closeModal(m.id));
    ok('scan.no_made_up_results', !fake && btns.length > 0 && anyOpen, `fake:${fake} buttons:${btns.map(b => b.textContent.trim()).join('/')} opened:${anyOpen}`);
    nav('home'); await sleep(150);
  }
  // Keyboard-only: rows you tap (More menu, Settings, Home cards, alerts ×) can be reached with Tab and opened with Enter
  {
    const out = [];
    const notFocusable = root => [...root.querySelectorAll('[onclick]')].filter(e => e.offsetParent !== null && !/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && !e.classList.contains('modal-overlay') && !/^\s*event\.stopPropagation\(\);?\s*$/.test(e.getAttribute('onclick')) && !(e.tabIndex >= 0));
    nav('home'); await sleep(250); let nf = notFocusable(document.getElementById('screen-home')); if (nf.length) out.push(`home:${nf.length} e.g. ${nf[0].className || nf[0].tagName}`);
    nav('settings'); await sleep(250); nf = notFocusable(document.getElementById('screen-settings')); if (nf.length) out.push(`settings:${nf.length} e.g. ${(nf[0].textContent || '').trim().slice(0, 20)}`);
    nav('alerts'); await sleep(250); nf = notFocusable(document.getElementById('screen-alerts')); if (nf.length) out.push(`alerts:${nf.length}`);
    nav('home'); await sleep(150); openModal('modal-more'); await sleep(250);
    nf = notFocusable(document.getElementById('modal-more')); if (nf.length) out.push(`more:${nf.length}`);
    const row = [...document.querySelectorAll('#modal-more .set-row')].find(r => /Groups/.test(r.textContent));
    row?.focus(); row?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await sleep(350);
    if (currentScreen !== 'groups') out.push('Enter on "Groups" row did nothing (screen ' + currentScreen + ')');
    closeModal('modal-more'); nav('home'); await sleep(150);
    ok('keyboard.rows_reachable_and_enter_opens', out.length === 0, out.join(' ; '));
  }
  // Keyboard: opening a pop-up moves focus into it; closing it puts focus back where you were
  {
    nav('groups'); await sleep(250);
    const opener = [...document.querySelectorAll('#screen-groups button, #screen-groups [onclick]')].find(b => /openModal\('modal-add-group'\)|openNewGroup|New/.test((b.getAttribute('onclick') || '') + b.textContent) && b.offsetParent !== null);
    opener?.focus(); opener?.click(); await sleep(300);
    const m = document.getElementById('modal-add-group');
    const inside = m.classList.contains('show') && m.contains(document.activeElement);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(250);
    const back = !m.classList.contains('show') && !m.contains(document.activeElement) && (document.activeElement === opener);
    ok('keyboard.focus_into_popup_and_back', !!opener && inside && back, `opener:${!!opener} focusInside:${inside} focusBack:${back} active:${document.activeElement && (document.activeElement.id || document.activeElement.className || document.activeElement.tagName)}`);
    nav('home'); await sleep(150);
  }
  // Size Converter: Enter/Go keeps the answer on screen, nothing breaks, pop-up stays open
  {
    openModal('modal-converter'); await sleep(200);
    setv('conv-type', 'tops'); setv('conv-input', 'M'); runConverter(); await sleep(100);
    const inp = document.getElementById('conv-input'); inp.focus();
    const e1 = errs.length; inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await sleep(200);
    const res = document.getElementById('conv-result').innerText;
    const open = document.getElementById('modal-converter').classList.contains('show');
    ok('converter.enter_keeps_answer', open && /40\/42/.test(res) && errs.length === e1, `open:${open} result:"${res.slice(0, 60)}"`);
    closeModal('modal-converter');
  }
  // Vault with 55 hidden people: all listed in the Vault, fast, and never shown on Home, Who wears?, Gift mode, Family,
  // Shopping list, Alerts, a group's page or the Copy Sizes To list
  {
    const g = { id: 'gvault' + Date.now(), name: 'Vault Test Group', emoji: '🔒' }; groups.push(g);
    const tpl = JSON.parse(JSON.stringify(P('Uncle Ray'))); const added = [];
    for (let i = 0; i < 55; i++) added.push({ ...JSON.parse(JSON.stringify(tpl)), id: 'pv' + i + 'x' + Date.now(), name: 'Secret Agent ' + i, shirt: 'XXS Vault', rel: i % 3 ? 'Other' : 'Kid', birthday: dateStr(new Date(Date.now() + 2 * 864e5)).replace(/^\d{4}/, '2015'), bdayApprox: false, vault: true, groupIds: i < 3 ? [g.id] : [], growth: [] });
    added[0].groupIds = [g.id]; people.push(...added);
    const pub = P('Uncle Ray'); pub.groupIds = [...(pub.groupIds || []), g.id]; saveData();
    const out = [];
    const t0 = performance.now(); nav('vault'); await sleep(50); const ms = performance.now() - t0; await sleep(250);
    const cards = [...document.querySelectorAll('#vault-list .card')].filter(c => /Secret Agent/.test(c.textContent)).length;
    if (cards !== 55) out.push('vault shows ' + cards + '/55');
    if (ms > 400) out.push('vault took ' + Math.round(ms) + ' ms');
    const leak = (where, root) => { if (root && /Secret Agent/.test(root.innerText)) out.push('shown in ' + where); };
    nav('home'); await sleep(300); leak('Home', document.getElementById('screen-home'));
    nav('size-search'); await sleep(200); runSizeSearch('XXS Vault'); await sleep(200); leak('Who wears?', document.getElementById('screen-size-search'));
    nav('gift-list'); await sleep(250); leak('Gift mode', document.getElementById('screen-gift-list'));
    nav('family'); await sleep(250); leak('Family', document.getElementById('screen-family'));
    nav('shopping-list'); await sleep(250); leak('Shopping list', document.getElementById('screen-shopping-list'));
    localStorage.removeItem('SK_ALERTS_DISMISSED'); nav('alerts'); await sleep(250); leak('Alerts', document.getElementById('screen-alerts'));
    currentGroupId = g.id; nav('group-detail'); await sleep(300); leak('group page', document.getElementById('screen-group-detail'));
    nav('groups'); await sleep(250);
    const gc = [...document.querySelectorAll('#groups-list .card')].find(c => c.textContent.includes('Vault Test Group'));
    if (gc && !/\b1 member\b/.test(gc.textContent)) out.push('group count: ' + (gc.textContent.match(/\d+ members?/) || [''])[0]);
    currentPersonId = pub.id; nav('profile'); await sleep(300); openCopySizesModal(); await sleep(250); leak('Copy Sizes To', document.getElementById('modal-copy-sizes') || document.getElementById('copy-sizes-list'));
    document.querySelectorAll('.modal-overlay.show').forEach(m => closeModal(m.id));
    // tidy up
    for (const a of added) people.splice(people.indexOf(a), 1);
    pub.groupIds = pub.groupIds.filter(x => x !== g.id); groups.splice(groups.indexOf(g), 1); saveData(); nav('home'); await sleep(150);
    ok('vault.fifty_five_hidden_stay_hidden', out.length === 0, out.join(' ; '));
  }

  // ---------- 2026-12-08 ----------
  // #82 The "Your data never leaves this device" note on Home: shows for a new user with nobody added, × hides it, and it
  // stays hidden after the app is reopened (it came back every time while you had no people)
  {
    const out = [];
    const keep = people.slice(); const keepDis = localStorage.getItem('SK_TRUST_DISMISSED');
    try {
      const tb = document.getElementById('trust-bar');
      const styleDisplays = ((tb && tb.getAttribute('style')) || '').match(/display\s*:/g) || [];
      if (styleDisplays.length > 1) out.push('note style sets display ' + styleDisplays.length + ' times');
      people.length = 0; localStorage.removeItem('SK_TRUST_DISMISSED'); nav('home'); renderHome(); await sleep(250);
      const shown = vis(tb) && getComputedStyle(tb).display !== 'none';
      if (!shown) out.push('note not shown to a brand-new user');
      const x = tb && [...tb.querySelectorAll('[onclick]')].find(e => /SK_TRUST_DISMISSED/.test(e.getAttribute('onclick')));
      if (!x) out.push('no × on the note');
      else {
        if (!(x.tabIndex >= 0) || !/[a-z]/i.test(x.getAttribute('aria-label') || x.title || '')) out.push('× has no keyboard stop / label');
        x.click(); await sleep(150);
        if (vis(tb) && getComputedStyle(tb).display !== 'none') out.push('× did not hide it');
        if (localStorage.getItem('SK_TRUST_DISMISSED') !== '1') out.push('dismissal not saved');
        // "reopen the app": render Home again from scratch, then go away and back
        renderHome(); nav('settings'); await sleep(150); nav('home'); await sleep(250);
        if (vis(tb) && getComputedStyle(tb).display !== 'none') out.push('note came back after going away and back');
        // really reopen the app (a fresh copy of the page) with nobody saved and the note dismissed
        const saved = localStorage.getItem('sizekeeper_v1');
        try {
          localStorage.setItem('sizekeeper_v1', JSON.stringify({ ...JSON.parse(saved || '{}'), people: [], groups: [] }));
          const fr = await openFrame(375, 812);
          try {
            const ftb = fr.contentDocument.getElementById('trust-bar');
            const fscreen = fr.contentWindow.eval('currentScreen');
            if (fscreen === 'home' && ftb && fr.contentWindow.getComputedStyle(ftb).display !== 'none') out.push('note came back after reopening the app');
            if (fscreen !== 'home') out.push('reopened app is on ' + fscreen);
          } finally { fr.remove(); }
        } finally { if (saved === null) localStorage.removeItem('sizekeeper_v1'); else localStorage.setItem('sizekeeper_v1', saved); }
      }
    } catch (e) { out.push('error ' + e.message); }
    people.length = 0; people.push(...keep);
    if (keepDis === null) localStorage.removeItem('SK_TRUST_DISMISSED'); else localStorage.setItem('SK_TRUST_DISMISSED', keepDis);
    nav('home'); renderHome(); await sleep(150);
    const stillHidden = !vis(document.getElementById('trust-bar'));
    ok('home.privacy_note_dismiss_sticks', out.length === 0 && stillHidden, out.join(' ; ') + (stillHidden ? '' : ' ; note shown while people exist'));
  }

  // Screen readers: every visible button / tappable icon on the main screens has a name with words in it
  // (an icon-only "+", "×", "✏️" or an empty SVG button is read as nothing or "times")
  {
    const out = [];
    const nameOf = e => (e.getAttribute('aria-label') || e.getAttribute('title') || e.innerText || e.value || '').trim();
    const unnamed = root => [...root.querySelectorAll('button, [role=button], [role=switch], .tab')].filter(e => e.offsetParent !== null && !e.closest('[aria-hidden=true]') && !/\p{L}{2,}/u.test(nameOf(e)));
    const describe = e => (e.className || e.tagName) + '[' + (e.getAttribute('onclick') || '').slice(0, 30) + '|' + (e.innerText || '').trim().slice(0, 4) + ']';
    const visit = async (label, fn, rootId) => { fn(); await sleep(450); const root = document.getElementById(rootId); const u = root ? unnamed(root) : []; if (u.length) out.push(`${label}:${u.length} e.g. ${describe(u[0])}`); };
    await visit('home', () => nav('home'), 'screen-home');
    await visit('profile', () => { currentPersonId = P('Mason').id; nav('profile'); }, 'screen-profile');
    await visit('gift', () => { currentPersonId = P('Olivia').id; nav('gift-detail'); }, 'screen-gift-detail');
    await visit('family', () => nav('family'), 'screen-family');
    await visit('groups', () => nav('groups'), 'screen-groups');
    await visit('settings', () => nav('settings'), 'screen-settings');
    await visit('add', () => { editingPersonId = null; nav('add'); }, 'screen-add');
    await visit('alerts', () => nav('alerts'), 'screen-alerts');
    nav('home'); await sleep(150);
    const tabs = unnamed(document.querySelector('.tab-bar')); if (tabs.length) out.push('tabs:' + tabs.length);
    ok('a11y.every_button_has_a_name', out.length === 0, out.join(' ; '));
  }

  // Keyboard-only on the profile, Gift view, Family and inside the Add form: every tappable thing gets a Tab stop,
  // Enter on "Edit" opens the form, Enter on a relationship chip picks it
  {
    const out = [];
    const notFocusable = root => [...root.querySelectorAll('[onclick]')].filter(e => e.offsetParent !== null && !/^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL)$/.test(e.tagName) && !e.classList.contains('modal-overlay') && !/^\s*event\.stopPropagation\(\);?\s*$/.test(e.getAttribute('onclick')) && !(e.tabIndex >= 0));
    const scan = async (label, fn, rootId) => { fn(); await sleep(450); const nf = notFocusable(document.getElementById(rootId)); if (nf.length) out.push(`${label}:${nf.length} e.g. ${(nf[0].className || nf[0].tagName)}/${(nf[0].textContent || '').trim().slice(0, 16)}`); };
    await scan('profile', () => { currentPersonId = P('Liam').id; nav('profile'); }, 'screen-profile');
    await scan('dog profile', () => { currentPersonId = P('Max').id; nav('profile'); }, 'screen-profile');
    await scan('gift', () => { currentPersonId = P('Olivia').id; nav('gift-detail'); }, 'screen-gift-detail');
    await scan('family', () => nav('family'), 'screen-family');
    await scan('add', () => { editingPersonId = null; nav('add'); }, 'screen-add');
    const chip = [...document.querySelectorAll('#screen-add .rel-btn')].find(b => /Sibling/.test(b.textContent));
    chip?.focus(); chip?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await sleep(150);
    if (!chip || !/\bon\b|active|sel/.test(chip.className)) out.push('Enter on "Sibling" chip did not pick it (' + (chip && chip.className) + ')');
    currentPersonId = P('Liam').id; nav('profile'); await sleep(450);
    const edit = [...document.querySelectorAll('#screen-profile [onclick]')].find(e => /editPerson|nav\('add'\)|editingPersonId/.test(e.getAttribute('onclick')) && e.offsetParent !== null);
    if (!edit) out.push('no Edit on profile');
    else {
      edit.focus();
      if (/^(BUTTON|A)$/.test(edit.tagName)) edit.click(); else edit.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      await sleep(400);
      if (currentScreen !== 'add' || document.getElementById('add-name').value !== 'Liam') out.push('Enter on Edit: screen ' + currentScreen + ' name "' + document.getElementById('add-name').value + '"');
    }
    editingPersonId = null; nav('home'); await sleep(150);
    ok('keyboard.profile_gift_family_add_reachable', out.length === 0, out.join(' ; '));
  }

  // Birthday alert dismissed with × this year comes back next year (and stays gone for the rest of this year)
  {
    const out = []; const RD = window.Date; const keepDis = localStorage.getItem('SK_ALERTS_DISMISSED');
    const who = P('Uncle Ray'); const keepB = who.birthday, keepA = who.bdayApprox; const keepRS = { ...reminderSettings };
    try {
      reminderSettings.bday = true; reminderSettings.bdayDays = Math.max(7, reminderSettings.bdayDays || 0);
      localStorage.removeItem('SK_ALERTS_DISMISSED');
      const soon = new RD(RD.now() + 5 * 864e5); who.birthday = '1980-' + String(soon.getMonth() + 1).padStart(2, '0') + '-' + String(soon.getDate()).padStart(2, '0'); who.bdayApprox = false; saveData();
      nav('alerts'); await sleep(300);
      const idx = (window._alertList || []).findIndex(a => /Uncle Ray's birthday/.test(a.title));
      if (idx < 0) out.push('no birthday alert this year');
      else {
        skDismissAlert(idx); await sleep(200);
        if (skCollectAlerts().some(a => /Uncle Ray's birthday/.test(a.title))) out.push('× did not hide it');
        const shift = 365 * 864e5;
        class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + shift); } static now() { return RD.now() + shift; } }
        window.Date = FD;
        let back = false; try { back = skCollectAlerts().some(a => /Uncle Ray's birthday/.test(a.title)); } finally { window.Date = RD; }
        if (!back) out.push('did not come back next year');
        if (skCollectAlerts().some(a => /Uncle Ray's birthday/.test(a.title))) out.push('came back this year');
      }
    } catch (e) { window.Date = RD; out.push('error ' + e.message); }
    who.birthday = keepB; who.bdayApprox = keepA; Object.assign(reminderSettings, keepRS); saveData();
    if (keepDis === null) localStorage.removeItem('SK_ALERTS_DISMISSED'); else localStorage.setItem('SK_ALERTS_DISMISSED', keepDis);
    nav('home'); await sleep(150);
    ok('alerts.birthday_dismiss_returns_next_year', out.length === 0, out.join(' ; '));
  }

  // "X has no sizes saved": × hides it; adding sizes clears it; if the sizes are later removed again, the alert comes back
  {
    const out = []; const keepDis = localStorage.getItem('SK_ALERTS_DISMISSED');
    const has = () => skCollectAlerts().some(a => /Stale Sam has no sizes/.test(a.title));
    const added = await add({ name: 'Stale Sam', rel: 'Other', f: {} });
    const sam = P('Stale Sam'); const keepRS = { ...reminderSettings };
    try {
      reminderSettings.stale = true;
      if (!sam) out.push('could not add Stale Sam (' + added.toast + ')');
      else {
        localStorage.removeItem('SK_ALERTS_DISMISSED');
        nav('alerts'); await sleep(300);
        const idx = (window._alertList || []).findIndex(a => /Stale Sam has no sizes/.test(a.title));
        if (idx < 0) out.push('no "no sizes" alert at first');
        else { skDismissAlert(idx); await sleep(150); if (has()) out.push('× did not hide it'); }
        // add a shirt size through Edit, then remove it again through Edit
        editingPersonId = sam.id; nav('add'); await sleep(350); setv('add-shirt', 'M');
        [...document.querySelectorAll('#screen-add button')].find(b => b.textContent.trim() === 'Save')?.click(); await sleep(450);
        if (P('Stale Sam').shirt !== 'M') out.push('shirt not saved: ' + P('Stale Sam').shirt);
        if (has()) out.push('alert shown while sizes exist');
        nav('alerts'); await sleep(250);
        editingPersonId = sam.id; nav('add'); await sleep(350); setv('add-shirt', '');
        [...document.querySelectorAll('#screen-add button')].find(b => b.textContent.trim() === 'Save')?.click(); await sleep(450);
        if (P('Stale Sam').shirt) out.push('shirt not cleared: ' + P('Stale Sam').shirt);
        if (!has()) out.push('alert did not come back after sizes were removed again');
        nav('home'); await sleep(250);
        const bell = (document.getElementById('bell-badge'));
        if (bell && bell.offsetParent !== null && String(skCollectAlerts().length) !== bell.textContent.trim()) out.push('bell ' + bell.textContent.trim() + ' vs ' + skCollectAlerts().length);
      }
    } catch (e) { out.push('error ' + e.message); }
    Object.assign(reminderSettings, keepRS);
    if (P('Stale Sam')) { people.splice(people.indexOf(P('Stale Sam')), 1); } saveData();
    if (keepDis === null) localStorage.removeItem('SK_ALERTS_DISMISSED'); else localStorage.setItem('SK_ALERTS_DISMISSED', keepDis);
    editingPersonId = null; nav('home'); await sleep(150);
    ok('alerts.no_sizes_returns_after_sizes_removed', out.length === 0, out.join(' ; '));
  }

  // Wishlist "📷 Capture": camera turns OFF however the pop-up is closed (Done, Escape, tap outside, or closed before the camera
  // finished starting), a blocked camera gets a clear message, nonsense prices are refused, code typed in never runs
  {
    const out = []; const md = navigator.mediaDevices; const keepGUM = md && md.getUserMedia;
    const fakeStream = () => { const c = document.createElement('canvas'); c.width = 64; c.height = 40; c.getContext('2d').fillRect(0, 0, 64, 40); return c.captureStream(5); };
    const live = s => s.getTracks().some(t => t.readyState === 'live');
    const olivia = P('Olivia'); const wlBefore = (olivia.wishlist || []).length;
    try {
      currentPersonId = olivia.id; nav('gift-detail'); await sleep(400);
      const capBtn = [...document.querySelectorAll('#screen-gift-detail [onclick]')].find(e => /openBarcodeScanner/.test(e.getAttribute('onclick')) && e.offsetParent !== null);
      if (!capBtn) out.push('no Capture button on Gift view');
      const m = document.getElementById('modal-barcode');
      for (const how of ['Done', 'Escape', 'outside']) {
        let s = null; md.getUserMedia = async () => (s = fakeStream());
        openBarcodeScanner(); await sleep(400);
        if (!m.classList.contains('show')) { out.push(how + ': pop-up did not open'); continue; }
        if (!s || !live(s)) { out.push(how + ': camera never started'); continue; }
        if (how === 'Done') [...m.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click();
        else if (how === 'Escape') document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        else m.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await sleep(250);
        if (m.classList.contains('show')) out.push(how + ': still open');
        if (live(s)) out.push(how + ': camera still ON after closing');
      }
      // closed while the camera is still starting
      { let s = null; md.getUserMedia = () => new Promise(r => setTimeout(() => r(s = fakeStream()), 300));
        openBarcodeScanner(); await sleep(60); closeBarcodeScanner(); await sleep(500);
        if (s && live(s)) out.push('closed while starting: camera turned on anyway'); }
      // blocked camera
      md.getUserMedia = async () => { throw new DOMException('denied', 'NotAllowedError'); };
      openBarcodeScanner(); await sleep(300);
      if (!/blocked|allow/i.test(document.getElementById('barcode-status').textContent)) out.push('blocked camera message: ' + document.getElementById('barcode-status').textContent);
      // nonsense price refused; code in the name shown as text
      setv('barcode-manual', 'Lego set'); setv('barcode-price', 'abc'); addBarcodeItem(); await sleep(150);
      if ((olivia.wishlist || []).length !== wlBefore) out.push('price "abc" accepted');
      window.__capPwn = 0;
      setv('barcode-manual', '<img src=x onerror="window.__capPwn=1">'); setv('barcode-price', '$20'); addBarcodeItem(); await sleep(150);
      closeBarcodeScanner(); await sleep(200); renderGiftDetail(); await sleep(300);
      if ((olivia.wishlist || []).length !== wlBefore + 1) out.push('good item not added (' + ((olivia.wishlist || []).length - wlBefore) + ')');
      if (window.__capPwn) out.push('code in the item name ran');
      if (!/src=x onerror/.test(document.getElementById('screen-gift-detail').innerText)) out.push('item name not shown as text');
    } catch (e) { out.push('error ' + e.message); }
    if (md) md.getUserMedia = keepGUM;
    olivia.wishlist = (olivia.wishlist || []).slice(0, wlBefore); saveData();
    document.querySelectorAll('.modal-overlay.show').forEach(x => closeModal(x.id));
    nav('home'); await sleep(150);
    ok('wishlist.capture_camera_off_and_input_checked', out.length === 0, out.join(' ; '));
  }

  // Emoji / right-to-left text in group names, wishlist, gift notes and stores shows exactly as typed and survives a reload
  {
    const out = []; const g = { id: 'grtl' + Date.now(), name: 'عائلة 👨‍👩‍👧', emoji: '🌙' };
    const olivia = P('Olivia'); const keepW = JSON.parse(JSON.stringify(olivia.wishlist || []));
    try {
      groups.push(g); olivia.wishlist = [...(olivia.wishlist || []), { item: 'דובי 🧸 teddy', store: 'متجر الألعاب', price: '₪40', done: false }];
      saveData(); loadData();
      const og = groups.find(x => x.id === g.id), ow = (P('Olivia').wishlist || []).find(w => /teddy/.test(w.item));
      if (!og || og.name !== g.name) out.push('group name changed on reload: ' + (og && og.name));
      if (!ow || ow.item !== 'דובי 🧸 teddy' || ow.store !== 'متجر الألعاب') out.push('wishlist item changed: ' + JSON.stringify(ow));
      nav('groups'); await sleep(300);
      if (!document.getElementById('screen-groups').innerText.includes('عائلة 👨‍👩‍👧')) out.push('group name not shown');
      currentPersonId = P('Olivia').id; nav('gift-detail'); await sleep(400);
      const gt = document.getElementById('screen-gift-detail').innerText;
      if (!gt.includes('דובי 🧸 teddy')) out.push('wishlist item not shown');
      const wide = [...document.querySelectorAll('#screen-gift-detail *, #screen-groups *')].filter(e => e.offsetParent !== null && e.getBoundingClientRect().right > innerWidth + 2 && !e.closest('[style*=overflow-x],[class*=scroll],[class*=chips]'));
      if (wide.length) out.push('wider than the screen: ' + (wide[0].className || wide[0].tagName));
    } catch (e) { out.push('error ' + e.message); }
    const gi = groups.findIndex(x => x.id === g.id); if (gi >= 0) groups.splice(gi, 1);
    P('Olivia').wishlist = keepW; saveData(); nav('home'); await sleep(150);
    ok('i18n.rtl_emoji_groups_wishlist_roundtrip', out.length === 0, out.join(' ; '));
  }

  // ---------- 2026-12-09 ----------
  // Screen readers + keyboard on the screens not scanned yet (Shop Mode, What Size?, Brand Catalog, History, Fit memory,
  // Reminders, Vault, Who wears?, Shopping list, a group page) and inside every pop-up
  {
    const outN = [], outK = [];
    const nameOf = e => (e.getAttribute('aria-label') || e.getAttribute('title') || e.innerText || e.value || '').trim();
    // a name needs at least two letters somewhere ("H&M" is fine; "×", "+", "⭐", "🔥" alone are not)
    const unnamed = root => [...root.querySelectorAll('button, [role=button], [role=switch], .tab, .toggle')].filter(e => e.offsetParent !== null && !e.closest('[aria-hidden=true]') && (nameOf(e).match(/\p{L}/gu) || []).length < 2);
    const notFocusable = root => [...root.querySelectorAll('[onclick]')].filter(e => e.offsetParent !== null && !/^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL)$/.test(e.tagName) && !e.classList.contains('modal-overlay') && !/^\s*event\.stopPropagation\(\);?\s*$/.test(e.getAttribute('onclick')) && !(e.tabIndex >= 0));
    const describe = e => (String(e.className || e.tagName).split(' ')[0]) + '[' + (e.getAttribute('onclick') || '').slice(0, 14) + ']';
    const g0 = groups[0];
    const screens = [
      ['shop', () => { currentPersonId = P('Mason').id; nav('shop'); }],
      ['what-size', () => { currentPersonId = P('Mason').id; nav('what-size'); }],
      ['brands', () => nav('brands')], ['history', () => nav('history')], ['memory', () => nav('memory')],
      ['reminder-settings', () => nav('reminder-settings')], ['vault', () => nav('vault')], ['size-search', () => nav('size-search')],
      ['shopping-list', () => nav('shopping-list')], ['group-detail', () => { currentGroupId = g0 && g0.id; nav('group-detail'); }],
    ];
    for (const [id, fn] of screens) {
      try { fn(); await sleep(450); } catch (e) { outN.push(id + ' error ' + e.message); continue; }
      const root = document.getElementById('screen-' + id); if (!root) { outN.push(id + ': no screen'); continue; }
      const u = unnamed(root); if (u.length) outN.push(`${id}:${u.length} e.g. ${describe(u[0])}`);
      const nf = notFocusable(root); if (nf.length) outK.push(`${id}:${nf.length} e.g. ${describe(nf[0])}`);
    }
    // switches say on/off, and keep saying it after a flip
    nav('reminder-settings'); await sleep(300);
    const sw = document.getElementById('rem-seasonal');
    const st = () => sw && sw.getAttribute('role') === 'switch' && sw.getAttribute('aria-checked') === String(sw.classList.contains('on'));
    const a = st(); sw && toggleSetting('rem-seasonal'); await sleep(50); const b = st(); sw && toggleSetting('rem-seasonal'); await sleep(50);
    if (!a || !b) outN.push('Seasonal switch on/off not announced (' + (sw && sw.getAttribute('aria-checked')) + ')');
    nav('home'); await sleep(200); currentPersonId = P('Mason').id;
    for (const m of document.querySelectorAll('.modal-overlay')) {
      if (m.id === 'modal-barcode') continue;
      openModal(m.id); await sleep(120);
      const u = unnamed(m); if (u.length) outN.push(`${m.id}:${u.length} e.g. ${describe(u[0])}`);
      const nf = notFocusable(m); if (nf.length) outK.push(`${m.id}:${nf.length} e.g. ${describe(nf[0])}`);
      if (m.id === 'modal-confirm') closeConfirm(false); else closeModal(m.id); await sleep(60);
    }
    nav('home'); await sleep(150);
    ok('a11y.more_screens_and_popups_named', outN.length === 0, outN.join(' ; '));
    ok('keyboard.more_screens_and_popups_reachable', outK.length === 0, outK.join(' ; '));
  }

  // Growth tracking across many years: a kid with 22 entries logged out of order — newest sets the current sizes,
  // list is newest-first with real dates, the chart has no NaN and its date labels don't sit on top of each other
  {
    const out = []; const liam = P('Liam'); const keep = JSON.parse(JSON.stringify({ growth: liam.growth || [], shirt: liam.shirt, pants: liam.pants, shoes: liam.shoes }));
    try {
      currentPersonId = liam.id; nav('profile'); await sleep(300);
      const dates = []; for (let y = 2018; y <= 2026; y++) for (const m of ['02-10', '06-15', '10-20']) dates.push(`${y}-${m}`);
      const td = todayStr(); const use = dates.filter(d => d <= td).slice(-22);
      const order = use.map((d, i) => [d, (i * 7) % use.length]).sort((a, b) => a[1] - b[1]).map(x => x[0]); // shuffled
      liam.growth = [];
      for (const d of order) { const i = use.indexOf(d); initGrowthModal(); await sleep(20); setv('gr-shirt', String(4 + Math.floor(i / 3))); setv('gr-shoes', (8 + i * 0.5) + 'C'); setv('gr-date', d); saveGrowthEntry(); await sleep(20); }
      const newest = use[use.length - 1]; const ni = use.length - 1;
      if (liam.growth.length !== use.length) out.push('entries ' + liam.growth.length + '/' + use.length);
      if (liam.shirt !== String(4 + Math.floor(ni / 3))) out.push('current shirt ' + liam.shirt + ' (newest says ' + (4 + Math.floor(ni / 3)) + ')');
      if (liam.growth[0].date !== newest) out.push('not newest-first in data: ' + liam.growth[0].date);
      const t = performance.now(); renderProfile(); const ms = performance.now() - t; await sleep(300);
      if (ms > 200) out.push('profile render ' + Math.round(ms) + ' ms');
      const rows = [...document.querySelectorAll('#pf-growth .growth-date')].map(e => e.textContent.trim());
      if (rows.length !== use.length) out.push('rows shown ' + rows.length);
      const fmt = d => parseLocalDate(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      if (rows[0] !== fmt(newest) || rows[rows.length - 1] !== fmt(use[0])) out.push('order ' + rows[0] + ' … ' + rows[rows.length - 1]);
      const svg = document.querySelector('#pf-growth svg');
      if (!svg) out.push('no chart'); else {
        if (/NaN|undefined|Infinity/.test(svg.outerHTML)) out.push('chart has NaN/undefined');
        const lbl = [...svg.querySelectorAll('text')].map(e => e.getBoundingClientRect()).filter(r => r.width > 0).sort((a, b) => a.left - b.left);
        for (let i = 1; i < lbl.length; i++) if (lbl[i].left < lbl[i - 1].right - 0.5) { out.push(`chart date labels overlap (${i - 1}/${i} of ${lbl.length})`); break; }
        const r = svg.getBoundingClientRect(); if (r.right > innerWidth + 2) out.push('chart wider than screen');
      }
      saveData(); loadData(); if ((P('Liam').growth || []).length !== use.length) out.push('not all entries survived reload');
    } catch (e) { out.push('error ' + e.message); }
    const L = P('Liam'); Object.assign(L, keep); saveData(); nav('home'); await sleep(150);
    ok('growth.many_years_22_entries', out.length === 0, out.join(' ; '));
  }

  // Importing a backup while Home is filtered by a group or a search is typed: the people just imported are visible
  // (it looked like the import did nothing, like #35)
  {
    const out = []; const before = people.map(p => p.id); const g = groups[0];
    try {
      nav('home'); await sleep(200);
      activeGroupFilter = g && g.id; const s = document.getElementById('home-search'); s.value = 'Mason'; renderHome(); await sleep(150);
      await _doImport({ people: [{ id: 'imp_fil_1', name: 'Imported Ivy', rel: 'Kid', shirt: '6' }, { id: 'imp_fil_2', name: 'Imported Ike', rel: 'Kid', shirt: '7' }], groups: [] }); await sleep(400);
      const txt = document.getElementById('people-list').innerText;
      if (!/Imported Ivy/.test(txt) || !/Imported Ike/.test(txt)) out.push('imported people hidden on Home (filter:' + activeGroupFilter + ' search:"' + s.value + '")');
      if (!/Imported 2/.test(toastText())) out.push('toast: ' + toastText());
    } catch (e) { out.push('error ' + e.message); }
    people = people.filter(p => before.includes(p.id)); activeGroupFilter = null; const s = document.getElementById('home-search'); if (s) s.value = '';
    saveData(); renderHome(); await sleep(150);
    ok('import.visible_with_filter_or_search_on', out.length === 0, out.join(' ; '));
  }

  // A backup whose groups are missing their name or emoji (older version / hand-edited) never shows "undefined",
  // "null" or "[object Object]" on Home chips, person tags, Groups, a group page, profile or Copy Sizes To
  {
    const out = []; const before = people.map(p => p.id); const gBefore = groups.map(g => g.id);
    try {
      await _doImport({ people: [{ id: 'imp_g_1', name: 'Gina Group', rel: 'Other', shirt: 'M', groupIds: ['oldg1', 'oldg2', 'oldg3'] }],
        groups: [{ id: 'oldg1' }, { id: 'oldg2', name: 42, emoji: null }, { id: 'oldg3', name: { x: 1 }, emoji: ['🎄'] }] }); await sleep(300);
      const bad = /undefined|null|\[object|NaN/;
      const look = async (label, fn, rootSel) => { fn(); await sleep(350); const t = (document.querySelector(rootSel) || {}).innerText || ''; const m = t.match(/.{0,20}(undefined|null|\[object|NaN).{0,10}/); if (m) out.push(label + ': "' + m[0].replace(/\s+/g, ' ') + '"'); };
      await look('home', () => nav('home'), '#screen-home');
      await look('groups', () => nav('groups'), '#screen-groups');
      await look('group page', () => { currentGroupId = 'oldg1'; nav('group-detail'); }, '#screen-group-detail');
      await look('profile', () => { currentPersonId = 'imp_g_1'; nav('profile'); }, '#screen-profile');
      await look('gift', () => { currentPersonId = 'imp_g_1'; nav('gift-detail'); }, '#screen-gift-detail');
      await look('add/edit', () => { editingPersonId = 'imp_g_1'; nav('add'); }, '#screen-add');
      const ng = groups.filter(g => /^oldg/.test(g.id));
      if (ng.some(g => typeof g.name !== 'string' || !g.name.trim() || typeof g.emoji !== 'string')) out.push('stored groups not repaired: ' + JSON.stringify(ng).slice(0, 120));
    } catch (e) { out.push('error ' + e.message); }
    editingPersonId = null;
    people = people.filter(p => before.includes(p.id)); groups = groups.filter(g => gBefore.includes(g.id)); saveData(); nav('home'); await sleep(150);
    ok('import.groups_missing_fields_no_undefined', out.length === 0, out.join(' ; '));
  }

  // Share card / contact (vCard) for the self profile set up with only an age, a dog and a baby:
  // no made-up birthday goes into the contact, pets get their own sizes with units, nothing says "undefined"
  {
    const out = [];
    try {
      const jen = people.find(p => p.isSelf);
      if (jen && jen.bdayApprox) { const v = generateVcf(jen); if (/BDAY:/.test(v)) out.push('self (age only) contact gets a made-up birthday: ' + (v.match(/BDAY:\d+/) || [''])[0]); }
      const max = P('Max'); const mt = buildSizeText(max); const mv = generateVcf(max);
      if (!/Collar: 16in/.test(mt) || !/Harness: L/.test(mt) || !/Weight: 65 lb\b/.test(mt) || /lblbs|lb lbs/.test(mt)) out.push('dog text: ' + mt);
      if (/Shirt|Pants|Shoes/.test(mt)) out.push('dog text has clothing sizes');
      const noah = P('Baby Noah'); const nt = buildSizeText(noah); const nv = generateVcf(noah);
      if (!/Shirt: 12-18M/.test(nt)) out.push('baby text: ' + nt);
      if (!/BDAY:20250701/.test(nv)) out.push('baby contact birthday: ' + (nv.match(/BDAY:\S*/) || ['none'])[0]);
      for (const [who, txt] of [['dog', mt + mv], ['baby', nt + nv]]) if (/undefined|null|NaN/.test(txt)) out.push(who + ' has undefined/null');
      // the share pop-up for each
      for (const n of ['Max', 'Baby Noah']) {
        currentPersonId = P(n).id; nav('profile'); await sleep(200); openShareModal(); await sleep(250);
        const st = document.getElementById('modal-share').innerText;
        if (/undefined|null|NaN/.test(st)) out.push(n + ' share pop-up: undefined');
        if (!st.includes(n)) out.push(n + ' share pop-up missing name');
        closeModal('modal-share'); await sleep(80);
      }
      if (jen) { currentPersonId = jen.id; nav('profile'); await sleep(200); openShareModal(); await sleep(250);
        const st = document.getElementById('modal-share').innerText; closeModal('modal-share');
        if (jen.bdayApprox && /🎂|birthday/i.test(st)) out.push('self share pop-up mentions a birthday'); }
    } catch (e) { out.push('error ' + e.message); }
    nav('home'); await sleep(150);
    ok('share.self_age_only_dog_baby_cards', out.length === 0, out.join(' ; '));
  }

  // Nothing covers a button: on the main screens, every visible tappable thing gets the tap at its centre
  // (no invisible layer, badge or neighbour sitting on top of it)
  {
    const out = [];
    const tapSel = 'button, a[href], [onclick], [role=button], [role=switch], input, select, textarea';
    const scanScreen = async (label, fn, rootId) => {
      fn(); await sleep(450);
      const root = document.getElementById(rootId); if (!root) return;
      const tb = document.querySelector('.tab-bar').getBoundingClientRect();
      const hdr = [...document.querySelectorAll('.hdr, header, [class*=header]')].filter(e => e.offsetParent !== null && getComputedStyle(e).position.match(/fixed|sticky/)).map(e => e.getBoundingClientRect());
      const sc = [root, ...root.querySelectorAll('*')].find(e => e.scrollHeight > e.clientHeight + 10 && /auto|scroll/.test(getComputedStyle(e).overflowY)) || root;
      const seen = new Set();
      for (let pass = 0; pass < 12; pass++) {
        for (const el of root.querySelectorAll(tapSel)) {
          if (seen.has(el) || el.offsetParent === null || el.classList.contains('card-swipe-delete') || el.closest('.card-swipe-delete')) continue;
          const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue;
          const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          if (cx < 0 || cx > innerWidth || cy < 0 || cy >= tb.top - 1 || hdr.some(h => cy >= h.top && cy <= h.bottom)) continue;
          if (getComputedStyle(el).visibility === 'hidden' || getComputedStyle(el).pointerEvents === 'none') continue;
          seen.add(el);
          const hit = document.elementFromPoint(cx, cy);
          if (!hit || el.contains(hit) || hit.contains(el)) continue;
          if (hit.closest('label') && hit.closest('label').contains(el)) continue;
          out.push(`${label}: ${(el.className || el.tagName).toString().slice(0, 24)}"${(el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 14)}" covered by ${(hit.className || hit.tagName).toString().slice(0, 24)}"${(hit.innerText || '').trim().slice(0, 14)}"`);
        }
        if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2) break;
        sc.scrollTop += Math.max(200, sc.clientHeight - 150); await sleep(120);
      }
      sc.scrollTop = 0;
    };
    await scanScreen('home', () => nav('home'), 'screen-home');
    await scanScreen('profile', () => { currentPersonId = P('Mason').id; nav('profile'); }, 'screen-profile');
    await scanScreen('dog', () => { currentPersonId = P('Max').id; nav('profile'); }, 'screen-profile');
    await scanScreen('gift', () => { currentPersonId = P('Olivia').id; nav('gift-detail'); }, 'screen-gift-detail');
    await scanScreen('family', () => nav('family'), 'screen-family');
    await scanScreen('settings', () => nav('settings'), 'screen-settings');
    await scanScreen('add', () => { editingPersonId = null; nav('add'); }, 'screen-add');
    await scanScreen('groups', () => nav('groups'), 'screen-groups');
    nav('home'); await sleep(150);
    ok('ui.no_button_covered_by_another', out.length === 0, out.slice(0, 6).join(' ; ') + (out.length > 6 ? ` (+${out.length - 6} more)` : ''));
  }

  // ---------- 2026-12-10 ----------
  // "Me" without a profile (#92) + leaving "Your Profile" setup by a tab must not make the next person "you" (#93):
  // a fresh app, Skip, start "Set up my profile", tap the People tab instead of Cancel, + a kid, Edit someone, then the header icon
  {
    const out = []; const SKKEY = 'sizekeeper_v1', keep = localStorage.getItem(SKKEY);
    localStorage.removeItem(SKKEY);
    try {
      const fe = await openFrame(375, 812); const fw = fe.contentWindow, fd = fe.contentDocument;
      try { fw.navigator.vibrate = () => true; } catch (e) {}
      const fset = (id, v) => { const e = fd.getElementById(id); if (!e) return; e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
      const fsave = () => [...fd.querySelectorAll('#screen-add button')].find(b => b.textContent.trim() === 'Save')?.click();
      const fpeople = () => fw.eval('people');
      [...fd.querySelectorAll('#screen-onboard button')].find(b => b.textContent.trim() === 'Skip')?.click(); await sleep(500);
      fd.querySelector("[onclick*=\"startFirstPerson('Myself'\"]")?.click(); await sleep(400);
      if (!/your profile/i.test(fd.getElementById('add-title').textContent)) out.push('self setup did not open');
      fd.querySelector('.tab-bar [onclick*="switchTab(\'home\')"]')?.click(); await sleep(350);
      fd.querySelector('#screen-home button.fab')?.click(); await sleep(350);
      const t1 = fd.getElementById('add-title').textContent;
      if (!/new person/i.test(t1)) out.push(`+ after leaving setup opens "${t1}"`);
      const relGrid = fd.getElementById('rel-grid'); if (!relGrid || relGrid.offsetParent === null) out.push('relationship chips hidden on + form');
      [...fd.querySelectorAll('#screen-add .rel-btn')].find(b => b.textContent.trim().endsWith('Kid'))?.click(); await sleep(80);
      fset('add-name', 'Kiddo'); fset('add-shirt', '5T'); fsave(); await sleep(500);
      [...fd.querySelectorAll('#screen-add .rel-btn')].length;
      fw.eval("nav('home')"); await sleep(300);
      fd.querySelector('#screen-home button.fab')?.click(); await sleep(300);
      [...fd.querySelectorAll('#screen-add .rel-btn')].find(b => b.textContent.trim().endsWith('Mom'))?.click(); await sleep(80);
      fset('add-name', 'Grandma Rose'); fset('add-shirt', 'L'); fsave(); await sleep(500);
      const kid = fpeople().find(p => p.name === 'Kiddo');
      if (!kid) out.push('Kiddo not saved'); else if (kid.isSelf) out.push('Kiddo saved as "me"');
      fw.eval("nav('home')"); await sleep(300);
      if (!/Kiddo/.test(fd.getElementById('screen-home').innerText)) out.push('Kiddo not on Home');
      // header icon with no profile of your own: leads to setting it up, never to someone else's page (#92)
      const av = fd.getElementById('hdr-avatar');
      if (!/set up/i.test(av.getAttribute('aria-label') || av.title || '')) out.push(`header icon named "${av.getAttribute('aria-label') || av.title}"`);
      if (/Grandma|Kiddo/.test(av.title + av.innerText)) out.push('header shows someone else');
      av.click(); await sleep(400);
      const scr = fw.eval('currentScreen'), t2 = fd.getElementById('add-title').textContent;
      if (scr !== 'add' || !/your profile/i.test(t2)) out.push(`header icon opened ${scr}${scr === 'profile' ? ' of ' + (fpeople().find(p => p.id === fw.eval('currentPersonId')) || {}).name : ''} "${t2}"`);
      // leave again via a tab, then Edit Grandma and save: she must not become "me"
      fd.querySelector('.tab-bar [onclick*="switchTab(\'family\')"]')?.click(); await sleep(300);
      const gma = fpeople().find(p => p.name === 'Grandma Rose');
      fw.eval(`currentPersonId=${JSON.stringify(gma.id)};nav('profile')`); await sleep(300);
      fd.querySelector('#screen-profile .nav-action')?.click(); await sleep(300);
      fset('add-shirt', 'XL'); fsave(); await sleep(450);
      if (fpeople().find(p => p.name === 'Grandma Rose')?.isSelf) out.push('editing Grandma made her "me"');
      // now really set up "me" from the header icon
      fw.eval("nav('home')"); await sleep(250); fd.getElementById('hdr-avatar').click(); await sleep(400);
      fset('add-name', 'Rizz Test'); fset('add-age', '30'); fsave(); await sleep(500);
      const selves = fpeople().filter(p => p.isSelf).map(p => p.name);
      if (selves.join() !== 'Rizz Test') out.push('"me" profiles: ' + (selves.join() || 'none'));
      fw.eval("nav('home')"); await sleep(250);
      const av2 = fd.getElementById('hdr-avatar');
      if (!/my profile/i.test(av2.getAttribute('aria-label') || '')) out.push(`header after setup named "${av2.getAttribute('aria-label')}"`);
      av2.click(); await sleep(350);
      const cur = fpeople().find(p => p.id === fw.eval('currentPersonId'));
      if (fw.eval('currentScreen') !== 'profile' || !cur || cur.name !== 'Rizz Test') out.push('header icon after setup opened ' + fw.eval('currentScreen') + ' ' + (cur && cur.name));
      const ferrs = (fw.__errs || []).slice(); if (ferrs.length) out.push('errors: ' + ferrs.join('|').slice(0, 80));
      fe.remove();
    } catch (e) { out.push('error ' + e.message); }
    if (keep) localStorage.setItem(SKKEY, keep); else localStorage.removeItem(SKKEY);
    saveData();
    ok('me.header_icon_and_setup_never_pick_someone_else', out.length === 0, out.join(' ; '));
  }

  // Importing someone else's backup (their own profile is marked "me") keeps one "me" (#94): the imported person
  // shows on Home like everyone else, the greeting and header stay yours; a saved file with two "me"s is repaired on load
  {
    const out = [];
    const me0 = people.find(p => p.isSelf);
    try {
      if (!me0) out.push('no self profile in the test family');
      await _doImport({ people: [{ id: 'imp_me_pam', name: 'Pam Import', isSelf: true, rel: 'Other', shirt: 'S', pants: '6', shoes: '8' }, { id: 'imp_kid_pam', name: 'Pam Kid', rel: 'Kid', shirt: '6' }], groups: [] });
      await sleep(250);
      const pam = P('Pam Import');
      if (!pam) out.push('Pam not imported'); else if (pam.isSelf) out.push('Pam imported as a second "me"');
      nav('home'); await sleep(250);
      const ht = document.getElementById('screen-home').innerText;
      if (!/Pam Import/.test(ht)) out.push('Pam not shown on Home');
      if (me0 && !new RegExp(me0.name, 'i').test(ht.split('\n').slice(0, 6).join(' ')) && /pam/i.test(ht.split('\n').slice(0, 6).join(' '))) out.push('greeting switched to Pam');
      if (me0 && document.getElementById('hdr-avatar').title !== me0.name) out.push('header now ' + document.getElementById('hdr-avatar').title);
      if ((stored().people || []).filter(p => p.isSelf).length !== 1) out.push('saved "me" count ' + (stored().people || []).filter(p => p.isSelf).length);
      // a saved file that already has two "me"s (from an older import) comes back with one
      const s = stored(); const two = s.people.map(p => p.id === 'imp_me_pam' ? { ...p, isSelf: true } : p);
      localStorage.setItem('sizekeeper_v1', JSON.stringify({ ...s, people: two }));
      loadData(); await sleep(50);
      const selves = people.filter(p => p.isSelf).map(p => p.name);
      if (selves.length !== 1 || (me0 && selves[0] !== me0.name)) out.push('after load: ' + selves.join('/'));
    } catch (e) { out.push('error ' + e.message); }
    people = people.filter(p => !/^imp_(me|kid)_pam$/.test(p.id)); if (me0) { const m = people.find(p => p.id === me0.id); if (m) m.isSelf = true; }
    saveData(); nav('home'); await sleep(150);
    ok('import.someone_elses_backup_keeps_one_me', out.length === 0, out.join(' ; '));
  }

  // Growth chart with mixed kinds of sizes (#95): 12-18M → 2T → 3T → 5 → 7 → Youth M → Youth L (14), shoes 4C → 13C → 1Y → 5Y,
  // logged out of order: every line climbs (never drops) and grown-up letter sizes (S → M → L → XL) chart too
  {
    const out = [];
    const mk = (name, rel, growth) => { const p = { id: 'grmix_' + name.replace(/\W/g, ''), name, rel, av: name[0], avClass: AV_CLASSES[0], shirt: '', pants: '', shoes: '', growth, groupIds: [], wishlist: [], history: [] }; people.push(p); return p; };
    const lineYs = color => { const path = [...document.querySelectorAll('#pf-growth svg path')].find(e => e.getAttribute('stroke') === color); if (!path) return null; return [...path.getAttribute('d').matchAll(/[ML]([\d.]+),([\d.]+)/g)].map(m => +m[2]); };
    try {
      const kidG = [
        ['2023-06-01', '5', '6', '13C'], ['2020-01-10', '12-18M', '12-18M', '4C'], ['2021-02-01', '2T', '2T', '7C'], ['2025-09-01', 'Youth L (14)', '14', '5Y'],
        ['2022-03-01', '3T', '4T', '10C'], ['2024-08-01', 'Youth M', '10 Husky', '3Y'], ['2023-12-01', '7', '8', '1Y'],
      ].map(([date, shirt, pants, shoes]) => ({ date, shirt, pants, shoes }));
      kidG.sort((a, b) => b.date.localeCompare(a.date));
      const kid = mk('Growth Mix', 'Kid', kidG);
      currentPersonId = kid.id; nav('profile'); await sleep(300);
      for (const [lbl, color] of [['shirt', 'var(--gold)'], ['pants', 'var(--green)'], ['shoes', 'var(--steelL)']]) {
        const ys = lineYs(color);
        if (!ys || ys.length < 7) { out.push(`${lbl}: ${ys ? ys.length : 0} points (want 7)`); continue; }
        if (ys.some(isNaN)) out.push(lbl + ': NaN');
        const drops = ys.map((y, i) => i && y > ys[i - 1] + 0.01 ? i : 0).filter(Boolean);
        if (drops.length) out.push(`${lbl} drops at point ${drops.join(',')} (${ys.map(Math.round).join(' ')})`);
      }
      if (/NaN|undefined/.test(document.getElementById('pf-growth').innerHTML)) out.push('NaN/undefined in chart');
      const adult = mk('Grown Letters', 'Partner', [['2026-06-01', 'XL'], ['2025-06-01', 'L'], ['2024-06-01', 'M'], ['2023-06-01', 'S']].map(([date, shirt]) => ({ date, shirt })));
      currentPersonId = adult.id; renderGrowth(adult); await sleep(100);
      const ays = lineYs('var(--gold)');
      if (!ays || ays.length !== 4) out.push('adult S→XL: no shirt line'); else if (!ays.every((y, i) => !i || y < ays[i - 1])) out.push('adult S→XL line not climbing ' + ays.map(Math.round).join(' '));
    } catch (e) { out.push('error ' + e.message); }
    people = people.filter(p => !String(p.id).startsWith('grmix_')); saveData(); nav('home'); await sleep(150);
    ok('growth.chart_mixed_size_kinds_climb', out.length === 0, out.join(' ; '));
  }

  // Copy Sizes To someone who already has sizes asks first and says what changes (#96); Cancel keeps their sizes,
  // Replace copies; copying to someone with no sizes just copies
  {
    const out = [];
    const src = P('Mason'), dst = P('Grandpa Lou');
    const keepD = { shirt: dst.shirt, pants: dst.pants, shoes: dst.shoes, hoodie: dst.hoodie, hat: dst.hat, ring: dst.ring };
    const blank = { id: 'cs_blank_bea', name: 'Blank Bea', rel: 'Friend', av: 'B', avClass: AV_CLASSES[1], shirt: '', pants: '', shoes: '', groupIds: [], wishlist: [], history: [] };
    people.push(blank); saveData();
    try {
      currentPersonId = src.id; nav('profile'); await sleep(250);
      openCopySizesModal(); await sleep(250);
      document.querySelector(`#copy-sizes-list [onclick="copySizesTo('${src.id}','${dst.id}')"]`)?.click(); await sleep(250);
      const asked = document.getElementById('modal-confirm').classList.contains('show');
      const msg = (document.getElementById('confirm-title').textContent + ' ' + document.getElementById('confirm-msg').textContent);
      if (!asked) out.push('did not ask before replacing Grandpa Lou\'s sizes');
      else {
        if (!/Grandpa Lou/.test(msg) || !msg.includes(keepD.shirt) || !msg.includes(src.shirt)) out.push('question: ' + msg.slice(0, 90));
        closeConfirm(false); await sleep(200);
        const s = stored().people.find(p => p.id === dst.id);
        if (dst.shirt !== keepD.shirt || s.shirt !== keepD.shirt || dst.shoes !== keepD.shoes) out.push('Cancel still copied');
        openCopySizesModal(); await sleep(200);
        document.querySelector(`#copy-sizes-list [onclick="copySizesTo('${src.id}','${dst.id}')"]`)?.click(); await sleep(250);
        closeConfirm(true); await sleep(200);
        const s2 = stored().people.find(p => p.id === dst.id);
        if (dst.shirt !== src.shirt || s2.shirt !== src.shirt || s2.shoes !== src.shoes) out.push('Replace did not copy: ' + s2.shirt + '/' + s2.shoes);
      }
      openCopySizesModal(); await sleep(200);
      document.querySelector(`#copy-sizes-list [onclick="copySizesTo('${src.id}','cs_blank_bea')"]`)?.click(); await sleep(250);
      if (document.getElementById('modal-confirm').classList.contains('show')) { out.push('asked for someone with no sizes'); closeConfirm(true); await sleep(150); }
      const b = stored().people.find(p => p.id === 'cs_blank_bea');
      if (!b || b.shirt !== src.shirt || b.pants !== src.pants) out.push('Bea did not get the sizes');
      if (document.getElementById('modal-copy-sizes').classList.contains('show')) out.push('Copy pop-up left open');
    } catch (e) { out.push('error ' + e.message); }
    Object.assign(dst, keepD); people = people.filter(p => p.id !== 'cs_blank_bea'); saveData(); nav('home'); await sleep(150);
    ok('copysizes.asks_before_replacing_sizes', out.length === 0, out.join(' ; '));
  }

  // Birthdays on the edges: a baby born today is not "Birthday today! Turning 0" and gets no birthday alert;
  // leap-day birthdays and the New Year rollover count the right days and "Turning" matches the age shown afterwards
  {
    const out = []; const RD = window.Date;
    const at = (iso, fn) => { const t = new RD(iso + 'T12:00:00').getTime(); class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } } window.Date = FD; try { return fn(); } finally { window.Date = RD; } };
    const baby = { id: 'bd_edge_baby', name: 'Newborn Nia', rel: 'Kid', av: 'N', avClass: AV_CLASSES[2], shirt: 'NB', pants: '', shoes: '', groupIds: [], wishlist: [], history: [], birthday: '' };
    try {
      // baby born "today"
      const tdy = new RD(); baby.birthday = `${tdy.getFullYear()}-${String(tdy.getMonth() + 1).padStart(2, '0')}-${String(tdy.getDate()).padStart(2, '0')}`;
      people.push(baby); saveData();
      const nb = nextBirthday(baby.birthday);
      if (nb.days === 0 || nb.turning !== 1) out.push(`newborn: ${nb.days} days, turning ${nb.turning}`);
      if (skCollectAlerts().some(a => /Newborn Nia/.test(a.title) && /birthday/i.test(a.title))) out.push('newborn gets a birthday alert');
      currentPersonId = baby.id; nav('gift-detail'); await sleep(250);
      const gt = document.getElementById('screen-gift-detail').innerText;
      if (/birthday today|turning 0/i.test(gt)) out.push('gift view: ' + (gt.match(/.*(birthday today|turning 0).*/i) || [''])[0].slice(0, 60));
      // leap day (born 2016-02-29) in a non-leap and a leap year; New Year rollover
      const cases = [
        ['2027-02-27', '2016-02-29', 2, 11], ['2027-03-01', '2016-02-29', 0, 11], ['2028-02-28', '2016-02-29', 1, 12], ['2028-02-29', '2016-02-29', 0, 12],
        ['2026-12-31', '2010-01-01', 1, 17], ['2027-01-01', '2010-01-01', 0, 17], ['2027-01-02', '2010-01-01', 364, 18],
      ];
      for (const [today, bd, days, turning] of cases) {
        const r = at(today, () => { const n = nextBirthday(bd); return { days: n.days, turning: n.turning, ageAfter: n.days === 0 ? ageYears(bd) : null }; });
        if (r.days !== days || r.turning !== turning) out.push(`${bd} on ${today}: ${r.days} days, turning ${r.turning} (want ${days}, ${turning})`);
        if (r.ageAfter !== null && r.ageAfter !== turning) out.push(`${bd} on ${today}: birthday today but age shows ${r.ageAfter}`);
      }
    } catch (e) { window.Date = RD; out.push('error ' + e.message); }
    people = people.filter(p => p.id !== 'bd_edge_baby'); saveData(); nav('home'); await sleep(150);
    ok('birthdays.newborn_leap_day_new_year', out.length === 0, out.join(' ; '));
  }

  // ---------- Early-access signup really sends ----------
  if (typeof submitEarlyAccess === 'function') {
    const _f = window.fetch; let sent = null;
    window.fetch = async (u, o) => { sent = { u: String(u), o }; return { ok: true, status: 200 }; };
    try {
      localStorage.removeItem('SK_EARLY_ACCESS');
      openModal('modal-early-access'); await sleep(200);
      setv('early-access-email', 'not-an-email'); await submitEarlyAccess(); await sleep(150);
      ok('signup.rejects_bad_email', !sent && /valid email/i.test(toastText()), toastText());
      setv('early-access-email', 'tester@example.com'); await submitEarlyAccess(); await sleep(200);
      const b = sent && String(sent.o && sent.o.body || '');
      ok('signup.posts_to_netlify_forms', !!sent && /form-name=early-access/.test(b) && /email=tester%40example\.com/.test(b) && /x-www-form-urlencoded/.test(JSON.stringify(sent.o.headers || {})), sent ? sent.u + ' ' + b : 'nothing sent');
      ok('signup.static_form_present', !!document.querySelector('form[name="early-access"][data-netlify="true"]'));
      window.fetch = async () => { throw new Error('offline'); }; localStorage.removeItem('SK_EARLY_ACCESS');
      setv('early-access-email', 'tester2@example.com'); await submitEarlyAccess(); await sleep(150);
      ok('signup.offline_not_marked_done', !localStorage.getItem('SK_EARLY_ACCESS') && /connection/i.test(toastText()), toastText());
    } finally { window.fetch = _f; localStorage.removeItem('SK_EARLY_ACCESS'); try { closeModal('modal-early-access'); } catch (e) {} }
  }

  // Settings → Reset everything: asks first (Cancel keeps everything), then wipes people, groups, settings, font and theme for real
  {
    const backup = {}; Object.keys(localStorage).forEach(k => backup[k] = localStorage.getItem(k));
    const cnt = people.length, gcnt = groups.length;
    applyTheme('rose'); applyFontPair((FONT_PAIRS[1] || FONT_PAIRS[0]).id); reminderSettings.seasonal = true; saveData();
    nav('settings'); await sleep(200);
    const row = [...document.querySelectorAll('#screen-settings .set-row')].find(r => r.getAttribute('onclick') === 'clearData()');
    row?.click(); await sleep(200);
    const asked = document.getElementById('modal-confirm').classList.contains('show');
    closeConfirm(false); await sleep(150);
    const kept = people.length === cnt && stored().people.length === cnt;
    row?.click(); await sleep(200); closeConfirm(true); await sleep(500);
    const s = stored();
    const wiped = people.length === 0 && groups.length === 0 && !(s.people || []).length && currentScreen === 'onboard' && currentTheme === 'charcoal' && currentFontPair === FONT_PAIRS[0].id && !reminderSettings.seasonal;
    const detail = `asked:${asked} cancelKeeps:${kept} wiped:${wiped} people:${people.length} screen:${currentScreen} theme:${currentTheme} font:${currentFontPair}/${FONT_PAIRS[0].id} seasonal:${reminderSettings.seasonal}`;
    // put everything back for the rest of the run
    localStorage.clear(); Object.entries(backup).forEach(([k, v]) => localStorage.setItem(k, v));
    loadData(); applyTheme('charcoal'); applyFontPair(FONT_PAIRS[0].id); reminderSettings.seasonal = false; saveData(); nav('home'); await sleep(200);
    ok('settings.reset_asks_then_wipes_everything', asked && kept && wiped && people.length === cnt && groups.length === gcnt, detail + ` restored:${people.length}/${cnt}`);
  }

  ok('console.no_errors', errs.length === 0, errs.slice(0, 6).join(' | '));
  return { checks: R, ext: window.__ext.slice(0, 10), people: people.length };
}
