import { esc, card, detail } from './views.js';
import { applyFilter, widthBands } from './filter.js';

const $ = (s) => document.querySelector(s);
const state = { q: '', category: '', width: '', install: '' };
let data;

function renderList() {
  const found = applyFilter(data.products, state);
  $('#list').innerHTML = found.map(card).join('');
  $('#count').textContent = found.length ? `제품 ${found.length}개` : '조건에 맞는 제품이 없습니다. 검색어나 필터를 바꿔 보세요.';
  document.querySelectorAll('#cats button').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.value === state.category)));
  $('#sink-filters').hidden = Boolean(state.category && state.category !== 'sink');
  $('#f-width').value = state.width;
  $('#f-install').value = state.install;
}

function setupFilters() {
  $('#cats').innerHTML = [{ id: '', name: '전체' }, ...data.categories]
    .map((c) => `<button type="button" value="${esc(c.id)}">${esc(c.name)}</button>`).join('');
  $('#f-width').innerHTML = '<option value="">전체</option>' +
    widthBands(data.products).map((w) => `<option value="${w}">${w}mm대</option>`).join('');

  $('#filters').addEventListener('submit', (e) => e.preventDefault());
  $('#q').addEventListener('input', (e) => { state.q = e.target.value; renderList(); });
  $('#cats').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    state.category = b.value;
    if (b.value !== 'sink') state.width = state.install = '';
    renderList();
  });
  for (const key of ['width', 'install']) {
    $(`#f-${key}`).addEventListener('change', (e) => {
      state[key] = e.target.value;
      if (state[key]) state.category = 'sink'; // 폭·설치 타입은 싱크볼에만 있다
      renderList();
    });
  }
}

// 상호·연락처는 products.json의 company에 값이 있는 항목만 표시한다.
function renderCompany({ name, phone, address, hours }) {
  $('#company-name').textContent = name;
  $('#company-name').hidden = !name;
  if (name) document.title = `${name} 제품 카탈로그`;
  $('#company').innerHTML = [['상호', name], ['연락처', phone], ['주소', address], ['영업시간', hours]]
    .filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
}

// 상세는 주소의 #제품id로 연다. 링크 공유와 뒤로 가기가 그대로 동작한다.
let openedHere = false;
function syncDetail() {
  const dlg = $('#detail');
  let id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { /* 잘못된 주소는 목록으로 */ }
  const p = data.products.find((x) => x.id === id);
  document.body.classList.toggle('has-detail', Boolean(p));
  if (!p) { if (dlg.open) dlg.close(); return; }
  dlg.innerHTML = detail(p) + `<footer class="foot print-only">${$('#company').outerHTML.replace(' id="company"', '')}</footer>`;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function closeDetail() {
  if (openedHere) { openedHere = false; history.back(); return; }
  history.replaceState(null, '', location.pathname + location.search);
  syncDetail();
}

function setupDetail() {
  const dlg = $('#detail');
  $('#list').addEventListener('click', (e) => { if (e.target.closest('a')) openedHere = true; });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); closeDetail(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) closeDetail(); });
  addEventListener('hashchange', () => { if (!location.hash) openedHere = false; syncDetail(); });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-print]')) print(); });
}

try {
  const res = await fetch('data/products.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(res.status);
  data = await res.json();
  setupFilters();
  renderCompany(data.company);
  renderList();
  setupDetail();
  syncDetail();
} catch (err) {
  console.error(err);
  $('#count').textContent = '제품 정보를 불러오지 못했습니다. 잠시 후 새로고침해 주세요. (관리자: products.json 문법을 확인하세요)';
}
