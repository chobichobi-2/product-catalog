// 홈 구역(사이즈 찾기, 분류, 추천 제품, 비교 제품). 모두 products.json에서 만든다.
import { esc, won, link, prices, nameLine } from './views.js';

const $ = (s) => document.querySelector(s);
const byId = (data, id) => data.products.find((p) => p.id === id);

export function renderHome(data) {
  finder(data);
  categories(data);
  highlight(byId(data, data.home?.highlight));
  comparison(byId(data, data.home?.compare));
}

// 싱크볼 사진을 실제 폭 비율로 보여 준다. 사진은 제품 좌우 여백이 3%로 같아야 비율이 맞는다.
function finder(data) {
  const box = $('#finder');
  const sinks = data.products.filter((p) => p.width);
  if (!sinks.length) { box.hidden = true; return; }
  const widths = [...new Set(sinks.map((p) => p.width))].sort((a, b) => a - b);
  const max = widths.at(-1);
  let current = byId(data, data.home?.hero);
  if (!current?.width) current = sinks[0];

  box.innerHTML = `<div class="wrap finder-in">
    <div class="finder-text">
      <h1>폭 ${widths[0]}부터 ${max}까지,<br>자리에 맞는 싱크볼</h1>
      <p>폭을 고르면 실제 비율로 크기가 바뀝니다.</p>
    </div>
    <div class="stage"><div class="stage-item"><p class="dim"><span></span></p><img alt=""></div></div>
    <div class="finder-pick">
      <div class="widths" role="group" aria-label="싱크볼 폭(mm)">${widths.map((w) =>
        `<button type="button" value="${w}">${w}</button>`).join('')}</div>
      <div class="models" role="group" aria-label="모델"></div>
      <div class="picked" aria-live="polite"></div>
    </div>
  </div>`;

  const show = (p) => {
    current = p;
    const same = sinks.filter((s) => s.width === p.width);
    box.querySelector('.stage-item').style.width = `${(p.width / max) * 100}%`;
    box.querySelector('.dim span').textContent = `W ${p.width}mm`;
    const img = box.querySelector('.stage img');
    img.src = p.photo; img.alt = p.model;
    box.querySelectorAll('.widths button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.value) === p.width)));
    box.querySelector('.models').innerHTML = same.length < 2 ? '' : same.map((s) =>
      `<button type="button" value="${esc(s.id)}" aria-pressed="${s === p}">${esc(s.model)}</button>`).join('');
    box.querySelector('.picked').innerHTML = `<div><strong>${esc(p.model)}</strong>${nameLine(p)}</div>
      ${prices(p)}<a class="btn-main" href="${link(p)}">자세히 보기</a>`;
  };
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.closest('.widths')) show(sinks.find((s) => s.width === Number(b.value)));
    else { const id = b.value; show(byId(data, id)); box.querySelector(`.models [value="${CSS.escape(id)}"]`)?.focus(); }
  });
  show(current);
  // 폭이 많아 가로로 넘칠 때 선택한 폭이 보이게 한다.
  const strip = box.querySelector('.widths');
  strip.scrollLeft = strip.querySelector('[aria-pressed="true"]').offsetLeft - strip.offsetLeft - strip.clientWidth / 2;
}

function categories(data) {
  const tiles = data.categories.map((c) => {
    const list = data.products.filter((p) => p.category === c.id);
    if (!list.length) return '';
    const amounts = list.flatMap((p) => p.prices.map((x) => x.amount)).filter((n) => typeof n === 'number');
    return `<a class="tile" href="#products" data-filter="category=${esc(c.id)}">
      <img src="${esc(list[0].photo)}" alt="" loading="lazy">
      <span class="tile-text"><strong>${esc(c.name)}</strong>
      <span>${list.length}종${amounts.length ? `, ${won(Math.min(...amounts))}부터` : ''}</span></span></a>`;
  }).join('');
  const brands = [...new Set(data.products.map((p) => p.brand).filter(Boolean))];
  $('#categories').innerHTML = `<h2>무엇을 찾으세요?</h2><div class="tiles">${tiles}</div>
    ${brands.length > 1 ? `<div class="brands"><h3>브랜드로 보기</h3>${brands.map((b) =>
      `<button type="button" data-filter="brand=${esc(encodeURIComponent(b))}">${esc(b)}</button>`).join('')}</div>` : ''}`;
}

function highlight(p) {
  const box = $('#highlight');
  if (!p) { box.hidden = true; return; }
  const d = p.drawings?.[0];
  box.innerHTML = `<div class="wrap feature">
    <div class="feature-photo"><img src="${esc(p.photo)}" alt="${esc(p.model)}" loading="lazy"></div>
    <div class="feature-text">${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ''}
      <h2>${esc(p.name)}</h2><p class="model">${esc(p.model)}</p>${prices(p)}
      <a class="btn-main" href="${link(p)}">자세히 보기</a></div>
    ${d ? `<div class="feature-drawing"><img src="${esc(d.src)}" alt="${esc(d.caption)}" loading="lazy"></div>` : ''}
  </div>`;
}

function comparison(p) {
  const box = $('#compare');
  if (!p?.compare) { box.hidden = true; return; }
  box.innerHTML = `<div class="wrap versus">
    <div><h2>${esc(p.name)}</h2><p>${p.compare.models.map(esc).join('<br>')}</p>${prices(p)}
      <a class="btn-main" href="${link(p)}">모델 비교표 보기</a></div>
    <img src="${esc(p.photo)}" alt="${esc(p.model)}" loading="lazy"></div>`;
}
