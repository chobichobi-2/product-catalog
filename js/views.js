// 제품 데이터를 HTML로 바꾸는 함수 모음(목록 카드, 상세). 상태를 갖지 않는다.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const won = (n) => (typeof n === 'number' ? `${n.toLocaleString('ko-KR')}원` : '가격 문의');
export const link = (p) => `#${encodeURIComponent(p.id)}`;
// 목록 화면 주소. 예: listLink({ category: 'sink' }) → #products?category=sink
export const listLink = (filter = {}) => {
  const query = new URLSearchParams(Object.entries(filter).filter(([, v]) => v)).toString();
  return `#products${query ? `?${query}` : ''}`;
};
export const path = (items) => `<ol>${items.map(([t, href]) =>
  `<li>${href ? `<a href="${esc(href)}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`}</li>`).join('')}</ol>`;

export const prices = (p) => `<ul class="prices">${p.prices.map((x) => `
  <li>${x.label ? `<span class="price-label">${esc(x.label)}</span>` : ''}
    <strong>${won(x.amount)}</strong>${x.note ? `<span class="price-note">(${esc(x.note)})</span>` : ''}</li>`).join('')}</ul>`;

const badge = (p) => (p.badge ? `<span class="badge">${esc(p.badge)}</span>` : '');
const brand = (p) => (p.brand ? `<p class="brand-name">${esc(p.brand)}</p>` : '');
// 품번이 따로 없는 제품(배수구)은 모델명과 제품명이 같아 한 번만 쓴다.
export const nameLine = (p) => (p.name !== p.model ? `<p class="name">${esc(p.name)}</p>` : '');

const rows = (list) => (list || []).map((s) =>
  `<div><dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd></div>`).join('');
const notes = (p) => (p.notes || []).map((n) => `<p class="note">※ ${esc(n)}</p>`).join('');
const figure = (f, cls = '') => `<figure class="${cls}">
  <img src="${esc(f.src)}" alt="${esc(f.caption)}" loading="lazy"><figcaption>${esc(f.caption)}</figcaption></figure>`;

const INSTALL = { under: '언더', inset: '인셋' };
function summary(p) {
  return [(p.install || []).map((i) => INSTALL[i]).join('·'), outer(p)].filter(Boolean).join(' / ');
}

const size = (p, label) => (p.sizes || []).find((s) => s.label === label)?.value;
export const outer = (p) => size(p, '외관 사이즈');
export const inner = (p) => size(p, '내부 사이즈');
export const cutting = (p) => size(p, '커팅 사이즈') || size(p, '상판 따내기 사이즈');

// 규격표 보기. 값이 하나도 없는 열은 뺀다.
export function specTable(products) {
  const cols = [
    ['제품명', (p) => p.name !== p.model && p.name],
    ['타입', (p) => (p.install || []).map((i) => INSTALL[i]).join('·')],
    ['외관', outer], ['내부', inner], ['커팅', cutting],
  ].filter(([, get]) => products.some(get));
  const price = (p) => p.prices.map((x) => `<span>${x.label ? `${esc(x.label)} ` : ''}<strong>${won(x.amount)}</strong>${x.note ? ` (${esc(x.note)})` : ''}</span>`).join('');
  return `<table class="spec-table"><thead><tr><th scope="col">모델</th>${cols.map(([t]) => `<th scope="col">${t}</th>`).join('')}<th scope="col">가격</th></tr></thead>
    <tbody>${products.map((p) => `<tr><th scope="row"><a href="${link(p)}">${esc(p.model)}</a></th>
      ${cols.map(([, get]) => `<td>${esc(get(p) || '-')}</td>`).join('')}<td class="cell-price">${price(p)}</td></tr>`).join('')}</tbody></table>`;
}

// 분류를 고르지 않은 전체 목록은 분류별 제목으로 나눈다.
export const groupedCards = (products, categories) => categories.map((c) => {
  const list = products.filter((p) => p.category === c.id);
  return list.length ? `<li class="group"><h2>${esc(c.name)}</h2></li>${list.map(card).join('')}` : '';
}).join('');

