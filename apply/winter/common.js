// 등록 폼이 쓰는 표기와 요금 셈, 접수 보내기. 빌드 없이 그대로 올리는 파일이라 전역 JaalWinter 하나에 담는다.
(function () {
  "use strict";

  const LABELS = {
    grade: { HIGH_1: "고1", HIGH_2: "고2", HIGH_3: "고3" },
    relation: { FATHER: "부", MOTHER: "모", OTHER: "기타" },
    referral: {
      ACQUAINTANCE: "지인",
      SMS: "문자",
      INSTAGRAM: "인스타그램",
      BLOG: "블로그",
      BANNER: "현수막/배너",
      OTHER: "기타",
    },
    course: { BASIC: "베이직 코스", PREMIUM: "프리미엄 코스" },
    // 태블릿 대여는 하지 않는다(2026-12-02). RENTAL 은 예전 이름을 그대로 둔 값이고 뜻은 "태블릿 없음"이다.
    tablet: { OWN: "태블릿 있음", RENTAL: "태블릿 없음" },
  };

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function won(amount) {
    return Number(amount).toLocaleString("ko-KR") + "원";
  }

  function digits(value) {
    return String(value || "").replace(/[^0-9]/g, "");
  }

  function phone(value) {
    const d = digits(value).slice(0, 11);
    if (d.length < 4) return d;
    if (d.length < 8) return d.slice(0, 3) + "-" + d.slice(3);
    if (d.length === 10) return d.slice(0, 3) + "-" + d.slice(3, 6) + "-" + d.slice(6);
    return d.slice(0, 3) + "-" + d.slice(3, 7) + "-" + d.slice(7);
  }

  function date(value) {
    const parts = String(value || "")
      .slice(0, 10)
      .split("-");
    return parts.length === 3
      ? parts[0] + ". " + Number(parts[1]) + ". " + Number(parts[2]) + "."
      : "";
  }

  function dateTime(value) {
    const text = String(value || "");
    return date(text) + " " + text.slice(11, 16);
  }

  // 화면에 보이는 예상 금액이고 이 값이 시트에도 적힌다. 실제 결제 금액은 직원이 확인해 안내한다.
  function calculateFee(fees, months, answers) {
    const electiveCount = (answers.electives || []).length;
    const fee = {
      cafeMonthly: fees.cafeMonthly,
      cafeMonthlyDiscount: answers.regularClass || answers.sibling ? fees.discountMonthly : 0,
      academyMonthly: answers.course === "PREMIUM" ? fees.academyMonthly : 0,
      electiveMonthly:
        electiveCount === 0
          ? 0
          : fees.electiveMonthly == null
            ? null
            : fees.electiveMonthly * electiveCount,
      months: months,
    };
    fee.cafeTotal = (fee.cafeMonthly - fee.cafeMonthlyDiscount) * months;
    fee.academyTotal = (fee.academyMonthly + (fee.electiveMonthly || 0)) * months;
    return fee;
  }

  /** 사업장마다 판을 따로 그린다. 두 사업장의 금액을 더한 합계는 보이지 않는다. */
  function feeHtml(fee, businesses, hasElectives) {
    const e = escapeHtml;
    const rows = [];
    rows.push(
      '<div class="fee-row"><span>방학 이용료 (월)</span><span>' +
        won(fee.cafeMonthly) +
        "</span></div>",
    );
    if (fee.cafeMonthlyDiscount > 0) {
      rows.push(
        '<div class="fee-row"><span>할인 (월)</span><span>-' +
          won(fee.cafeMonthlyDiscount) +
          "</span></div>",
      );
    }
    rows.push(
      '<div class="fee-row total"><span>' +
        fee.months +
        "개월 예상 금액</span><span>" +
        won(fee.cafeTotal) +
        "</span></div>",
    );
    let html =
      '<section class="fee"><div class="fee-head"><div class="fee-business">' +
      e(businesses.cafe.name) +
      '</div><div class="fee-kind">스터디카페 이용료</div></div><div class="fee-rows">' +
      rows.join("") +
      "</div></section>";

    if (fee.academyMonthly > 0 || hasElectives) {
      const academy = [];
      if (fee.academyMonthly > 0) {
        academy.push(
          '<div class="fee-row"><span>담임 학습관리 교습비 (월)</span><span>' +
            won(fee.academyMonthly) +
            "</span></div>",
        );
      }
      if (hasElectives) {
        academy.push(
          fee.electiveMonthly == null
            ? '<div class="fee-row fee-pending"><span>단과 수업</span><span>수강료는 별도로 안내드립니다</span></div>'
            : '<div class="fee-row"><span>단과 수업 수강료 (월)</span><span>' +
                won(fee.electiveMonthly) +
                "</span></div>",
        );
      }
      if (fee.academyTotal > 0) {
        const label =
          fee.months +
          "개월 예상 금액" +
          (hasElectives && fee.electiveMonthly == null ? " (단과 제외)" : "");
        academy.push(
          '<div class="fee-row total"><span>' +
            label +
            "</span><span>" +
            won(fee.academyTotal) +
            "</span></div>",
        );
      }
      html +=
        '<section class="fee"><div class="fee-head"><div class="fee-business">' +
        e(businesses.academy.name) +
        '</div><div class="fee-kind">학원 교습비' +
        (businesses.academy.note ? " · " + e(businesses.academy.note) : "") +
        '</div></div><div class="fee-rows">' +
        academy.join("") +
        "</div></section>";
    }
    return html;
  }

  function contactsHtml(contacts) {
    return (
      '<ul class="contact-list">' +
      contacts
        .map(function (c) {
          return (
            "<li><span>" +
            escapeHtml(c.label) +
            '</span><a href="tel:' +
            escapeHtml(digits(c.phone)) +
            '">' +
            escapeHtml(c.phone) +
            "</a></li>"
          );
        })
        .join("") +
      "</ul>"
    );
  }

  // 본문을 text/plain 으로 보내 사전 요청(preflight) 없이 Apps Script 가 받게 한다(상담 신청 양식과 같다).
  // 응답은 {ok:true, receiptNumber} 또는 {ok:false, error:"invalid | consent | closed | busy | server"}.
  async function send(endpoint, body) {
    const abort = new AbortController();
    const timer = setTimeout(function () {
      abort.abort();
    }, 30000);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(body),
        signal: abort.signal,
      });
      const result = await response.json();
      if (!result.ok) {
        const error = new Error(result.error || "rejected");
        error.code = result.error || "rejected";
        throw error;
      }
      return result;
    } finally {
      clearTimeout(timer);
    }
  }

  window.JaalWinter = {
    LABELS: LABELS,
    escapeHtml: escapeHtml,
    won: won,
    digits: digits,
    phone: phone,
    date: date,
    dateTime: dateTime,
    calculateFee: calculateFee,
    feeHtml: feeHtml,
    contactsHtml: contactsHtml,
    send: send,
  };
})();
