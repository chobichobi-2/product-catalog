// 검색·필터 규칙. 화면과 무관한 순수 함수만 둔다.
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9가-힣]/g, '');
const band = (width) => Math.floor(width / 100) * 100;

// 제품 데이터에 있는 폭만 100mm 단위로 묶어 돌려준다. 예: [500, 600, 800, 900]
export const widthBands = (products) =>
  [...new Set(products.filter((p) => p.width).map((p) => band(p.width)))].sort((a, b) => a - b);

export function applyFilter(products, { q, category, width, install }) {
  const key = norm(q);
  return products.filter((p) =>
    (!category || p.category === category) &&
    (!key || norm(p.model).includes(key) || norm(p.name).includes(key)) &&
    (!width || (p.width && band(p.width) === Number(width))) &&
    (!install || (p.install || []).includes(install)));
}
