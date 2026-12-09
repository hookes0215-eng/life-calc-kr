/*!
 * 생활계산소 — 계산 엔진 (순수 함수)
 * 브라우저에서는 window.LifeCalc 로, 테스트에서는 module.exports 로 노출됩니다.
 * 모든 계산은 참고용 근사치이며, 실제 고지·정산 금액과 다를 수 있습니다.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  else { root.LifeCalc = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var won = function (n) { return isFinite(n) ? Math.round(n) : 0; };
  var floorWon = function (n) { return isFinite(n) ? Math.floor(n) : 0; };
  var clamp = function (n, lo, hi) { return Math.min(Math.max(n, lo), hi); };
  var num = function (v) { var n = Number(v); return isFinite(n) ? n : 0; };

  /* ─────────────────────────────────────────────
   * 1. 연봉 실수령액 (2026 / 2027)
   * ───────────────────────────────────────────── */
  var SALARY_RATES = {
    2026: {
      label: '2026년',
      pension: 0.0475,       // 국민연금 근로자 4.75% (총 9.5%)
      health: 0.03595,       // 건강보험 근로자 3.595% (총 7.19%)
      ltcRatio: 0.1314,      // 장기요양 = 건강보험료 × 13.14%
      employment: 0.009,     // 고용보험(실업급여) 근로자 0.9%
      pensionMin: 410000,
      pensionMax: 6590000,
      note: '2026년 요율은 확정치입니다.'
    },
    2027: {
      label: '2027년',
      pension: 0.05,         // 국민연금 근로자 5.0% (총 10%) — 법률 확정
      health: 0.03595,       // 건강보험 7.19% 동결
      ltcRatio: 0.1390,      // 장기요양 = 건강보험료 × 13.90%
      employment: 0.010,     // 고용보험 근로자 1.0% — 정부안(시행령 개정 전)
      pensionMin: 410000,
      pensionMax: 6590000,
      note: '2027년 고용보험 1.0%는 정부안으로, 시행령 확정 전입니다.'
    }
  };

  function earnedIncomeDeduction(gross) {
    var d;
    if (gross <= 5000000) { d = gross * 0.7; }
    else if (gross <= 15000000) { d = 3500000 + (gross - 5000000) * 0.4; }
    else if (gross <= 45000000) { d = 7500000 + (gross - 15000000) * 0.15; }
    else if (gross <= 100000000) { d = 12000000 + (gross - 45000000) * 0.05; }
    else { d = 14750000 + (gross - 100000000) * 0.02; }
    return Math.min(d, 20000000, gross);
  }

  var TAX_BRACKETS = [
    [14000000, 0.06, 0],
    [50000000, 0.15, 840000],
    [88000000, 0.24, 6240000],
    [150000000, 0.35, 15360000],
    [300000000, 0.38, 37060000],
    [500000000, 0.40, 94060000],
    [1000000000, 0.42, 174060000],
    [Infinity, 0.45, 384060000]
  ];

  function incomeTaxOf(base) {
    for (var i = 0; i < TAX_BRACKETS.length; i++) {
      var b = TAX_BRACKETS[i];
      if (base <= b[0]) {
        var lower = i === 0 ? 0 : TAX_BRACKETS[i - 1][0];
        return b[2] + (base - lower) * b[1];
      }
    }
    return 0;
  }

  function earnedTaxCreditLimit(gross) {
    if (gross <= 33000000) { return 740000; }
    if (gross <= 70000000) { return Math.max(660000, 740000 - (gross - 33000000) * 0.008); }
    if (gross <= 120000000) { return Math.max(500000, 660000 - (gross - 70000000) * 0.5); }
    return Math.max(200000, 500000 - (gross - 120000000) * 0.5);
  }

  function salaryTax(input) {
    var year = input.year === 2027 ? 2027 : 2026;
    var r = SALARY_RATES[year];
    var annual = Math.max(0, num(input.annualSalary));
    var dependents = Math.max(1, Math.round(num(input.dependents) || 1));
    var monthlyGross = annual / 12;
    var nonTaxable = clamp(num(input.monthlyNonTaxable), 0, monthlyGross);
    var taxableMonthly = monthlyGross - nonTaxable;          // 보수월액
    var pensionBase = clamp(taxableMonthly, r.pensionMin, r.pensionMax);

    var pension = floorWon(pensionBase * r.pension);
    var health = floorWon(taxableMonthly * r.health);
    var ltc = floorWon(health * r.ltcRatio);
    var employment = floorWon(taxableMonthly * r.employment);
    var insurance = pension + health + ltc + employment;

    var grossYear = Math.round(taxableMonthly) * 12;         // 총급여(비과세 제외)
    var earnedDed = earnedIncomeDeduction(grossYear);
    var earnedIncome = grossYear - earnedDed;
    var personalDed = 1500000 * dependents;
    var pensionDed = pension * 12;
    var otherInsDed = (health + ltc + employment) * 12;
    var taxBaseRaw = Math.max(0, earnedIncome - personalDed - pensionDed - otherInsDed);
    var taxBase = Math.floor(taxBaseRaw / 1000) * 1000;

    var calculatedTax = incomeTaxOf(taxBase);
    var creditCalc = calculatedTax <= 1300000
      ? calculatedTax * 0.55
      : 715000 + (calculatedTax - 1300000) * 0.3;
    var creditLimit = earnedTaxCreditLimit(grossYear);
    var earnedCredit = Math.min(creditCalc, creditLimit);
    var standardCredit = Math.min(130000, Math.max(0, calculatedTax - earnedCredit));
    var determined = Math.max(0, calculatedTax - earnedCredit - standardCredit);
    determined = Math.round(determined / 10) * 10;
    var localTax = Math.floor(determined * 0.1);

    var monthlyIncomeTax = Math.round(determined / 12);
    var monthlyLocalTax = Math.round(localTax / 12);
    var netMonthly = monthlyGross - insurance - monthlyIncomeTax - monthlyLocalTax;

    return {
      year: year,
      rates: r,
      annualSalary: annual,
      monthlyGross: monthlyGross,
      monthlyNonTaxable: nonTaxable,
      taxableMonthly: taxableMonthly,
      pensionBase: pensionBase,
      pension: pension,
      health: health,
      ltc: ltc,
      employment: employment,
      insurance: insurance,
      grossYear: grossYear,
      earnedDeduction: earnedDed,
      earnedIncome: earnedIncome,
      personalDeduction: personalDed,
      pensionDeduction: pensionDed,
      otherInsuranceDeduction: otherInsDed,
      taxBase: taxBase,
      calculatedTax: calculatedTax,
      earnedCredit: earnedCredit,
      standardCredit: standardCredit,
      determinedTax: determined,
      localTax: localTax,
      monthlyIncomeTax: monthlyIncomeTax,
      monthlyLocalTax: monthlyLocalTax,
      netMonthly: netMonthly,
      netAnnual: netMonthly * 12,
      deductionRatio: monthlyGross > 0 ? (monthlyGross - netMonthly) / monthlyGross : 0
    };
  }

  function salaryTable(input) {
    var list = [30000000, 40000000, 50000000, 60000000, 80000000, 100000000];
    return list.map(function (annual) {
      var r = salaryTax({
        annualSalary: annual,
        dependents: input.dependents,
        monthlyNonTaxable: input.monthlyNonTaxable,
        year: input.year
      });
      return { annual: annual, netMonthly: r.netMonthly, netAnnual: r.netAnnual, insurance: r.insurance, tax: r.monthlyIncomeTax + r.monthlyLocalTax };
    });
  }

  /* ─────────────────────────────────────────────
   * 2. 실업급여(구직급여)
   * ───────────────────────────────────────────── */
  var UNEMP = {
    2026: { minWage: 10320, capBaseDaily: 113500, capDaily: 68100, label: '2026년' },
    2027: { minWage: 10700, capBaseDaily: 113500, capDaily: 68100, label: '2027년' }
  };

  function benefitDays(insuredYears, age50) {
    if (insuredYears < 1) { return 120; }
    if (insuredYears < 3) { return age50 ? 180 : 150; }
    if (insuredYears < 5) { return age50 ? 210 : 180; }
    if (insuredYears < 10) { return age50 ? 240 : 210; }
    return age50 ? 270 : 240;
  }

  function unemployment(input) {
    var year = input.year === 2027 ? 2027 : 2026;
    var cfg = UNEMP[year];
    var hours = clamp(num(input.dailyHours) || 8, 1, 8);
    var monthlyWage = Math.max(0, num(input.monthlyWage));
    var insuredYears = Math.max(0, num(input.insuredYears));
    var age50 = !!input.age50;

    var avgDaily = monthlyWage / 30;                        // 이직 전 3개월 평균임금의 1일분(근사)
    var cappedBase = Math.min(avgDaily, cfg.capBaseDaily);
    var rawDaily = cappedBase * 0.6;
    var floorDaily = Math.round(cfg.minWage * hours * 0.8);
    var applied = '60%';
    var daily = Math.min(rawDaily, cfg.capDaily);
    if (rawDaily >= cfg.capDaily) { applied = '상한'; }
    if (daily < floorDaily) { daily = floorDaily; applied = '하한'; }
    daily = Math.round(daily);

    var days = benefitDays(insuredYears, age50);
    var total = daily * days;
    var monthlyApprox = daily * 30;

    return {
      year: year,
      label: cfg.label,
      minWage: cfg.minWage,
      hours: hours,
      avgDaily: avgDaily,
      capBaseDaily: cfg.capBaseDaily,
      capDaily: cfg.capDaily,
      floorDaily: floorDaily,
      daily: daily,
      applied: applied,
      days: days,
      total: total,
      monthlyApprox: monthlyApprox,
      age50: age50,
      repeating: input.repeating || 0
    };
  }

  /* ─────────────────────────────────────────────
   * 3. 대출 이자
   * ───────────────────────────────────────────── */
  function buildSchedule(principal, monthlyRate, months, method) {
    var rows = [];
    var balance = principal;
    var i, interest, principalPart, payment;

    if (method === 'equalPayment') {
      payment = monthlyRate === 0
        ? principal / months
        : principal * monthlyRate / (1 - Math.pow(1 + monthlyRate, -months));
      for (i = 1; i <= months; i++) {
        interest = balance * monthlyRate;
        principalPart = payment - interest;
        if (i === months) { principalPart = balance; payment = principalPart + interest; }
        balance = Math.max(0, balance - principalPart);
        rows.push({ month: i, payment: payment, interest: interest, principal: principalPart, balance: balance });
      }
    } else if (method === 'equalPrincipal') {
      var fixedPrincipal = principal / months;
      for (i = 1; i <= months; i++) {
        interest = balance * monthlyRate;
        principalPart = i === months ? balance : fixedPrincipal;
        balance = Math.max(0, balance - principalPart);
        rows.push({ month: i, payment: principalPart + interest, interest: interest, principal: principalPart, balance: balance });
      }
    } else { // bullet
      for (i = 1; i <= months; i++) {
        interest = balance * monthlyRate;
        principalPart = i === months ? principal : 0;
        rows.push({ month: i, payment: interest + principalPart, interest: interest, principal: principalPart, balance: i === months ? 0 : principal });
      }
    }
    return rows;
  }

  function loanSummary(principal, annualRate, months, method) {
    var monthlyRate = annualRate / 100 / 12;
    var rows = buildSchedule(principal, monthlyRate, months, method);
    var totalInterest = 0, totalPayment = 0;
    rows.forEach(function (r) { totalInterest += r.interest; totalPayment += r.payment; });
    var first = rows[0] || { payment: 0, interest: 0 };
    var last = rows[rows.length - 1] || { payment: 0, interest: 0 };
    var maxPayment = rows.reduce(function (m, r) { return Math.max(m, r.payment); }, 0);
    return {
      method: method,
      monthlyPayment: first.payment,
      firstPayment: first.payment,
      lastPayment: last.payment,
      maxPayment: maxPayment,
      totalInterest: totalInterest,
      totalPayment: totalPayment,
      rows: rows
    };
  }

  function loan(input) {
    var principal = Math.max(0, num(input.principal));
    var annualRate = clamp(num(input.annualRate), 0, 100);
    var months = Math.round(clamp(num(input.months) || 12, 1, 600));
    var method = input.method || 'equalPayment';
    var all = {
      equalPayment: loanSummary(principal, annualRate, months, 'equalPayment'),
      equalPrincipal: loanSummary(principal, annualRate, months, 'equalPrincipal'),
      bullet: loanSummary(principal, annualRate, months, 'bullet')
    };
    return {
      principal: principal,
      annualRate: annualRate,
      months: months,
      method: method,
      selected: all[method] || all.equalPayment,
      all: all
    };
  }

  /* ─────────────────────────────────────────────
   * 4. 자동차세 · 연납
   * ───────────────────────────────────────────── */
  var CAR_RATE = function (cc) {
    if (cc <= 1000) { return 80; }
    if (cc <= 1600) { return 140; }
    return 200;
  };

  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function daysInYear(y) { return isLeap(y) ? 366 : 365; }
  function daysFrom(y, m, d) { // m: 1~12, 해당 연도 말일까지 남은 일수(포함)
    var start = Date.UTC(y, m - 1, d);
    var end = Date.UTC(y + 1, 0, 1);
    return Math.round((end - start) / 86400000);
  }

  function carTaxReduction(age) {
    if (age < 3) { return 0; }
    return Math.min((age - 2) * 0.05, 0.5);
  }

  function carTax(input) {
    var year = input.year === 2027 ? 2027 : 2026;
    var cc = Math.max(0, Math.round(num(input.cc)));
    var ev = !!input.ev;
    var regYear = Math.round(num(input.regYear)) || year;
    var regMonth = clamp(Math.round(num(input.regMonth)) || 1, 1, 12);
    var prepay = input.prepay || 'none';

    var annualBase = ev ? 100000 : cc * CAR_RATE(cc);
    var age1 = regMonth <= 6 ? year - regYear + 1 : year - regYear;      // 1기분 차령
    var age2 = regMonth <= 6 ? year - regYear + 1 : year - regYear + 1;  // 2기분 차령
    var red1 = ev ? 0 : carTaxReduction(age1);
    var red2 = ev ? 0 : carTaxReduction(age2);

    var base1 = annualBase / 2 * (1 - red1);
    var base2 = annualBase / 2 * (1 - red2);
    var taxTotal = base1 + base2;
    var edu = taxTotal * 0.3;
    var total = taxTotal + edu;

    var discount = 0, discountEdu = 0;
    if (prepay === 'jan') {
      discount = taxTotal * (daysFrom(year, 2, 1) / daysInYear(year)) * 0.05;
    } else if (prepay === 'mar') {
      discount = taxTotal * (daysFrom(year, 4, 1) / daysInYear(year)) * 0.05;
    } else if (prepay === 'jun') {
      discount = base2 * 0.05;
    } else if (prepay === 'sep') {
      discount = base2 * (daysFrom(year, 10, 1) / 184) * 0.05;
    }
    discountEdu = discount * 0.3;
    var payWithPrepay = total - discount - discountEdu;

    return {
      year: year,
      cc: cc,
      ev: ev,
      ccRate: ev ? 0 : CAR_RATE(cc),
      annualBase: annualBase,
      age1: age1,
      age2: age2,
      reduction1: red1,
      reduction2: red2,
      base1: base1,
      base2: base2,
      taxTotal: taxTotal,
      edu: edu,
      total: total,
      prepay: prepay,
      discount: discount,
      discountEdu: discountEdu,
      payWithPrepay: payWithPrepay,
      effectiveDiscount: total > 0 ? (discount + discountEdu) / total : 0
    };
  }

  /* ─────────────────────────────────────────────
   * 5. 판매 마진 · 부가세
   * ───────────────────────────────────────────── */
  var MGMT_RATES = {
    zero: { label: '영세 (연 매출 3억 이하)', rate: 1.947 },
    small1: { label: '중소1 (3억~5억)', rate: 2.563 },
    small2: { label: '중소2 (5억~10억)', rate: 2.728 },
    small3: { label: '중소3 (10억~30억)', rate: 3.003 },
    normal: { label: '일반 (30억 이상)', rate: 3.63 }
  };

  function marginAt(price, shipping, cost, realShipping, salesFeeRate, mgmtFeeRate, other) {
    var payment = price + shipping;
    var supply = payment / 1.1;
    var salesFee = payment * (salesFeeRate / 100) * 1.1;    // 부가세 별도 요율 → 10% 가산
    var mgmtFee = payment * (mgmtFeeRate / 100);            // 부가세 포함 요율
    var settlement = payment - salesFee - mgmtFee;
    var salesVat = payment - supply;
    var costVat = cost / 11;
    var shipVat = realShipping / 11;
    var otherVat = other / 11;
    var feeVat = salesFee - salesFee / 1.1;
    var mgmtVat = mgmtFee - mgmtFee / 1.1;
    var vatPayable = salesVat - costVat - shipVat - otherVat - feeVat - mgmtVat;
    var net = supply - cost / 1.1 - realShipping / 1.1 - other / 1.1
      - (salesFee / 1.1) - (mgmtFee / 1.1);
    return {
      payment: payment,
      supply: supply,
      salesFee: salesFee,
      mgmtFee: mgmtFee,
      settlement: settlement,
      salesVat: salesVat,
      costVat: costVat,
      feeVat: feeVat,
      mgmtVat: mgmtVat,
      vatPayable: vatPayable,
      net: net,
      marginRate: supply > 0 ? net / supply : 0
    };
  }

  function margin(input) {
    var price = Math.max(0, num(input.price));
    var shipping = Math.max(0, num(input.shipping));
    var cost = Math.max(0, num(input.cost));
    var realShipping = Math.max(0, num(input.realShipping));
    var salesFeeRate = clamp(num(input.salesFeeRate), 0, 30);
    var mgmtKey = MGMT_RATES[input.mgmtGrade] ? input.mgmtGrade : 'zero';
    var mgmtFeeRate = MGMT_RATES[mgmtKey].rate;
    var other = Math.max(0, num(input.other));

    var result = marginAt(price, shipping, cost, realShipping, salesFeeRate, mgmtFeeRate, other);

    // 손익분기 판매가: 순수익이 0이 되는 가격 (이분법)
    var lo = 0, hi = Math.max(price * 3, (cost + realShipping + other) * 5, 10000);
    for (var k = 0; k < 60; k++) {
      var mid = (lo + hi) / 2;
      if (marginAt(mid, shipping, cost, realShipping, salesFeeRate, mgmtFeeRate, other).net < 0) { lo = mid; }
      else { hi = mid; }
    }
    result.bep = hi;

    result.price = price;
    result.shipping = shipping;
    result.cost = cost;
    result.realShipping = realShipping;
    result.other = other;
    result.salesFeeRate = salesFeeRate;
    result.mgmtFeeRate = mgmtFeeRate;
    result.mgmtLabel = MGMT_RATES[mgmtKey].label;
    return result;
  }

  return {
    salaryTax: salaryTax,
    salaryTable: salaryTable,
    salaryRates: SALARY_RATES,
    unemployment: unemployment,
    benefitDays: benefitDays,
    loan: loan,
    carTax: carTax,
    carTaxRate: CAR_RATE,
    margin: margin,
    mgmtRates: MGMT_RATES,
    _internal: {
      earnedIncomeDeduction: earnedIncomeDeduction,
      incomeTaxOf: incomeTaxOf,
      earnedTaxCreditLimit: earnedTaxCreditLimit,
      daysInYear: daysInYear
    }
  };
});
