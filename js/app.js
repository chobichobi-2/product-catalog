import { esc, card, groupedCards, detail, companyRows, specTable, listLink, path } from './views.js';
import { renderHome, renderFinder } from './home.js';
import { EMPTY, applyFilter, widthBands, brandsOf, relatedTo } from './filter.js';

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
  renderList();
  shown = listLink(state);
  location.replace(shown); // 방문 기록을 늘리지 않고 주소만 맞춘다
}

function renderList() {
  const found = applyFilter(data.products, state);
  const table = state.view === 'table';
  const grouped = !state.category && !state.sort;
  $('#list').innerHTML = grouped ? groupedCards(found, data.categories) : found.map(card).join('');
  $('#list').classList.toggle('screen-hide', table); // 인쇄는 항상 카드로 한다
  $('#table').hidden = !table || !found.length;
  $('#table').innerHTML = table ? specTable(found) : '';
  document.querySelectorAll('#view button').forEach((b) => b.setAttribute('aria-pressed', String(b.value === state.view)));
  $('#count').textContent = found.length ? `${found.length}개 제품` : '조건에 맞는 제품이 없습니다.';
  $('#reset').hidden = KEYS.every((k) => k === 'view' || !state[k]);
  const cat = data.categories.find((c) => c.id === state.category);
  $('#products-title').textContent = [state.brand, cat?.name].filter(Boolean).join(' ') || '전체 제품';
  $('#list-path').innerHTML = path([['홈', '#'], ['제품', cat && listLink()], ...(cat ? [[cat.name]] : [])]);
  document.querySelectorAll('#cats button').forEach((b) => b.setAttribute('aria-pressed', String(b.value === state.category)));
  document.querySelectorAll('.sink-only').forEach((el) => { el.hidden = Boolean(state.category && state.category !== 'sink'); });
  $('#sink-guide').hidden = state.category !== 'sink'; // 폭 비교와 설치 타입 설명
  if ($('#q').value !== state.q) $('#q').value = state.q;
  for (const k of ['brand', 'width', 'install', 'sort']) $(`#f-${k}`).value = state[k];
}

function setupFilters() {
  const used = data.categories.filter((c) => data.products.some((p) => p.category === c.id));
  const brands = brandsOf(data.products);
  const options = (list) => '<option value="">전체</option>' + list.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
  $('#nav').innerHTML = used.map((c) => `<a href="${esc(listLink({ category: c.id }))}" data-cat="${esc(c.id)}">${esc(c.name)}</a>`).join('');
  $('#cats').innerHTML = [{ id: '', name: '전체' }, ...used].map((c) => `<button type="button" value="${esc(c.id)}">${esc(c.name)} <span>${data.products.filter((p) => !c.id || p.category === c.id).length}</span></button>`).join('');
  $('#foot-links').innerHTML = footLinks(used, brands);
  $('#view').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setState({ view: b.value }); });
  $('#f-width').innerHTML = options(widthBands(data.products).map((w) => [w, `${w}mm대`]));
  $('#f-brand').innerHTML = options(brands.map((b) => [b, b]));
  $('#brand-box').hidden = brands.length < 2;

  $('#filters').addEventListener('submit', (e) => e.preventDefault());
  $('#q').addEventListener('input', (e) => setState({ q: e.target.value }));
  $('#cats').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setState({ category: b.value }); });
  for (const k of ['brand', 'width', 'install', 'sort']) $(`#f-${k}`).addEventListener('change', (e) => setState({ [k]: e.target.value }));
  $('#reset').addEventListener('click', () => { setState({ ...EMPTY, view: state.view }); $('#q').focus(); });
}

function footLinks(categories, brands) {
  const col = (title, key, list) => (list.length ? `<div><h3>${title}</h3>${list.map(([v, t]) =>
    `<a href="${esc(listLink({ [key]: v }))}">${esc(t)}</a>`).join('')}</div>` : '');
  // 별도 비용 안내는 가격의 note에 적힌 분류에서 가져온다.
  const extra = categories.filter((c) => data.products.some((p) => p.category === c.id && p.prices.some((x) => x.note === '설치비별도')));
  return col('제품', 'category', [['', '전체 제품'], ...categories.map((c) => [c.id, c.name])]) + col('브랜드', 'brand', brands.map((b) => [b, b])) +
    (extra.length ? `<div><h3>가격 안내</h3><p>${esc(extra.map((c) => c.name).join(', '))} 가격은 설치비 별도입니다.</p></div>` : '');
}

