# 생활계산소 (life-calc-kr)

한국어 생활·금융 계산기 모음입니다. 2026년 법령·고시 기준 요율을 반영했고, 계산기마다 공식 설명과 자주 묻는 질문을 함께 두었습니다. 빌드 도구 없이 정적 HTML·CSS·JS만으로 동작하며 GitHub Pages로 배포됩니다.

- 배포 주소: https://hookes0215-eng.github.io/life-calc-kr/
- 구성: 계산기 16종 + 소개·계산 기준 + 개인정보처리방침

## 계산기

| 페이지 | 내용 |
| --- | --- |
| `salary.html` | 연봉 실수령액 (4대보험·근로소득세, 2026/2027 요율) |
| `unemployment.html` | 실업급여 모의 계산 (소정급여일수, 상한·하한) |
| `loan.html` | 대출 이자 (원리금균등·원금균등·만기일시 비교) |
| `car-tax.html` | 자동차세·연납 (배기량, 차령 경감, 지방교육세, 연납 공제) |
| `margin.html` | 판매 마진·부가세 (스마트스토어 수수료, 손익분기 판매가) |
| `freelancer-tax.html` | N잡·프리랜서 3.3% 원천징수·종합소득세 (수입 메모 포함) |
| `year-end-tax.html` | 연말정산 카드·의료비 공제 (25% 문턱, 한도, 환급 효과) |
| `real-income.html` | 실질소득 (물가상승률 반영, 구매력 변화) |
| `gift-inheritance-tax.html` | 상속·증여세 간편 계산 (공제·세율표) |
| `severance.html` | 퇴직금 (평균임금, 3개월 임금, 통상임금 하한) |
| `weekly-holiday.html` | 주휴수당 (주 15시간·개근 요건, 월 환산) |
| `parental-leave.html` | 육아휴직급여 (1~3·4~6·7개월~, 6+6 제도) |
| `social-insurance.html` | 4대보험료 (근로자·사업주 부담 분리) |
| `deposit-interest.html` | 예·적금 만기 세후 이자 (예금 단리·적금 적립식) |
| `rent-convert.html` | 전·월세 전환율 (법정 상한 비교) |
| `used-car-tax.html` | 중고차 취득세 (신고가액·시가표준액, 경차 감면) |

## 구조

```
index.html            허브(카테고리별 계산기 목록, 2026년 변경점)
salary.html ...       계산기 페이지 (본문 콘텐츠 + FAQ + JSON-LD)
about.html            소개·계산 기준·출처
privacy.html          개인정보처리방침
404.html
assets/style.css      공통 스타일
assets/calc-core.js   계산 엔진 (순수 함수, DOM 의존 없음)
assets/app.js         입력 처리·결과 렌더링
robots.txt, sitemap.xml, .nojekyll
```

기존 5종(salary·unemployment·loan·car-tax·margin)은 `assets/calc-core.js` + `assets/app.js`의 공통 엔진을 쓰고, 이후 추가된 계산기(freelancer-tax 포함 11종)는 페이지 안에 계산 스크립트를 직접 담은 독립형입니다. 두 방식 모두 서버 없이 브라우저에서만 계산합니다.

## 요율 업데이트 방법

1. `assets/calc-core.js`의 상수를 수정합니다.
   - `SALARY_RATES` — 연도별 국민연금·건강보험·장기요양·고용보험 요율, 기준소득월액 상·하한
   - `UNEMP` — 최저임금, 기초일액 상한, 1일 상한액
   - `CAR_RATE`, `carTaxReduction` — cc당 세율, 차령 경감률
   - `MGMT_RATES` — 주문관리수수료 등급
2. 독립형 계산기는 각 페이지의 상수(`NP_MIN`, `NP_MAX`, `HI_RATE`, `MIN_WAGE`, `SIXSIX` 등)를 고칩니다.
3. 해당 페이지의 `<meta name="description">`, 요율 표, FAQ 문구를 새 기준으로 고칩니다.
4. `sitemap.xml`의 `lastmod`를 갱신하고 커밋합니다.
