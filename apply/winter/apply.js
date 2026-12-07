// 윈터스쿨 온라인 등록 폼. 금액, 기간, 명칭, 동의 문구는 config.js(window.JaalWinterConfig)에서 읽어 그린다.
// 이 파일에는 값을 적지 않는다. 접수는 Apps Script 웹 앱(config.endpoint)이 받아 Google 시트 "윈터스쿨" 탭에 적는다.
(function () {
  "use strict";

  const W = window.JaalWinter;
  const e = W.escapeHtml;
  const STORAGE_KEY = "jaal.winter.apply.v1";
  const LAST_STEP = 6;
  const app = document.getElementById("app");

  let config = null;
  let step = 0;
  let errors = {};
  let formError = "";
  let submitting = false;
  let receipt = null;
  let submitted = null;
  const shownAt = Date.now();
  let answers = emptyAnswers();

  function emptyAnswers() {
    return {
      studentName: "",
      schoolName: "",
      grade: "",
      birthDate: "",
      studentPhone: "",
      studentEmail: "",
      guardianName: "",
      guardianRelation: "",
      guardianPhone: "",
      alimtalkSame: true,
      alimtalkPhone: "",
      address: "",
      regularClass: null,
      sibling: null,
      siblingName: "",
      referral: "",
      course: "",
      electives: [],
      tablet: "",
      tabletModel: "",
      startOn: "",
      requestNote: "",
      consents: {},
      consentAt: {},
      guardianSignatureName: "",
      studentSignatureName: "",
      website: "",
    };
  }

  // ----- 임시 저장: 중간에 닫아도 이어 쓸 수 있게 이 브라우저에만 둔다. 제출하면 바로 지운다. -----

  function save() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ termsVersion: config.termsVersion, step: step, answers: answers }),
      );
    } catch {
      // 사생활 보호 모드처럼 저장이 막힌 브라우저에서는 이어 쓰기만 안 된다.
    }
  }

  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!saved || !saved.answers) return;
      answers = Object.assign(emptyAnswers(), saved.answers);
      // 안내 내용이 바뀌었으면 앞서 한 동의는 다시 받는다.
      if (saved.termsVersion !== config.termsVersion) answers.consents = {};
      if (!answers.consentAt || saved.termsVersion !== config.termsVersion) answers.consentAt = {};
      // 폼에서 뺀 칸(단과 수업, 시작 희망일)과 바뀐 선택지(태블릿 기종)는 예전에 적어 둔 값을 버린다.
      const codes = [];
      config.electives.forEach(function (group) {
        group.options.forEach(function (option) {
          codes.push(option.code);
        });
      });
      answers.electives = (answers.electives || []).filter(function (code) {
        return codes.indexOf(code) >= 0;
      });
      answers.startOn = "";
      if (config.tabletModels.indexOf(answers.tabletModel) < 0) answers.tabletModel = "";
      step = Math.min(Math.max(Number(saved.step) || 0, 0), LAST_STEP);
    } catch {
      answers = emptyAnswers();
    }
  }

  function clearSaved() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // 저장한 적이 없는 브라우저다.
    }
  }

  // ----- 동의 항목 -----

  function hasAcademy() {
    return answers.course === "PREMIUM" || answers.electives.length > 0;
  }

  function isAsked(consent) {
    if (consent.requirement === "NOTICE") return false;
    if (consent.requirement === "REQUIRED_IF_ACADEMY") return hasAcademy();
    if (consent.requirement === "REQUIRED_IF_PREMIUM") return answers.course === "PREMIUM";
    return true;
  }

  function isShown(consent) {
    return consent.requirement === "NOTICE" || isAsked(consent);
  }

  function isRequired(consent) {
    return isAsked(consent) && consent.requirement !== "OPTIONAL";
  }

  function consentsOf(group) {
    return config.consents.filter(function (c) {
      return c.group === group && isShown(c);
    });
  }

  function fee() {
    return W.calculateFee(config.fees, config.period.months, answers);
  }

  // ----- 검사 -----

  const PHONE = /^01[0-9]{8,9}$/;
  const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

  function sameName(a, b) {
    return a.replace(/\s/g, "") === b.replace(/\s/g, "");
  }

  function validate(target) {
    const found = {};
    const need = function (field, ok, message) {
      if (!ok && !found[field]) found[field] = message;
    };
    const a = answers;
    if (target === 1) {
      need("studentName", a.studentName.trim(), "학생 이름을 입력해 주십시오.");
      need("schoolName", a.schoolName.trim(), "학교를 입력해 주십시오.");
      need("grade", a.grade, "학년을 선택해 주십시오.");
      need("birthDate", a.birthDate && a.birthDate < today(), "생년월일을 선택해 주십시오.");
      need("studentPhone", PHONE.test(a.studentPhone), "학생 휴대폰 번호를 확인해 주십시오.");
      need("studentEmail", EMAIL.test(a.studentEmail.trim()), "학생 이메일을 확인해 주십시오.");
      need("guardianName", a.guardianName.trim(), "보호자 성함을 입력해 주십시오.");
      need("guardianRelation", a.guardianRelation, "학생과의 관계를 선택해 주십시오.");
      need("guardianPhone", PHONE.test(a.guardianPhone), "보호자 휴대폰 번호를 확인해 주십시오.");
      if (!a.alimtalkSame)
        need("alimtalkPhone", PHONE.test(a.alimtalkPhone), "알림톡 받을 번호를 확인해 주십시오.");
      need("address", a.address.trim(), "주소를 입력해 주십시오.");
      need("regularClass", a.regularClass !== null, "정규수업 수강 여부를 선택해 주십시오.");
      need("sibling", a.sibling !== null, "형제·자매 등록 여부를 선택해 주십시오.");
      if (a.sibling) need("siblingName", a.siblingName.trim(), "형제·자매 이름을 입력해 주십시오.");
    }
    if (target === 2) {
      need("course", a.course, "코스를 선택해 주십시오.");
      need("tablet", a.tablet, "태블릿이 있는지 선택해 주십시오.");
      need(
        "startOn",
        !a.startOn || (a.startOn >= config.period.startOn && a.startOn <= config.period.endOn),
        "시작 희망일은 윈터스쿨 기간 안에서 선택해 주십시오.",
      );
    }
    const group = { 3: "FEE", 4: "PRIVACY", 5: "RULES", 6: "SIGN" }[target];
    if (group) {
      consentsOf(group).forEach(function (c) {
        if (isRequired(c))
          need(
            "consent:" + c.code,
            a.consents[c.code] === true,
            "필수 항목입니다. 내용을 확인하고 체크해 주십시오.",
          );
      });
    }
    if (target === 6) {
      need(
        "guardianSignatureName",
        a.guardianSignatureName.trim(),
        "보호자 이름을 입력해 주십시오.",
      );
      need(
        "guardianSignatureName",
        sameName(a.guardianSignatureName, a.guardianName),
        "기본 정보에 입력한 보호자 성함(" + a.guardianName.trim() + ")과 같아야 합니다.",
      );
      need("studentSignatureName", a.studentSignatureName.trim(), "학생 이름을 입력해 주십시오.");
    }
    return found;
  }

  function today() {
    const now = new Date();
    return (
      now.getFullYear() +
      "-" +
      String(now.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(now.getDate()).padStart(2, "0")
    );
  }

  // ----- 그리는 조각 -----

  function errorHtml(field) {
    return errors[field]
      ? '<p class="error" id="error-' + e(field) + '">' + e(errors[field]) + "</p>"
      : "";
  }

  function invalidAttrs(field) {
    return errors[field] ? ' aria-invalid="true" aria-describedby="error-' + e(field) + '"' : "";
  }

  function textField(field, label, options) {
    const o = options || {};
    const value = o.phone ? W.phone(answers[field]) : answers[field];
    // 브라우저 자동 완성은 칸 id 에 name 이 들어 있으면 이름 칸으로 보고, 나란한 두 칸에 이름과 성을 나눠 넣는다
    // (학생 이름에 "시연", 학교에 "손", 2026-12-07). 그런 칸은 id 를 따로 준다.
    const id = o.id || "f-" + field;
    return (
      '<div class="field"><label class="label" for="' +
      id +
      '">' +
      e(label) +
      (o.optional ? '<span class="optional">선택</span>' : "") +
      "</label>" +
      (o.hint ? '<p class="hint">' + e(o.hint) + "</p>" : "") +
      '<input id="' +
      id +
      '" data-field="' +
      field +
      '" type="' +
      (o.type || "text") +
      '"' +
      (o.phone ? ' data-phone="true" inputmode="numeric" maxlength="13"' : "") +
      (o.inputmode ? ' inputmode="' + o.inputmode + '"' : "") +
      (o.autocomplete ? ' autocomplete="' + o.autocomplete + '"' : "") +
      (o.maxlength ? ' maxlength="' + o.maxlength + '"' : "") +
      (o.min ? ' min="' + e(o.min) + '"' : "") +
      (o.max ? ' max="' + e(o.max) + '"' : "") +
      (o.placeholder ? ' placeholder="' + e(o.placeholder) + '"' : "") +
      ' value="' +
      e(value) +
      '"' +
      invalidAttrs(field) +
      " />" +
      errorHtml(field) +
      "</div>"
    );
  }

  function radioField(field, label, choices, options) {
    const o = options || {};
    return (
      '<fieldset class="field"' +
      (errors[field] ? ' aria-describedby="error-' + field + '"' : "") +
      '><legend class="label">' +
      e(label) +
      (o.optional ? '<span class="optional">선택</span>' : "") +
      "</legend>" +
      (o.hint ? '<p class="hint">' + e(o.hint) + "</p>" : "") +
      '<div class="choices' +
      (o.inline ? " inline" : "") +
      '">' +
      choices
        .map(function (c) {
          return (
            '<label class="choice"><input type="radio" name="' +
            field +
            '" data-field="' +
            field +
            '" data-rerender="true" value="' +
            e(c.value) +
            '"' +
            (String(answers[field]) === String(c.value) ? " checked" : "") +
            ' /><span><span class="choice-main">' +
            e(c.label) +
            "</span>" +
            (c.sub ? '<span class="choice-sub">' + e(c.sub) + "</span>" : "") +
            (c.note ? '<span class="note">' + e(c.note) + "</span>" : "") +
            "</span></label>"
          );
        })
        .join("") +
      "</div>" +
      errorHtml(field) +
      "</fieldset>"
    );
  }

  function consentHtml(consent) {
    const field = "consent:" + consent.code;
    const badge =
      consent.requirement === "NOTICE"
        ? '<span class="badge notice-badge">안내</span>'
        : consent.requirement === "OPTIONAL"
          ? '<span class="badge optional-badge">선택</span>'
          : '<span class="badge">필수</span>';
    const details =
      consent.details.length || consent.refusal
        ? "<details><summary>전체 보기</summary>" +
          (consent.details.length
            ? '<table class="table"><tbody>' +
              consent.details
                .map(function (d) {
                  return "<tr><th>" + e(d.label) + "</th><td>" + e(d.value) + "</td></tr>";
                })
                .join("") +
              "</tbody></table>"
            : "") +
          (consent.refusal ? '<p class="hint">' + e(consent.refusal) + "</p>" : "") +
          "</details>"
        : "";
    const check =
      consent.requirement === "NOTICE"
        ? ""
        : '<label class="choice"><input type="checkbox" data-consent="' +
          e(consent.code) +
          '"' +
          (answers.consents[consent.code] ? " checked" : "") +
          invalidAttrs(field) +
          ' /><span class="choice-main">' +
          (consent.code === "CCTV_NOTICE"
            ? "안내받았습니다"
            : consent.group === "SIGN"
              ? e(consent.body)
              : "동의합니다") +
          "</span></label>";
    return (
      '<section class="consent' +
      (errors[field] ? " invalid" : "") +
      '"><div class="consent-head"><h3 class="consent-title">' +
      e(consent.title) +
      "</h3>" +
      badge +
      "</div>" +
      (consent.group === "SIGN" ? "" : '<p class="consent-body">' + e(consent.body) + "</p>") +
      details +
      check +
      errorHtml(field) +
      "</section>"
    );
  }

  function documentHtml(label, html) {
    // 긴 본문은 config.js에 둔 우리 HTML이라 그대로 넣는다.
    return (
      "<details><summary>" + e(label) + '</summary><div class="doc">' + html + "</div></details>"
    );
  }

  function courseName() {
    const course = config.courses.filter(function (c) {
      return c.code === answers.course;
    })[0];
    return course ? course.name : "";
  }

  function electiveNames() {
    const names = [];
    config.electives.forEach(function (group) {
      group.options.forEach(function (option) {
        if (answers.electives.indexOf(option.code) >= 0)
          names.push(
            option.name === group.name ? option.name : group.name + "(" + option.name + ")",
          );
      });
    });
    return names;
  }

  // ----- 단계 -----

  function stepIntro() {
    const p = config.period;
    return (
      '<h1 class="step-title">2027 윈터스쿨 온라인 등록</h1>' +
      '<p class="step-lead">입학 원서, 요금·환불 확인, 개인정보 동의, 생활 규정 동의를 한 번에 작성합니다.</p>' +
      '<div class="card"><h2 class="card-title">윈터스쿨 안내</h2><ul class="plain-list">' +
      "<li>기간: " +
      W.date(p.startOn) +
      " ~ " +
      W.date(p.endOn) +
      " (" +
      p.months +
      "개월)</li>" +
      "<li>코스: " +
      config.courses
        .map(function (c) {
          return e(c.name);
        })
        .join(" / ") +
      "</li>" +
      "<li>" +
      e(p.holidayNote) +
      "</li></ul></div>" +
      '<div class="card"><h2 class="card-title">작성 전에 확인해 주십시오</h2><ul class="plain-list">' +
      "<li>작성에는 약 5분이 걸립니다.</li>" +
      "<li>학생 이메일이 필요합니다. 학습 관리 앱 자알e 로그인에 사용합니다.</li>" +
      "<li>보호자가 작성하고, 마지막 생활 규정 동의는 학생이 함께 확인합니다.</li>" +
      "<li>결제는 이 화면에서 하지 않습니다. 제출 후 결제 안내를 따로 보내드립니다.</li>" +
      "<li>작성 중인 내용은 이 기기에 임시로 저장되어, 중간에 닫아도 이어서 작성할 수 있습니다.</li></ul></div>"
    );
  }

  function stepBasic() {
    return (
      '<h1 class="step-title">기본 정보</h1><p class="step-lead">학생과 보호자의 정보를 입력해 주십시오.</p>' +
      textField("studentName", "학생 이름", { maxlength: 50, autocomplete: "off", id: "f-student" }) +
      textField("schoolName", "학교", { maxlength: 64, placeholder: "예: 자알고등학교", autocomplete: "off", id: "f-school" }) +
      radioField(
        "grade",
        "학년 (2027년 기준)",
        config.grades.map(function (g) {
          return { value: g.code, label: g.label };
        }),
        { inline: true },
      ) +
      textField("birthDate", "생년월일", { type: "date", max: today() }) +
      textField("studentPhone", "학생 연락처", {
        type: "tel",
        phone: true,
        placeholder: "010-0000-0000",
      }) +
      textField("studentEmail", "학생 이메일", {
        type: "email",
        inputmode: "email",
        maxlength: 254,
        hint: "자알e 앱 로그인(이메일과 인증 코드)에 사용합니다. 학생이 직접 확인할 수 있는 주소를 입력해 주십시오.",
      }) +
      textField("guardianName", "보호자 성함", { maxlength: 50, autocomplete: "name" }) +
      radioField(
        "guardianRelation",
        "학생과의 관계",
        [
          { value: "FATHER", label: "부" },
          { value: "MOTHER", label: "모" },
          { value: "OTHER", label: "기타" },
        ],
        { inline: true },
      ) +
      textField("guardianPhone", "보호자 연락처", {
        type: "tel",
        phone: true,
        placeholder: "010-0000-0000",
      }) +
      '<div class="field"><span class="label">알림톡 받을 번호</span><p class="hint">등하원, 데일리 리포트, 결제 안내를 받을 번호입니다.</p>' +
      '<div class="choices"><label class="choice"><input type="checkbox" data-field="alimtalkSame" data-rerender="true"' +
      (answers.alimtalkSame ? " checked" : "") +
      ' /><span class="choice-main">보호자 연락처와 같음</span></label></div></div>' +
      (answers.alimtalkSame
        ? ""
        : textField("alimtalkPhone", "알림톡 받을 번호", {
            type: "tel",
            phone: true,
            placeholder: "010-0000-0000",
          })) +
      textField("address", "주소", {
        maxlength: 200,
        hint: "동까지만 입력하셔도 됩니다.",
        placeholder: "예: 천안시 서북구 불당동",
      }) +
      radioField(
        "regularClass",
        "정규수업 수강 여부",
        [
          { value: "true", label: "수강 중" },
          { value: "false", label: "해당 없음" },
        ],
        {
          inline: true,
          hint:
            config.businesses.academy.name + " 정규수업(특강 제외)을 수강 중이면 선택해 주십시오.",
        },
      ) +
      radioField(
        "sibling",
        "형제·자매 등록 여부",
        [
          { value: "true", label: "있음" },
          { value: "false", label: "없음" },
        ],
        { inline: true },
      ) +
      (answers.sibling ? textField("siblingName", "형제·자매 이름", { maxlength: 50, autocomplete: "off", id: "f-sibling" }) : "") +
      '<div class="field"><label class="label" for="f-referral">알게 된 경로<span class="optional">선택</span></label><select id="f-referral" data-field="referral">' +
      '<option value="">선택 안 함</option>' +
      Object.keys(W.LABELS.referral)
        .map(function (code) {
          return (
            '<option value="' +
            code +
            '"' +
            (answers.referral === code ? " selected" : "") +
            ">" +
            e(W.LABELS.referral[code]) +
            "</option>"
          );
        })
        .join("") +
      "</select></div>"
    );
  }

  function stepCourse() {
    const electives = config.electives
      .map(function (group) {
        return (
          (group.options.length > 1 ? '<p class="group-title">' + e(group.name) + "</p>" : "") +
          '<div class="choices">' +
          group.options
            .map(function (option) {
              return (
                '<label class="choice"><input type="checkbox" data-elective="' +
                e(option.code) +
                '"' +
                (answers.electives.indexOf(option.code) >= 0 ? " checked" : "") +
                ' /><span class="choice-main">' +
                e(option.name) +
                "</span></label>"
              );
            })
            .join("") +
          "</div>"
        );
      })
      .join("");
    return (
      '<h1 class="step-title">코스 선택</h1><p class="step-lead">코스와 태블릿 소지 여부를 선택해 주십시오.</p>' +
      radioField(
        "course",
        "코스",
        config.courses.map(function (c) {
          return { value: c.code, label: c.name, sub: c.description, note: c.note };
        }),
      ) +
      (config.electives.length
        ? '<fieldset class="field"><legend class="label">단과 수업<span class="optional">선택, 수강료 별도</span></legend>' +
          '<p class="hint">' +
          e(config.businesses.academy.name) +
          "에서 진행하는 수업입니다. 여러 과목을 선택할 수 있습니다.</p>" +
          electives +
          "</fieldset>"
        : "") +
      radioField(
        "tablet",
        "태블릿 소지 여부",
        [
          { value: "OWN", label: "있음" },
          { value: "RENTAL", label: "없음" },
        ],
        { hint: config.tabletNote },
      ) +
      (answers.tablet === "OWN"
        ? radioField(
            "tabletModel",
            "태블릿 기종",
            config.tabletModels.map(function (model) {
              return { value: model, label: model };
            }),
            { optional: true },
          )
        : "") +
      (answers.tablet === "RENTAL" ? '<p class="notice">' + e(config.tabletNoneNote) + "</p>" : "") +
      '<div class="field"><label class="label" for="f-requestNote">학습 관련 요청 사항<span class="optional">선택</span></label>' +
      '<textarea id="f-requestNote" data-field="requestNote" maxlength="1000">' +
      e(answers.requestNote) +
      "</textarea></div>"
    );
  }

  function stepFee() {
    const notes = [
      "예상 금액이며 실제 요금은 개별로 안내드립니다.",
      "정규수업 등록생 할인과 형제·자매 할인은 중복되지 않으며, 1인 최대 월 " +
        W.won(config.fees.discountMonthly) +
        "입니다. 학원 교습비에는 할인이 없습니다.",
      "3월부터는 학기 요금(스터디카페 이용료 월 " +
        W.won(config.fees.cafeSemesterMonthly) +
        ")이 적용됩니다.",
      config.period.marchNote,
    ];
    if ((answers.startOn || config.period.startOn) !== config.period.startOn)
      notes.push(config.period.midEnrollmentNote);
    return (
      '<h1 class="step-title">요금 확인</h1><p class="step-lead">선택하신 내용으로 계산한 예상 금액입니다.</p>' +
      W.feeHtml(fee(), config.businesses, answers.electives.length > 0) +
      '<ul class="plain-list">' +
      notes
        .map(function (n) {
          return "<li>" + e(n) + "</li>";
        })
        .join("") +
      "</ul>" +
      '<div class="card"><h2 class="card-title">결제·환불 기준 요약</h2><ul class="plain-list">' +
      config.feeSummary
        .map(function (line) {
          return "<li>" + e(line) + "</li>";
        })
        .join("") +
      "</ul>" +
      documentHtml("결제·환불 기준 전체 보기", config.documents.fees) +
      "</div>" +
      consentsOf("FEE").map(consentHtml).join("")
    );
  }

  function stepPrivacy() {
    return (
      '<h1 class="step-title">개인정보 동의</h1><p class="step-lead">학생이 미성년자이므로 보호자가 확인하고 동의합니다.</p>' +
      '<div class="field"><button type="button" class="button button-quiet" data-action="agree-all">필수 항목 전체 동의</button>' +
      '<p class="hint">선택 항목(광고성 정보 수신, 사진·영상 활용)은 전체 동의에 포함되지 않습니다.</p></div>' +
      consentsOf("PRIVACY").map(consentHtml).join("") +
      documentHtml("개인정보 안내 전체 보기", config.documents.privacy)
    );
  }

  function stepRules() {
    return (
      '<h1 class="step-title">생활 규정 동의</h1><p class="step-lead">항목마다 내용을 읽고 체크해 주십시오. 학생과 함께 확인하시기 바랍니다.</p>' +
      '<div class="card">' +
      documentHtml("생활 안내 전문 보기 (일과·규칙·벌점표)", config.documents.guide) +
      "</div>" +
      consentsOf("RULES").map(consentHtml).join("")
    );
  }

  function stepSign() {
    const f = fee();
    const required = config.consents.filter(isRequired);
    const optional = config.consents.filter(function (c) {
      return c.requirement === "OPTIONAL";
    });
    const course = config.courses.filter(function (c) {
      return c.code === answers.course;
    })[0];
    const row = function (label, value) {
      return '<div class="summary-row"><dt>' + e(label) + "</dt><dd>" + value + "</dd></div>";
    };
    return (
      '<h1 class="step-title">서명·제출</h1><p class="step-lead">손글씨 서명 대신 이름을 입력해 확인합니다. 제출 시각이 함께 기록됩니다.</p>' +
      '<div class="card"><h2 class="card-title">최종 확인</h2><dl class="summary-list">' +
      row(
        "학생",
        e(answers.studentName) +
          " (" +
          e(answers.schoolName) +
          " " +
          e(W.LABELS.grade[answers.grade] || "") +
          ")",
      ) +
      row("코스", e(course ? course.name : "")) +
      (config.electives.length
        ? row("단과 수업", electiveNames().length ? e(electiveNames().join(", ")) : "선택 안 함")
        : "") +
      row(config.businesses.cafe.name, W.won(f.cafeTotal)) +
      (f.academyTotal > 0
        ? row(
            config.businesses.academy.name,
            W.won(f.academyTotal) +
              (answers.electives.length && f.electiveMonthly == null ? " (단과 제외)" : ""),
          )
        : "") +
      (answers.electives.length && f.electiveMonthly == null
        ? row("단과 수강료", "별도로 안내드립니다")
        : "") +
      row(
        "필수 동의",
        required.filter(function (c) {
          return answers.consents[c.code];
        }).length +
          " / " +
          required.length +
          "개 동의",
      ) +
      optional
        .map(function (c) {
          return row(c.title, answers.consents[c.code] ? "동의" : "동의하지 않음");
        })
        .join("") +
      '</dl><p class="hint">예상 금액이며 실제 요금은 개별로 안내드립니다.</p></div>' +
      textField("guardianSignatureName", "보호자 이름", {
        maxlength: 50,
        autocomplete: "off",
        id: "f-guardian-sign",
        hint: "기본 정보에 입력한 보호자 성함과 같게 입력해 주십시오.",
      }) +
      textField("studentSignatureName", "학생 이름", {
        maxlength: 50,
        autocomplete: "off",
        id: "f-student-sign",
        hint: "학생 본인이 입력해 주십시오.",
      }) +
      consentsOf("SIGN").map(consentHtml).join("") +
      '<div class="hp" aria-hidden="true"><label>홈페이지<input type="text" data-field="website" tabindex="-1" autocomplete="off" value="' +
      e(answers.website) +
      '" /></label></div>'
    );
  }

  function stepDone() {
    const a = submitted;
    const row = function (label, value) {
      return '<div class="summary-row"><dt>' + e(label) + "</dt><dd>" + value + "</dd></div>";
    };
    return (
      '<h1 class="step-title">접수되었습니다</h1><p class="step-lead">윈터스쿨 등록 서류가 접수되었습니다. 결제 안내를 따로 보내드립니다.</p>' +
      '<div class="receipt"><p class="receipt-label">접수 번호</p><p class="receipt-number">' +
      e(receipt.receiptNumber || "") +
      "</p></div>" +
      '<div class="card"><h2 class="card-title">다음 안내</h2><ul class="plain-list">' +
      "<li>접수 내용을 확인한 뒤 결제 안내를 보호자 연락처로 보내드립니다.</li>" +
      "<li>오리엔테이션(OT) 일정은 결제 안내와 함께 알려 드립니다.</li>" +
      "<li>내용을 고쳐야 하면 같은 링크에서 다시 작성해 제출해 주십시오. 마지막에 제출한 내용으로 처리합니다.</li></ul></div>" +
      '<div class="card"><h2 class="card-title">제출 내용</h2><p class="hint">이 화면을 닫으면 제출 내용을 다시 볼 수 없습니다. 필요하면 지금 인쇄하거나 PDF로 저장해 주십시오.</p>' +
      '<dl class="summary-list">' +
      row("학생", e(a.studentName) + " (" + e(a.schoolName) + " " + e(W.LABELS.grade[a.grade] || "") + ")") +
      row("생년월일", e(W.date(a.birthDate))) +
      row("학생 연락처", e(W.phone(a.studentPhone))) +
      row("학생 이메일", e(a.studentEmail)) +
      row("보호자", e(a.guardianName) + " (" + e(W.LABELS.relation[a.guardianRelation] || "") + ")") +
      row("보호자 연락처", e(W.phone(a.guardianPhone))) +
      row("알림톡 받을 번호", e(W.phone(a.alimtalkPhone))) +
      row("주소", e(a.address)) +
      row("정규수업 수강", a.regularClass ? "수강 중" : "해당 없음") +
      row("형제·자매 등록", a.sibling ? "있음 (" + e(a.siblingName || "") + ")" : "없음") +
      row("코스", e(a.courseName)) +
      (config.electives.length
        ? row("단과 수업", a.electiveNames.length ? e(a.electiveNames.join(", ")) : "선택 안 함")
        : "") +
      row("태블릿", e(W.LABELS.tablet[a.tablet] || "") + (a.tabletModel ? " (" + e(a.tabletModel) + ")" : "")) +
      (a.startOn ? row("시작 희망일", e(W.date(a.startOn))) : "") +
      (a.requestNote ? row("요청 사항", e(a.requestNote)) : "") +
      row("서명", "보호자 " + e(a.guardianSignatureName) + ", 학생 " + e(a.studentSignatureName)) +
      "</dl></div>" +
      W.feeHtml(a.fee, config.businesses, a.electiveNames.length > 0) +
      '<p class="hint">예상 금액이며 실제 요금은 개별로 안내드립니다.</p>' +
      '<div class="card"><h2 class="card-title">동의 기록</h2><p class="hint">약관 버전 ' +
      e(a.termsVersion) +
      '</p><dl class="summary-list">' +
      a.consents
        .map(function (c) {
          return row(c.title, c.agreed ? "동의" : "동의하지 않음");
        })
        .join("") +
      "</dl></div>" +
      '<p class="field no-print"><button type="button" class="button button-quiet" data-action="print">제출 내용 인쇄</button></p>' +
      '<div class="card"><h2 class="card-title">문의</h2>' +
      W.contactsHtml(config.contacts) +
      "</div>"
    );
  }

  function stepClosed() {
    return (
      '<h1 class="step-title">접수가 마감되었습니다</h1><p class="step-lead">2027 윈터스쿨 온라인 등록 접수가 마감되었습니다. 등록 문의는 아래 번호로 연락해 주십시오.</p>' +
      '<div class="card"><h2 class="card-title">문의</h2>' +
      W.contactsHtml(config.contacts) +
      "</div>"
    );
  }

  // ----- 화면 -----

  function render(focusFirstError) {
    const progress = document.getElementById("progress");
    const body = [stepIntro, stepBasic, stepCourse, stepFee, stepPrivacy, stepRules, stepSign][
      step
    ];
    let html;
    if (config.closed) {
      html = stepClosed();
    } else if (receipt) {
      html = stepDone();
    } else {
      html =
        body() +
        (formError ? '<p class="error-box" role="alert">' + e(formError) + "</p>" : "") +
        actionsHtml();
    }
    const inForm = !config.closed && !receipt && step >= 1;
    progress.hidden = !inForm;
    if (inForm) {
      document.getElementById("progress-fill").style.width = (step / LAST_STEP) * 100 + "%";
      document.getElementById("progress-text").textContent = step + "/" + LAST_STEP;
    }
    app.innerHTML = html;
    if (focusFirstError) {
      const first = app.querySelector(
        '[aria-invalid="true"], fieldset[aria-describedby], .consent.invalid',
      );
      if (first) {
        first.scrollIntoView({ block: "center" });
        const input = first.matches("input, select, textarea")
          ? first
          : first.querySelector("input");
        if (input) input.focus({ preventScroll: true });
      }
    }
  }

  function actionsHtml() {
    const next =
      step === 0
        ? "작성 시작"
        : step === LAST_STEP
          ? submitting
            ? "제출하고 있습니다"
            : "제출"
          : "다음";
    return (
      '<div class="actions"><div class="wrap actions-row">' +
      (step > 0
        ? '<button type="button" class="button button-secondary" data-action="prev"' +
          (submitting ? " disabled" : "") +
          ">이전</button>"
        : "") +
      '<button type="button" class="button button-primary" data-action="next"' +
      (submitting ? " disabled" : "") +
      ">" +
      next +
      "</button></div></div>"
    );
  }

  function go(to) {
    step = to;
    errors = {};
    formError = "";
    save();
    render(false);
    window.scrollTo(0, 0);
  }

  function next() {
    if (step > 0) {
      errors = validate(step);
      if (Object.keys(errors).length) {
        formError = "";
        render(true);
        return;
      }
    }
    if (step === LAST_STEP) {
      submit();
      return;
    }
    go(step + 1);
  }

  function payload() {
    const a = answers;
    return {
      studentName: a.studentName.trim(),
      schoolName: a.schoolName.trim(),
      grade: a.grade,
      birthDate: a.birthDate,
      studentPhone: a.studentPhone,
      studentEmail: a.studentEmail.trim(),
      guardianName: a.guardianName.trim(),
      guardianRelation: a.guardianRelation,
      guardianPhone: a.guardianPhone,
      alimtalkPhone: a.alimtalkSame ? a.guardianPhone : a.alimtalkPhone,
      address: a.address.trim(),
      regularClass: a.regularClass === true,
      sibling: a.sibling === true,
      siblingName: a.sibling ? a.siblingName.trim() : null,
      referral: a.referral || null,
      course: a.course,
      electives: a.electives,
      tablet: a.tablet,
      tabletModel: a.tablet === "OWN" ? a.tabletModel : null,
      startOn: a.startOn || null,
      requestNote: a.requestNote.trim() || null,
      consents: config.consents.filter(isAsked).map(function (c) {
        return {
          code: c.code,
          title: c.title,
          required: isRequired(c),
          agreed: a.consents[c.code] === true,
          at: a.consentAt[c.code] || null,
        };
      }),
      guardianSignatureName: a.guardianSignatureName.trim(),
      studentSignatureName: a.studentSignatureName.trim(),
      termsVersion: config.termsVersion,
      website: a.website,
      form: "winter",
      courseName: courseName(),
      electiveNames: electiveNames(),
      fee: fee(),
      elapsed: Date.now() - shownAt,
    };
  }

  async function submit() {
    // 앞 단계로 돌아가 코스를 바꾸면 새로 필수가 된 동의가 빠져 있을 수 있어, 내기 전에 전부 다시 본다.
    for (let s = 1; s <= LAST_STEP; s++) {
      const found = validate(s);
      if (Object.keys(found).length) {
        step = s;
        errors = found;
        formError = s === LAST_STEP ? "" : "확인이 필요한 항목이 있습니다.";
        save();
        render(true);
        return;
      }
    }
    submitting = true;
    formError = "";
    render(false);
    try {
      const body = payload();
      receipt = await W.send(config.endpoint, body);
      submitted = body;
      clearSaved();
      answers = emptyAnswers();
      submitting = false;
      render(false);
      window.scrollTo(0, 0);
    } catch (error) {
      submitting = false;
      if (error.code === "closed") {
        config.closed = true;
      } else if (error.code === "consent") {
        formError = "필수 동의 항목을 다시 확인해 주십시오. 입력하신 내용은 그대로 남아 있습니다.";
      } else if (error.code === "invalid") {
        formError = "입력 내용을 다시 확인해 주십시오. 입력하신 내용은 그대로 남아 있습니다.";
      } else if (error.code === "busy") {
        formError = "지금 접수가 몰려 있습니다. 잠시 뒤 다시 제출해 주십시오. 입력하신 내용은 그대로 남아 있습니다.";
      } else {
        formError =
          "접수하지 못했습니다. 잠시 뒤 다시 제출해 주십시오. 계속 되지 않으면 대표 번호로 문의해 주십시오. 입력하신 내용은 그대로 남아 있습니다.";
      }
      render(false);
    }
  }

  // ----- 입력 -----

  function clearConsentError(box) {
    delete errors["consent:" + box.dataset.consent];
    box.removeAttribute("aria-invalid");
    const section = box.closest(".consent");
    section.classList.remove("invalid");
    const message = section.querySelector(".error");
    if (message) message.remove();
  }

  app.addEventListener("input", function (event) {
    const target = event.target;
    const field = target.dataset.field;
    if (!field || target.type === "radio" || target.type === "checkbox") return;
    if (target.dataset.phone) {
      answers[field] = W.digits(target.value).slice(0, 11);
      target.value = W.phone(answers[field]);
    } else {
      answers[field] = target.value;
    }
    save();
  });

  app.addEventListener("change", function (event) {
    const target = event.target;
    if (target.dataset.consent) {
      answers.consents[target.dataset.consent] = target.checked;
      answers.consentAt[target.dataset.consent] = new Date().toISOString();
      save();
      // 펼쳐 둔 "전체 보기"가 닫히지 않게 다시 그리지 않고 오류 표시만 걷는다.
      clearConsentError(target);
      return;
    }
    if (target.dataset.elective) {
      const code = target.dataset.elective;
      answers.electives = target.checked
        ? answers.electives.concat(code)
        : answers.electives.filter(function (c) {
            return c !== code;
          });
      save();
      return;
    }
    const field = target.dataset.field;
    // 글자 칸은 input에서 이미 담았다. 여기서 다시 담으면 하이픈을 붙여 보인 전화번호가 그대로 들어간다.
    if (
      !field ||
      !(target.type === "checkbox" || target.type === "radio" || target.tagName === "SELECT")
    )
      return;
    if (target.type === "checkbox") answers[field] = target.checked;
    else if (target.type === "radio")
      answers[field] =
        target.value === "true" ? true : target.value === "false" ? false : target.value;
    else answers[field] = target.value;
    delete errors[field];
    save();
    if (target.dataset.rerender) {
      const scroll = window.scrollY;
      render(false);
      window.scrollTo(0, scroll);
      const again = app.querySelector(
        '[data-field="' + field + '"]' + (target.type === "radio" ? ":checked" : ""),
      );
      if (again) again.focus({ preventScroll: true });
    }
  });

  app.addEventListener("click", function (event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    if (action === "next") next();
    if (action === "prev") go(step - 1);
    if (action === "agree-all") {
      // 선택 항목은 건드리지 않는다. 필수와 확인 항목만 체크한다.
      consentsOf("PRIVACY")
        .filter(isRequired)
        .forEach(function (c) {
          answers.consents[c.code] = true;
          answers.consentAt[c.code] = new Date().toISOString();
          const box = app.querySelector('[data-consent="' + c.code + '"]');
          if (box) {
            box.checked = true;
            clearConsentError(box);
          }
        });
      save();
    }
    if (action === "print") window.print();
  });

  config = window.JaalWinterConfig;
  if (!config || !config.endpoint) {
    app.innerHTML =
      '<h1 class="step-title">등록 안내를 불러오지 못했습니다</h1><p class="step-lead">화면을 새로 고쳐 주십시오. 계속 열리지 않으면 대표 번호로 문의해 주십시오.</p>';
    return;
  }
  if (!config.closed) restore();
  render(false);
})();