/* ── 상호·연락처: company에 값이 있는 항목만 표시 ── */
function renderCompany(company) {
  if (company.name) {
    $('#company-name').textContent = company.name;
    siteTitle = `${company.name} | 주방·욕실 제품`;
  }
  if (company.phone) {
    $('#call').href = `tel:${company.phone.replace(/[^0-9+]/g, '')}`;
    $('#call').hidden = false;
  }
  $('.foot-name').textContent = company.name || '제품 카탈로그';
  $('#company').innerHTML = companyRows(company);
}

/* ── 화면 전환: 주소의 # 뒤로 정한다 ──
   (없음) 홈 / #products?category=sink 목록 / #제품id 상세. 링크 공유와 뒤로 가기가 그대로 동작한다. */
let siteTitle = document.title;
let shown = null; // 지금 화면의 주소
let clicked = false; // 링크를 눌러 이동하면 맨 위에서, 뒤로 가기면 보던 자리에서 시작한다
let toSearch = false;
const places = new Map();

function route() {
  const hash = location.hash;
  if (hash === shown) return;
  if (!clicked) places.set(shown, scrollY);
  const first = shown === null;
  shown = hash;

  let id = '';
  try { id = decodeURIComponent(hash.slice(1)); } catch { /* 잘못된 주소는 홈으로 */ }
  const product = data.products.find((p) => p.id === id);
  const isList = /^#products(\?|$)/.test(hash);
  const screen = product ? 'detail' : isList ? 'list' : 'home';
  if (isList) {
    const query = new URLSearchParams(hash.split('?')[1]);
    for (const k of KEYS) state[k] = query.get(k) || '';
    renderList();
  }
  $('#detail').innerHTML = product ? detail(product, { ...data, related: relatedTo(data.products, product) }) : '';
  document.body.dataset.screen = screen;

  const here = product ? product.category : isList ? state.category : '';
  document.querySelectorAll('#nav a').forEach((a) => a.toggleAttribute('data-here', a.dataset.cat === here));
  document.title = product ? `${product.model} ${siteTitle}` : isList ? `${$('#products-title').textContent} | ${siteTitle}` : siteTitle;

  scrollTo(0, clicked ? 0 : places.get(hash) || 0);
  if (toSearch) $('#q').focus({ preventScroll: true });
  else if (!first) (screen === 'home' ? $('#main') : $(product ? '#detail-title' : '#products-title')).focus({ preventScroll: true });
  clicked = toSearch = false;
}

function setupEvents() {
  history.scrollRestoration = 'manual';
  addEventListener('hashchange', route);
  $('#home-search').addEventListener('submit', (e) => {
    e.preventDefault();
    places.set(shown, scrollY);
    clicked = true;
    location.hash = listLink({ q: e.target.q.value.trim() });
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-print]')) { print(); return; }
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (a.matches('[data-skip]')) { e.preventDefault(); $('#main').focus(); return; }
    const same = (a.getAttribute('href') === '#' ? '' : a.getAttribute('href')) === location.hash;
    if (a.matches('[data-search]')) {
      if (document.body.dataset.screen === 'list') { e.preventDefault(); scrollTo(0, 0); $('#q').focus({ preventScroll: true }); return; }
      toSearch = true;
    }
    if (same) { e.preventDefault(); scrollTo(0, 0); return; }
    places.set(shown, scrollY);
    clicked = true;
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
  renderFinder(data);
  renderList();
  setupEvents();
  route();
} catch (err) {
  console.error(err);
  document.body.dataset.screen = 'list';
  $('#count').textContent = '제품 정보를 불러오지 못했습니다. 잠시 후 새로고침해 주세요. (관리자: python3 tools/check.py 실행)';
}

// 홈 화면 설치·오프라인용. 지원하지 않는 환경에서는 그냥 넘어간다.
navigator.serviceWorker?.register('sw.js').catch(() => {});
