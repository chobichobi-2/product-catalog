// 홈 화면(제품군)과 싱크볼 목록 아래의 폭 비교. 모두 products.json에서 만든다.
import { esc, won, link, listLink, prices, nameLine } from './views.js';

const $ = (s) => document.querySelector(s);

// 모든 제품군을 같은 크기로 보여 준다. 사진은 그 분류의 첫 제품이다.
export function renderHome(data) {
  const tiles = data.categories.map((c) => {
    const list = data.products.filter((p) => p.category === c.id);
    if (!list.length) return '';
    const amounts = list.flatMap((p) => p.prices.map((x) => x.amount)).filter((n) => typeof n === 'number');
    return `<a class="tile" href="${esc(listLink({ category: c.id }))}">
      <span class="tile-photo"><img src="${esc(list[0].photo)}" alt=""></span>
      <strong>${esc(c.name)}<small>${list.length}종</small></strong>
      <span class="tile-info">${amounts.length ? `${won(Math.min(...amounts))}부터` : ''}</span></a>`;
  }).join('');
  $('#home').innerHTML = `<div class="home-top"><div class="wrap home-head">
      <h1>주방·욕실 제품</h1>
      <form id="home-search" role="search"><input type="search" name="q" placeholder="모델명 (예: Q8305)" aria-label="모델명 검색" autocomplete="off"><button class="btn-main">검색</button></form>
    </div></div>
    <div class="wrap">
    <div class="tiles">${tiles}</div>
    <a class="link" href="${listLink()}">전체 제품 ${data.products.length}종 보기</a>
  </div>`;
}

// 싱크볼을 실제 폭 비율로 보여 준다. 투명 배경 이미지(cutout)가 있는 제품만 나온다.
// 사진은 제품 좌우 여백이 3%로 같아야 비율이 맞는다.
export function renderFinder(data) {
  const box = $('#finder');
  const sinks = data.products.filter((p) => p.width && p.cutout);
  if (!sinks.length) { box.remove(); return; }
  const widths = [...new Set(sinks.map((p) => p.width))].sort((a, b) => a - b);
  const max = widths.at(-1);

  box.innerHTML = `<div class="finder-text">
      <h2>폭 비교</h2>
      <p>폭을 고르면 실제 비율로 비교됩니다.</p>
      <div class="models" role="group" aria-label="같은 폭의 모델"></div>
    </div>
    <div class="stage"><div class="stage-item"><p class="dim"><span></span></p><img alt=""></div></div>
    <div class="widths" role="group" aria-label="싱크볼 폭(mm)">${widths.map((w) =>
      `<button type="button" value="${w}">${w}</button>`).join('')}</div>
    <div class="picked" aria-live="polite"></div>`;

  const show = (p) => {
    const same = sinks.filter((s) => s.width === p.width);
    box.querySelector('.stage-item').style.width = `${(p.width / max) * 100}%`;
    box.querySelector('.dim span').textContent = `${p.width}mm`;
    const img = box.querySelector('.stage img');
    img.src = p.cutout; img.alt = p.model;
    box.querySelectorAll('.widths button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.value) === p.width)));
    box.querySelector('.models').innerHTML = same.length < 2 ? '' : same.map((s) =>
      `<button type="button" value="${esc(s.id)}" aria-pressed="${s === p}">${esc(s.model)}</button>`).join('');
    box.querySelector('.picked').innerHTML = `<div class="picked-name"><strong>${esc(p.model)}</strong>${nameLine(p)}</div>
      <div class="picked-buy">${prices(p)}<a class="btn-main" href="${link(p)}">상세 규격</a></div>`;
  };
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.closest('.widths')) { show(sinks.find((s) => s.width === Number(b.value))); return; }
    const id = b.value;
    show(sinks.find((s) => s.id === id));
    box.querySelector(`.models [value="${CSS.escape(id)}"]`)?.focus();
  });
  show(sinks.find((s) => s.width === widths[0]));
}