export function card(p) {
  const sum = summary(p);
  // .print-only 는 인쇄할 때만 보인다(css/print.css).
  return `<li class="card${p.compare ? ' card-wide' : ''}">
    <a href="${link(p)}">
      <div class="photo"><img src="${esc(p.photo)}" alt="${esc(p.model)}" loading="lazy">${badge(p)}</div>
      <div class="card-body">
        ${brand(p)}<h3>${esc(p.model)}</h3>${nameLine(p)}
        ${sum ? `<p class="summary">${esc(sum)}</p>` : ''}${prices(p)}
        <dl class="print-only specs">${rows(p.specs)}${rows(p.sizes)}</dl>
        ${p.notes ? `<div class="print-only">${notes(p)}</div>` : ''}
      </div>
    </a>
    ${p.compare ? `<div class="print-only">${compareTable(p.compare)}</div>` : ''}
  </li>`;
}

// values가 1개면 모든 모델 공통 값으로 보고 칸을 합친다.
function compareTable({ models, rows: list }) {
  const body = list.map((r, i) => {
    const first = i === 0 || list[i - 1].group !== r.group;
    const next = list.slice(i).findIndex((x) => x.group !== r.group);
    const n = next === -1 ? list.length - i : next;
    const head = first ? `<th scope="rowgroup" rowspan="${n}"${r.label ? '' : ' colspan="2"'}>${esc(r.group)}</th>` : '';
    const label = r.label ? `<th scope="row">${esc(r.label)}</th>` : '';
    const cells = r.values.length === 1
      ? `<td colspan="${models.length}">${esc(r.values[0])}</td>`
      : r.values.map((v) => `<td>${esc(v)}</td>`).join('');
    return `<tr>${head}${label}${cells}</tr>`;
  }).join('');
  return `<table class="compare"><caption>모델 비교</caption>
    <thead><tr><th colspan="2" scope="col">구분</th>${models.map((m) => `<th scope="col">${esc(m).replace('-', '-<wbr>')}</th>`).join('')}</tr></thead>
    <tbody>${body}</tbody></table>`;
}

const section = (title, html) => (html ? `<section><h2>${title}</h2>${html}</section>` : '');

export function detail(p, { company, categories, related }) {
  const cat = categories.find((c) => c.id === p.category);
  const specs = rows(p.specs);
  const sizes = rows(p.sizes);
  const drawings = section('도면', (p.drawings || []).map((d) => figure(d, 'drawing')).join(''));
  const beside = !specs && !sizes; // 표가 없으면 빈 오른쪽 칸에 도면을 둔다
  return `<article class="detail">
    <div class="detail-bar">
      <nav class="path" aria-label="현재 위치">${path([['홈', '#'], ['제품', listLink()], ...(cat ? [[cat.name, listLink({ category: cat.id })]] : []), [p.model]])}</nav>
      <button type="button" class="btn" data-print>인쇄</button>
    </div>
    <div class="detail-cols">
      <div class="detail-media">
        <div class="photo"><img src="${esc(p.photo)}" alt="${esc(p.model)}">${badge(p)}</div>
        ${p.gallery ? `<div class="gallery">${p.gallery.map((g) => figure(g)).join('')}</div>` : ''}
      </div>
      <div class="detail-info">
        ${brand(p)}<h1 id="detail-title" tabindex="-1">${esc(p.model)}</h1>${nameLine(p)}${prices(p)}
        ${company.phone ? `<a class="call" href="tel:${esc(company.phone.replace(/[^0-9+]/g, ''))}">전화 상담 ${esc(company.phone)}</a>` : ''}
        ${p.features ? `<ul class="features">${p.features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
        ${section('사이즈', sizes && `<dl class="specs">${sizes}</dl>`)}
        ${section('사양', specs && `<dl class="specs">${specs}</dl>`)}
        ${notes(p)}${beside ? drawings : ''}
      </div>
    </div>
    ${p.compare ? section('모델 비교', compareTable(p.compare)) : ''}
    ${beside ? '' : drawings}
    <dl class="print-only company">${companyRows(company)}</dl>
  </article>
  ${related.length ? `<aside class="related"><div class="block-head"><h2>${cat ? `다른 ${esc(cat.name)}` : '다른 제품'}</h2>
    <a class="link" href="${esc(listLink({ category: p.category }))}">전체 보기</a></div>
    <ul class="grid">${related.map(card).join('')}</ul></aside>` : ''}`;
}

export const companyRows = ({ name, phone, address, hours }) =>
  [['상호', name], ['연락처', phone], ['주소', address], ['영업시간', hours]]
    .filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
