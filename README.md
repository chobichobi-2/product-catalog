# 제품 카탈로그

싱크볼·수전·배수구·인덕션·바스케어 18종의 영업용 웹 카탈로그입니다. 빌드가 필요 없는 정적 사이트입니다.

## 구조

| 경로 | 내용 |
| --- | --- |
| `data/products.json` | **가격·사양·상호·연락처. 평소에는 이 파일만 고칩니다** |
| `images/` | 제품별로 자른 사진과 도면 |
| `source/` | 원본 이미지 (수정하지 않음) |
| `index.html` | 화면 뼈대 |
| `css/style.css`, `css/print.css` | 화면 / A4 인쇄 모양 |
| `js/app.js`, `js/views.js`, `js/filter.js` | 동작 / 화면 만들기 / 검색·필터 규칙 |
| `docs/확인필요.md` | 원본에서 불명확한 값 목록 |

## 내 컴퓨터에서 보기

`index.html`을 더블클릭하면 브라우저 보안 때문에 제품이 나오지 않습니다. 이 폴더에서 아래를 실행하고 <http://localhost:8000>을 엽니다.

```
python3 -m http.server 8000
```

## 가격 수정

`data/products.json`에서 모델명을 찾아 `amount` 숫자만 바꿉니다. 쉼표와 "원"은 넣지 않습니다.

```json
"prices": [
  { "amount": 125000 },
  { "label": "엠보타입", "amount": 245000 }
]
```

- `label`: 가격이 여러 개일 때 구분 이름 (생략 가능)
- `note`: 가격 뒤 괄호 문구. 예: `"설치비별도"` (생략 가능)
- 가격을 정하지 못했으면 `"amount": null` → "가격 문의"로 표시

## 제품 추가

1. 사진을 `images/모델명.jpg`로 넣습니다.
2. `products.json`의 `products`에서 비슷한 제품의 `{ ... }` 블록을 복사해 붙이고 값을 바꿉니다. 블록 사이에는 쉼표가 있어야 합니다. 목록은 파일에 적힌 순서대로 나옵니다.

| 항목 | 설명 |
| --- | --- |
| `id` | 주소에 쓰는 고유 값. 다른 제품과 겹치면 안 됨 |
| `category` | `sink` 싱크볼, `faucet` 수전, `drain` 배수구, `induction` 인덕션, `bathcare` 바스케어 |
| `model`, `name`, `prices`, `photo` | 모델명, 제품명, 가격, 사진 (필수) |
| `width` | 싱크볼 폭 필터용 숫자(외관 폭, mm). 외관 사이즈를 고치면 함께 수정 |
| `install` | 설치 타입 필터용. `["under"]`, `["inset"]`, 둘 다면 `["inset", "under"]` |
| `badge` | 사진 위 표시. 예: `"NEW"` |
| `features`, `notes` | 특징 목록, ※ 안내 문구 |
| `specs`, `sizes` | 사양·사이즈 표의 `label`(항목)과 `value`(값) |
| `drawings`, `gallery` | 도면, 구성품 사진 (`src`, `caption`) |
| `compare` | 모델 비교표. `values`가 1개면 모든 모델 공통으로 칸을 합침 |

없는 항목은 빼면 화면에도 나오지 않습니다.

## 상호·연락처

`products.json` 맨 위 `company`에 적으면 화면 위·아래와 인쇄물에 나옵니다. 빈 항목은 표시되지 않습니다.

## 인쇄

- 목록에서 **인쇄**: 현재 검색·필터 결과를 A4로 인쇄 (전체는 4장)
- 제품 상세에서 **인쇄**: 그 제품만 인쇄

## 문제가 생기면

"제품 정보를 불러오지 못했습니다"가 나오면 대부분 `products.json`의 쉼표나 따옴표 실수입니다. `python3 -m json.tool data/products.json`을 실행하면 틀린 줄을 알려 줍니다.
