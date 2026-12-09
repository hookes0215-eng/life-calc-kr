/*!
 * 생활계산소 — 화면 동작 (입력 처리 · 결과 렌더링)
 */
(function () {
  'use strict';

  var L = window.LifeCalc;

  function num(v) {
    if (typeof v === 'number') { return v; }
    var n = Number(String(v == null ? '' : v).replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function money(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
  function plain(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function wonPlain(n) { return Math.max(0, Math.round(n)).toLocaleString('ko-KR'); }
  function pct(n, d) { return (n * 100).toFixed(d == null ? 2 : d) + '%'; }
  function $(id) { return document.getElementById(id); }
  function setText(id, text) { var el = $(id); if (el) { el.textContent = text; } }
  function setHTML(id, html) { var el = $(id); if (el) { el.innerHTML = html; } }
  function val(id) { var el = $(id); return el ? num(el.value) : 0; }
  function checked(name) { var el = document.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : ''; }

  /* 입력값에 천 단위 쉼표 */
  function attachNumberFormat(el) {
    if (!el) { return; }
    var fmt = function () {
      var raw = el.value.replace(/[^0-9.]/g, '');
      var parts = raw.split('.');
      var intPart = parts.shift() || '';
      var dec = parts.length ? '.' + parts.join('').slice(0, 2) : '';
      intPart = intPart.replace(/^0+(?=\d)/, '');
      var formatted = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + dec;
      if (formatted !== el.value) {
        var caret = el.selectionStart || 0;
        var digitsBefore = el.value.slice(0, caret).replace(/[^0-9.]/g, '').length;
        el.value = formatted;
        var count = 0, pos = 0;
        for (; pos < formatted.length; pos++) {
          if (/[0-9.]/.test(formatted[pos])) { count++; }
          if (count >= digitsBefore) { pos++; break; }
        }
        try { el.setSelectionRange(pos, pos); } catch (e) { /* noop */ }
      }
    };
    el.addEventListener('input', fmt);
    if (el.value) { fmt(); }
  }

  /* ═════════════════════════════════════════
   * 1. 연봉 실수령액
   * ═════════════════════════════════════════ */
  function initSalary() {
    var form = $('calcForm');
    if (!form) { return; }
    ['annualSalary', 'nonTaxable'].forEach(function (id) { attachNumberFormat($(id)); });

    function render() {
      var dependents = Math.max(1, val('dependents') || 1);
      var input = {
        annualSalary: val('annualSalary'),
        dependents: dependents,
        monthlyNonTaxable: val('nonTaxable'),
        year: Number(checked('salaryYear') || 2026)
      };
      var r = L.salaryTax(input);

      setText('netMonthly', money(r.netMonthly));
      setText('netAnnual', money(r.netAnnual));
      setText('deductRate', '세전 월급의 ' + pct(r.deductionRatio, 1) + ' 공제');
      setText('grossMonthly', money(r.monthlyGross));
      setText('grossYear', money(r.grossYear));
      setText('pension', money(r.pension));
      setText('health', money(r.health));
      setText('ltc', money(r.ltc));
      setText('employment', money(r.employment));
      setText('insuranceTotal', money(r.insurance));
      setText('incomeTax', money(r.monthlyIncomeTax));
      setText('localTax', money(r.monthlyLocalTax));
      setText('totalDeduct', money(r.insurance + r.monthlyIncomeTax + r.monthlyLocalTax));
      setText('taxableMonthly', money(r.taxableMonthly));
      setText('pensionBase', money(r.pensionBase));
      setText('earnedDeduction', money(r.earnedDeduction));
      setText('personalDeduction', money(r.personalDeduction));
      setText('pensionDeduction', money(r.pensionDeduction));
      setText('otherInsuranceDeduction', money(r.otherInsuranceDeduction));
      setText('taxBase', money(r.taxBase));
      setText('calculatedTax', money(r.calculatedTax));
      setText('earnedCredit', money(r.earnedCredit));
      setText('determinedTax', money(r.determinedTax));
      setText('localTaxYear', money(r.localTax));
      setText('yearLabel', r.rates.label);
      setText('yearNote', r.rates.note);
      setText('pensionRateLabel', (r.rates.pension * 100).toFixed(2) + '%');
      setText('empRateLabel', (r.rates.employment * 100).toFixed(2) + '%');
      setText('tableYearLabel', String(r.year));
      setText('tableAssumption', '아래 표는 부양가족 ' + dependents + '명(본인 포함), 월 비과세 ' + plain(r.monthlyNonTaxable) + '원, ' + r.year + '년 요율을 가정한 값입니다. 위 계산기에서 조건을 바꾸면 즉시 다시 계산됩니다.');

      var rows = L.salaryTable(input).map(function (row) {
        return '<tr><td>연봉 ' + plain(row.annual / 10000) + '만원</td>' +
          '<td class="num">' + money(row.netMonthly) + '</td>' +
          '<td class="num">' + money(row.netAnnual) + '</td>' +
          '<td class="num">' + money(row.insurance + row.tax) + '</td></tr>';
      }).join('');
      setHTML('salaryTableBody', rows);
    }

    form.addEventListener('input', render);
    form.addEventListener('change', render);
    render();
  }

  /* ═════════════════════════════════════════
   * 2. 실업급여
   * ═════════════════════════════════════════ */
  function initUnemployment() {
    var form = $('calcForm');
    if (!form) { return; }
    ['monthlyWage'].forEach(function (id) { attachNumberFormat($(id)); });

    function render() {
      var r = L.unemployment({
        year: Number(checked('unempYear') || 2026),
        age50: checked('ageGroup') === 'over50',
        insuredYears: val('insuredYears'),
        monthlyWage: val('monthlyWage'),
        dailyHours: val('dailyHours') || 8
      });

      setText('dailyBenefit', money(r.daily));
      setText('benefitDays', r.days + '일');
      setText('totalBenefit', money(r.total));
      setText('monthlyBenefit', money(r.monthlyApprox));
      setText('totalBenefitRow', money(r.total) + ' (' + r.days + '일)');
      setText('avgDaily', money(r.avgDaily));
      setText('capDaily', money(r.capDaily));
      setText('floorDaily', money(r.floorDaily));
      setText('dailyHoursLabel', r.hours + '시간');
      setText('minWageLabel', plain(r.minWage) + '원');
      setText('yearLabel', r.label);

      var chip = $('appliedChip');
      if (chip) {
        chip.textContent = r.applied === '상한' ? '상한액 적용' : (r.applied === '하한' ? '하한액 적용' : '평균임금 60% 적용');
        chip.className = 'chip ' + (r.applied === '60%' ? 'green' : 'amber');
      }
      var insuredLabel = r.age50 ? '50세 이상·장애인 기준' : '50세 미만 기준';
      setText('ageLabel', insuredLabel);
      setText('insuredYearsLabel', val('insuredYears') + '년');
    }

    form.addEventListener('input', render);
    form.addEventListener('change', render);
    render();
  }

  /* ═════════════════════════════════════════
   * 3. 대출 이자
   * ═════════════════════════════════════════ */
  function initLoan() {
    var form = $('calcForm');
    if (!form) { return; }
    ['principal', 'annualRate'].forEach(function (id) { attachNumberFormat($(id)); });

    var NAMES = { equalPayment: '원리금균등분할상환', equalPrincipal: '원금균등분할상환', bullet: '만기일시상환' };

    function render() {
      var years = val('loanYears') || 1;
      var r = L.loan({
        principal: val('principal'),
        annualRate: val('annualRate'),
        months: Math.round(years * 12),
        method: checked('loanMethod') || 'equalPayment'
      });
      var sel = r.selected;

      setText('monthlyPayment', money(sel.firstPayment));
      setText('methodLabel', NAMES[r.method]);
      if (r.method === 'equalPrincipal') {
        setText('paymentCaption', '첫 달 상환액 (매달 조금씩 줄어듭니다)');
      } else if (r.method === 'bullet') {
        setText('paymentCaption', '매달 이자 (원금은 만기에 일시 상환)');
      } else {
        setText('paymentCaption', '매달 같은 금액으로 상환');
      }
      setText('totalPayment', money(sel.totalPayment));
      setText('totalInterest', money(sel.totalInterest));
      setText('firstPayment', money(sel.firstPayment));
      setText('lastPayment', money(sel.lastPayment));
      setText('interestShare', pct(sel.totalInterest / (sel.totalPayment || 1), 1));
      setText('monthsLabel', r.months + '개월');

      var rows = ['equalPayment', 'equalPrincipal', 'bullet'].map(function (key) {
        var m = r.all[key];
        return '<tr' + (key === r.method ? ' class="highlight"' : '') + '>' +
          '<td>' + NAMES[key] + '</td>' +
          '<td class="num">' + money(m.firstPayment) + '</td>' +
          '<td class="num">' + money(m.lastPayment) + '</td>' +
          '<td class="num">' + money(m.totalInterest) + '</td>' +
          '<td class="num">' + money(m.totalPayment) + '</td></tr>';
      }).join('');
      setHTML('loanCompareBody', rows);

      // 연 단위 상환 요약
      var yearly = [];
      sel.rows.forEach(function (row) {
        var y = Math.ceil(row.month / 12);
        if (!yearly[y - 1]) { yearly[y - 1] = { year: y, payment: 0, interest: 0, principal: 0, balance: 0 }; }
        var agg = yearly[y - 1];
        agg.payment += row.payment;
        agg.interest += row.interest;
        agg.principal += row.principal;
        agg.balance = row.balance;
      });
      setHTML('scheduleBody', yearly.map(function (y) {
        return '<tr><td>' + y.year + '년차</td>' +
          '<td class="num">' + money(y.payment) + '</td>' +
          '<td class="num">' + money(y.principal) + '</td>' +
          '<td class="num">' + money(y.interest) + '</td>' +
          '<td class="num">' + money(y.balance) + '</td></tr>';
      }).join(''));
    }

    form.addEventListener('input', render);
    form.addEventListener('change', render);
    render();
  }

  /* ═════════════════════════════════════════
   * 4. 자동차세
   * ═════════════════════════════════════════ */
  function initCarTax() {
    var form = $('calcForm');
    if (!form) { return; }
    ['cc'].forEach(function (id) { attachNumberFormat($(id)); });

    var PREPAY_LABEL = { none: '연납 안 함', jan: '1월 연납', mar: '3월 연납', jun: '6월 연납', sep: '9월 연납' };

    function render() {
      var r = L.carTax({
        cc: val('cc'),
        year: Number(checked('taxYear') || 2026),
        regYear: val('regYear'),
        regMonth: val('regMonth') || 1,
        ev: checked('carType') === 'ev',
        prepay: $('prepay') ? $('prepay').value : 'none'
      });

      setText('totalTax', money(r.total));
      setText('taxTotal', money(r.taxTotal));
      setText('eduTax', money(r.edu));
      setText('annualBase', money(r.annualBase));
      setText('ccRate', r.ev ? '정액 10만원' : plain(r.ccRate) + '원/cc');
      setText('carAge', r.age1 === r.age2 ? r.age1 + '년' : r.age1 + '년 (2기분 ' + r.age2 + '년)');
      setText('reductionRate', r.ev ? '해당 없음' : (r.reduction1 === r.reduction2 ? pct(r.reduction1, 0) : pct(r.reduction1, 0) + ' (2기분 ' + pct(r.reduction2, 0) + ')'));
      setText('firstPeriod', money(r.base1));
      setText('secondPeriod', money(r.base2));
      setText('prepayLabel', PREPAY_LABEL[r.prepay] || '연납 안 함');
      setText('prepayDiscount', r.discount + r.discountEdu > 0 ? '−' + money(r.discount + r.discountEdu) : '0원');
      setText('prepayPay', r.discount > 0 ? money(r.payWithPrepay) : money(r.total));
      setText('prepayRate', r.discount > 0 ? '연세액 대비 ' + pct(r.effectiveDiscount, 2) + ' 절감' : '연납 시 2~12월분의 5%를 공제');
    }

    form.addEventListener('input', render);
    form.addEventListener('change', render);
    render();
  }

  /* ═════════════════════════════════════════
   * 5. 판매 마진
   * ═════════════════════════════════════════ */
  function initMargin() {
    var form = $('calcForm');
    if (!form) { return; }
    ['price', 'shippingFee', 'cost', 'realShipping', 'salesFeeRate', 'other'].forEach(function (id) { attachNumberFormat($(id)); });

    function render() {
      var gradeEl = $('mgmtGrade');
      var r = L.margin({
        price: val('price'),
        shipping: val('shippingFee'),
        cost: val('cost'),
        realShipping: val('realShipping'),
        salesFeeRate: val('salesFeeRate'),
        mgmtGrade: gradeEl ? gradeEl.value : 'zero',
        other: val('other')
      });

      setText('netProfit', money(r.net));
      setText('marginRate', '마진율 ' + pct(r.marginRate, 1) + ' (부가세 제외 매출 기준)');
      setText('payment', money(r.payment));
      setText('supply', money(r.supply));
      setText('salesFee', money(r.salesFee));
      setText('mgmtFee', money(r.mgmtFee));
      setText('settlement', money(r.settlement));
      setText('costSupply', money(r.cost / 1.1));
      setText('shippingCost', money(r.realShipping));
      setText('bep', money(r.bep) + ' 이상');
      setText('vatPayable', money(r.vatPayable));
      setText('mgmtLabel', r.mgmtLabel + ' · ' + r.mgmtFeeRate.toFixed(3) + '%');

      var gauge = $('profitGauge');
      if (gauge) {
        var w = Math.max(0, Math.min(100, r.marginRate * 100));
        gauge.style.width = w.toFixed(1) + '%';
        gauge.style.background = r.net < 0 ? '#c02626' : (r.marginRate < 0.15 ? '#d99a2b' : '#0c7a6e');
      }
      var warn = $('profitWarn');
      if (warn) { warn.hidden = r.net >= 0; }
    }

    form.addEventListener('input', render);
    form.addEventListener('change', render);
    render();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var page = document.body.getAttribute('data-calc');
    if (page === 'salary') { initSalary(); }
    else if (page === 'unemployment') { initUnemployment(); }
    else if (page === 'loan') { initLoan(); }
    else if (page === 'car-tax') { initCarTax(); }
    else if (page === 'margin') { initMargin(); }

    // 현재 페이지 표시
    var path = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.site-nav a').forEach(function (a) {
      if (a.getAttribute('href') === path) { a.setAttribute('aria-current', 'page'); }
    });
  });

  window.SiteUtils = { money: money, plain: plain, wonPlain: wonPlain, num: num };
})();
