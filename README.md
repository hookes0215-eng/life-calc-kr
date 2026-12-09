# 생활계산소 (life-calc-kr)

한국어 생활·금융 계산기 모음입니다. 2026년 법령·고시 기준 요율을 반영했고, 계산기마다 공식 설명과 자주 묻는 질문을 함께 두었습니다. 빌드 도구 없이 정적 HTML·CSS·JS만으로 동작하며 GitHub Pages로 배포됩니다.

- 배포 주소: https://hookes0215-eng.github.io/life-calc-kr/
- 구성: 계산기 5종 + 소개·계산 기준 + 개인정보처리방침

## 계산기

| 페이지 | 내용 |
| --- | --- |
| `salary.html` | 연봉 실수령액 (4대보험·근로소득세, 2026/2027 요율) |
| `unemployment.html` | 실업급여 모의 계산 (소정급여일수, 상한·하한) |
| `loan.html` | 대출 이자 (원리금균등·원금균등·만기일시 비교) |
| `car-tax.html` | 자동차세·연납 (배기량, 차령 경감, 지방교육세, 연납 공제) |
| `margin.html` | 판매 마진·부가세 (스마트스토어 수수료, 손익분기 판매가) |

## 구조

```
index.html            허브(계산기 목록, 2026년 변경점)
salary.html ...       계산기 페이지 (본문 콘텐츠 + FAQ + JSON-LD)
about.html            소개·계산 기준·출처
privacy.html          개인정보처리방침
404.html
assets/style.css      공통 스타일
assets/calc-core.js   계산 엔진 (순수 함수, DOM 의존 없음)
assets/app.js         입력 처리·결과 렌더링
robots.txt, sitemap.xml, .nojekyll
```

## 요율 업데이트 방법

1. `assets/calc-core.js`의 상수를 수정합니다.
   - `SALARY_RATES` — 연도별 국민연금·건강보험·장기요양·고용보험 요율, 기준소득월액 상·하한
   - `UNEMP` — 최저임금, 기초일액 상한, 1일 상한액
   - `CAR_RATE`, `carTaxReduction` — cc당 세율, 차령 경감률
   - `MGMT_RATES` — 주문관리수수료 등급
2. 해당 페이지의 `<meta name="description">`, 요율 표, FAQ 문구를 새 기준으로 고칩니다.
3. `sitemap.xml`의 `lastmod`를 갱신하고 커밋합니다.

계산 엔진은 `module.exports`도 지원하므로 Node 환경에서 단위 테스트에 사용할 수 있습니다.

```js
const L = require('./assets/calc-core.js');
L.salaryTax({ annualSalary: 40000000, dependents: 1, monthlyNonTaxable: 200000, year: 2026 });
```

## 배포

GitHub Pages(`main` 브랜치 루트)로 배포합니다. `.nojekyll` 파일이 있어 Jekyll 처리를 건너뜁니다.

1. 저장소 → Settings → Pages
2. Build and deployment → Source: **Deploy from a branch**
3. Branch: **main**, 폴더: **/ (root)** → Save
4. 1~2분 뒤 https://hookes0215-eng.github.io/life-calc-kr/ 확인

### 커스텀 도메인 연결 (애드센스 승인을 위해 권장)

`github.io` 하위 주소는 애드센스 승인이 어렵습니다. 도메인을 준비했다면:

1. DNS에 `CNAME` 레코드 추가: `www` → `hookes0215-eng.github.io` (루트 도메인은 A 레코드 185.199.108.153 등)
2. 저장소 Settings → Pages → Custom domain 입력 후 Save, **Enforce HTTPS** 체크
3. 저장소 루트에 `CNAME` 파일이 자동 생성됩니다. `sitemap.xml`, `robots.txt`, 각 페이지의 `canonical`·`og:url` 주소를 새 도메인으로 바꿉니다.
4. 애드센스 승인 후 `ads.txt`(`google.com, pub-XXXXXXXX, DIRECT, f08c47fec0942fa0`)를 루트에 추가합니다.

## 주의

계산 결과는 참고용 근사치입니다. 실제 세액·보험료·수급액·고지액은 관계 기관의 결정과 고지에 따릅니다. 자세한 근거와 한계는 `about.html`에 정리되어 있습니다.
