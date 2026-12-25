import { esc, card, detail, companyRows } from './views.js';
import { renderHome } from './home.js';
import { EMPTY, applyFilter, widthBands, brandsOf } from './filter.js';

const $ = (s) => document.querySelector(s);
const KEYS = Object.keys(EMPTY);
let data;
let state = { ...EMPTY };

/* ── 목록과 필터 ── */
function setState(change) {
  state = { ...state, ...change };
  // 폭·설치 타입은 싱크볼에만 있다.
  if (change.width || change.install) state.category = 'sink';
  if (state.category !== 'sink') state.width = state.install = '';
  const query = new URLSearchParams(KEYS.filter((k) => state[k]).map((k) => [k, state[k]])).toString();
  history.replaceState(history.state, '', `${location.pathname}${query ? `?${query}` : ''}${location.hash}`);
  renderList();
}

function renderList() {
  const found = applyFilter(data.products, state);
  $('#list').innerHTML = found.map(card).join('');
  $('#count').textContent = found.length ? `${found.length}개 제품` : '조건에 맞는 제품이 없습니다.';
  $('#reset').hidden = KEYS.every((k) => !state[k]);
  const cat = data.categories.find((c) => c.id === state.category);
  $('#products-title').textContent = [state.brand, cat?.name].filter(Boolean).join(' ') || '전체 제품';
  document.querySelectorAll('#cats button').forEach((b) => b.setAttribute('aria-pressed', String(b.value === state.category)));
  document.querySelectorAll('.sink-only').forEach((el) => { el.hidden = Boolean(state.category && state.category !== 'sink'); });
  if ($('#q').value !== state.q) $('#q').value = state.q;
  for (const k of ['brand', 'width', 'install', 'sort']) $(`#f-${k}`).value = state[k];
}

function goToList(change) {
  setState({ ...EMPTY, ...change });
  $('#products').scrollIntoView();
  $('#products').focus({ preventScroll: true });
}

function setupFilters() {
  const used = data.categories.filter((c) => data.products.some((p) => p.category === c.id));
  const brands = brandsOf(data.products);
  const options = (list) => '<option value="">전체</option>' + list.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
  $('#nav').innerHTML = used.map((c) => `<a href="#products" data-filter="category=${esc(c.id)}">${esc(c.name)}</a>`).join('');
  $('#cats').innerHTML = [{ id: '', name: '전체' }, ...used].map((c) => `<button type="button" value="${esc(c.id)}">${esc(c.name)}</button>`).join('');
  $('#f-width').innerHTML = options(widthBands(data.products).map((w) => [w, `${w}mm대`]));
  $('#f-brand').innerHTML = options(brands.map((b) => [b, b]));
  $('#brand-box').hidden = brands.length < 2;

  const url = new URLSearchParams(location.search);
  for (const k of KEYS) state[k] = url.get(k) || '';

  $('#filters').addEventListener('submit', (e) => e.preventDefault());
  $('#q').addEventListener('input', (e) => setState({ q: e.target.value }));
  $('#cats').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setState({ category: b.value }); });
  for (const k of ['brand', 'width', 'install', 'sort']) $(`#f-${k}`).addEventListener('change', (e) => setState({ [k]: e.target.value }));
  $('#reset').addEventListener('click', () => { setState(EMPTY); $('#q').focus(); });
}

/* ── 상호·연락처: company에 값이 있는 항목만 표시 ── */
function renderCompany(company) {
  if (company.name) {
    $('#company-name').textContent = company.name;
    document.title = `${company.name} | 주방·욕실 제품`;
  }
  if (company.phone) {
    $('#call').href = `tel:${company.phone.replace(/[^0-9+]/g, '')}`;
    $('#call').hidden = false;
  }
  $('.foot-name').textContent = company.name || '제품 카탈로그';
  $('#company').innerHTML = companyRows(company);
}

/* ── 상세: 주소의 #제품id로 연다. 링크 공유와 뒤로 가기가 그대로 동작한다 ── */
let openedHere = false;
function syncDetail() {
  const dlg = $('#detail');
  let id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { /* 잘못된 주소는 목록으로 */ }
  const p = data.products.find((x) => x.id === id);
  document.body.classList.toggle('has-detail', Boolean(p));
  if (!p) { openedHere = false; if (dlg.open) dlg.close(); return; }
  dlg.innerHTML = detail(p, data.company);
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function closeDetail() {
  if (openedHere) { history.back(); return; }
  history.replaceState(null, '', location.pathname + location.search);
  syncDetail();
}

function setupEvents() {
  const dlg = $('#detail');
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); closeDetail(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) closeDetail(); });
  addEventListener('hashchange', syncDetail);
  document.addEventListener('click', (e) => {
    const filter = e.target.closest('[data-filter]');
    if (filter) { e.preventDefault(); goToList(Object.fromEntries(new URLSearchParams(filter.dataset.filter))); return; }
    if (e.target.closest('[data-print]')) { print(); return; }
    if (e.target.closest('[data-home]')) { e.preventDefault(); scrollTo({ top: 0 }); return; }
    const a = e.target.closest('main a[href^="#"]');
    if (a) openedHere = true;
  });
  // 인쇄 전에 아직 안 불러온 사진을 불러온다.
  addEventListener('beforeprint', () => document.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; }));
}

try {
  const res = await fetch('data/products.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(res.status);
  data = await res.json();
  setupFilters();
  renderCompany(data.company);
  renderHome(data);
  renderList();
  setupEvents();
  syncDetail();
  if (location.search && !location.hash) $('#products').scrollIntoView(); // 필터가 담긴 공유 링크
} catch (err) {
  console.error(err);
  document.querySelectorAll('.home').forEach((el) => { el.hidden = true; });
  $('#count').textContent = '제품 정보를 불러오지 못했습니다. 잠시 후 새로고침해 주세요. (관리자: python3 tools/check.py 실행)';
}
