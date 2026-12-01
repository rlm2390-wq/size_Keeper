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

  // ---------- 13. Bulk load / speed ----------
  const t0 = performance.now(); for (let i = 0; i < 3; i++) renderHome(); const ms = Math.round((performance.now() - t0) / 3);
  ok('speed.home_render_under_100ms', ms < 100, ms + ' ms for ' + people.length + ' people');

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

  ok('console.no_errors', errs.length === 0, errs.slice(0, 6).join(' | '));
  return { checks: R, ext: window.__ext.slice(0, 10), people: people.length };
}
