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
  try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.__ext.push('clip:' + String(t).slice(0, 80)); }, write: async () => {} }, configurable: true }); } catch (e) {}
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

  // ---------- 13. Bulk load / speed ----------
  const t0 = performance.now(); for (let i = 0; i < 3; i++) renderHome(); const ms = Math.round((performance.now() - t0) / 3);
  ok('speed.home_render_under_100ms', ms < 100, ms + ' ms for ' + people.length + ' people');

  ok('console.no_errors', errs.length === 0, errs.slice(0, 6).join(' | '));
  return { checks: R, ext: window.__ext.slice(0, 10), people: people.length };
}
