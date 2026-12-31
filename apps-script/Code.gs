/**
 * jaaledu.com 신청 양식(상담 신청, 설명회 신청, 단과 수업 신청, 윈터스쿨 등록)을 받아 Google 시트에 적는 Apps Script 웹 앱.
 * 설치와 배포 절차는 같은 폴더의 README.md 에 있다.
 *
 * 요청: POST, 본문은 JSON 문자열(Content-Type text/plain). form 이 없거나 "consult" 면 상담 신청, "briefing" 이면 설명회 신청,
 *       "class" 면 단과 수업 신청(/class/), "winter" 면 윈터스쿨 등록(/apply/winter/)이다.
 * 응답: {"ok":true} 또는 {"ok":false,"error":"<코드>"}. 코드는 invalid, consent, captcha, closed, busy, server.
 *       윈터스쿨 등록은 {"ok":true,"receiptNumber":"W27-0001"} 로 접수 번호를 함께 준다.
 */

const NOTIFY_TO = "contact@jaaledu.com";
const RETENTION_DAYS = 365;
const MIN_FILL_MS = 3000; // 이보다 빨리 낸 것은 사람이 아니라고 본다
const SAME_PHONE_SECONDS = 600; // 같은 연락처의 되풀이 접수를 막는 시간
const HOURLY_LIMIT = 60; // 한 시간에 받는 건수

const GRADES = ["예비 고1", "고1", "고2", "고3", "그 밖"];
const TIMES = ["언제든", "오전(10시~12시)", "오후(12시~18시)", "저녁(18시~21시)"];
const STATES = ["신규", "연락함", "상담 끝", "스팸"];

// 단과 수업 신청(/class/). 시간표에서 수업 하나를 눌러 낸다. 신청을 받으면 학원이 연락해 수강을 확정한다.
// 2027년 기준 학년으로 고른다(예비 학년, N수 없음. 2026-12-23).
const CLASS_GRADES = ["중1", "중2", "중3", "고1", "고2", "고3"];
const CLASS_STATES = ["신규", "연락함", "수강 확정", "취소", "스팸"];

// 윈터스쿨 등록. 접수를 닫으려면 WINTER_CLOSED 를 true 로 바꾸고 새 버전으로 배포한다(사이트의 config.js closed 도 함께 바꾼다).
const WINTER_CLOSED = false;
const WINTER_RECEIPT_PREFIX = "W27";
const WINTER_SAME_PHONE_SECONDS = 60; // 단추를 두 번 누른 것만 막는다. 고쳐서 다시 내는 것은 받는다
const WINTER_STATES = ["접수", "결제 안내함", "등록 끝", "취소"];
const WINTER_GRADES = { HIGH_1: "고1", HIGH_2: "고2", HIGH_3: "고3" };
const WINTER_RELATIONS = { FATHER: "부", MOTHER: "모", OTHER: "기타" };
const WINTER_REFERRALS = { ACQUAINTANCE: "지인", SMS: "문자", INSTAGRAM: "인스타그램", BLOG: "블로그", BANNER: "현수막/배너", OTHER: "기타" };
const WINTER_COURSES = ["BASIC", "PREMIUM"];
// 태블릿 대여는 하지 않는다(2026-12-02). RENTAL 은 폼이 "없음"을 고르면 보내는 값이다.
const WINTER_TABLETS = { OWN: "있음", RENTAL: "없음" };

// 윈터스쿨 탭은 보유 기간으로 자동 삭제하지 않는다(등록한 학생의 서류다). 등록하지 않은 접수는 종강 뒤 직원이 지운다.
const WINTER_FORM = {
  sheet: "윈터스쿨",
  title: "윈터스쿨 등록",
  states: WINTER_STATES,
  headers: [
    "접수일시", "접수 번호", "처리 상태", "메모",
    "학생 이름", "학교", "학년", "생년월일", "학생 연락처", "학생 이메일",
    "보호자 성함", "관계", "보호자 연락처", "알림톡 번호", "주소",
    "정규수업 수강", "형제자매 등록", "형제자매 이름", "알게 된 경로",
    "코스", "태블릿", "태블릿 기종", "요청 사항",
    "스터디카페 예상 금액", "학원 예상 금액",
    "동의한 항목", "동의하지 않은 항목", "동의 기록", "보호자 서명", "학생 서명", "약관 버전",
  ],
  summary: (d) => `접수 번호: ${d.receiptNumber}\n학년: ${d.grade}\n코스: ${d.courseName}`,
};

const FORMS = {
  consult: {
    sheet: "상담신청",
    title: "상담 신청",
    headers: ["접수일시", "이름", "연락처", "학년", "연락 시간", "문의 내용", "개인정보 동의", "광고 수신 동의", "동의문 판", "처리 상태", "메모"],
    row: (d, now) => [now, d.name, d.phone, d.grade, d.time, d.message, "Y", d.marketing ? "Y" : "N", d.consentVersion, STATES[0], ""],
    summary: (d) => `학년: ${d.grade}\n연락받기 편한 시간: ${d.time}`,
  },
  briefing: {
    sheet: "설명회",
    title: "설명회 신청",
    headers: ["접수일시", "이름", "연락처", "학년", "회차", "인원", "문의 내용", "개인정보 동의", "동의문 판", "처리 상태", "메모"],
    row: (d, now) => [now, d.name, d.phone, d.grade, d.session, d.people, d.message, "Y", d.consentVersion, STATES[0], ""],
    summary: (d) => `학년: ${d.grade}\n회차: ${d.session}\n인원: ${d.people}`,
  },
  class: {
    sheet: "단과신청",
    title: "단과 수업 신청",
    states: CLASS_STATES,
    headers: ["접수일시", "학생 이름", "학년", "학교", "보호자 연락처", "학생 연락처", "수업", "세부 과목", "요일", "시간", "선생님", "남긴 말", "개인정보 동의", "동의문 판", "처리 상태", "메모"],
    row: (d, now) => [now, d.name, d.grade, d.school, d.phone, d.studentPhone, d.className, d.course, d.days, d.classTime, d.teacher, d.message, "Y", d.consentVersion, CLASS_STATES[0], ""],
    summary: (d) => `수업: ${d.className}\n요일과 시간: ${d.days} ${d.classTime}\n선생님: ${d.teacher}\n학년: ${d.grade}`,
  },
};

function doPost(e) {
  let result;
  try {
    result = handle(e);
  } catch (error) {
    console.error(error);
    result = { ok: false, error: "server" };
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

function handle(e) {
  const raw = (e && e.postData && e.postData.contents) || "";
  if (!raw || raw.length > 30000) return { ok: false, error: "invalid" };
  const input = JSON.parse(raw);
  if (input.form === "winter") return handleWinter(input);
  if (raw.length > 6000) return { ok: false, error: "invalid" };
  const form = FORMS[input.form || "consult"];
  if (!form) return { ok: false, error: "invalid" };

  // 숨긴 칸을 채웠거나 너무 빨리 낸 것은 적지 않고, 보낸 쪽에는 성공으로 답한다.
  if (text(input.website, 200)) return { ok: true };
  if (typeof input.elapsed === "number" && input.elapsed < MIN_FILL_MS) return { ok: true };

  if (input.privacy !== true && input.consent !== true) return { ok: false, error: "consent" };

  const digits = String(input.phone || "").replace(/\D/g, "");
  const studentDigits = String(input.studentPhone || "").replace(/\D/g, "");
  const data = {
    name: text(input.name, 30),
    phone: formatPhone(digits),
    studentPhone: /^0\d{8,10}$/.test(studentDigits) ? formatPhone(studentDigits) : "",
    grade: text(input.grade, 20),
    time: TIMES.includes(input.time) ? input.time : TIMES[0],
    session: text(input.session, 60),
    people: Math.min(Math.max(parseInt(input.people, 10) || 1, 1), 10),
    message: text(input.message, 1000),
    marketing: input.marketing === true,
    consentVersion: text(input.consentVersion, 20),
    className: text(input.className, 60),
    school: text(input.school, 30),
    course: text(input.course, 30),
    days: text(input.days, 20),
    classTime: text(input.time, 30),
    teacher: text(input.teacher, 30),
  };
  if (!data.name || !/^0\d{8,10}$/.test(digits)) return { ok: false, error: "invalid" };
  if (form === FORMS.consult && !GRADES.includes(data.grade)) return { ok: false, error: "invalid" };
  if (form === FORMS.briefing && !data.session) return { ok: false, error: "invalid" };
  if (form === FORMS.class && (!CLASS_GRADES.includes(data.grade) || !data.className || !data.days)) return { ok: false, error: "invalid" };

  if (!passesCaptcha(input.turnstileToken)) return { ok: false, error: "captcha" };

  const cache = CacheService.getScriptCache();
  // 단과 수업은 한 사람이 여러 수업을 이어서 신청하므로, 같은 연락처라도 수업이 다르면 받는다.
  const phoneKey = `p:${form.sheet}:${digits}${form === FORMS.class ? `:${text(input.classId, 10)}` : ""}`;
  if (cache.get(phoneKey)) return { ok: true };

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const hourKey = `h:${Math.floor(Date.now() / 3600000)}`;
    const count = Number(cache.get(hourKey) || 0);
    if (count >= HOURLY_LIMIT) return { ok: false, error: "busy" };
    cache.put(hourKey, String(count + 1), 3600);
    cache.put(phoneKey, "1", SAME_PHONE_SECONDS);
    sheetFor(form).appendRow(form.row(data, new Date()).map(safeCell));
  } finally {
    lock.releaseLock();
  }

  notify(form, data);
  return { ok: true };
}

/** 윈터스쿨 등록. 값을 확인하고 "윈터스쿨" 탭에 한 줄을 적은 뒤 접수 번호를 돌려준다. 금액은 폼이 계산해 보낸 예상 금액이다. */
function handleWinter(input) {
  if (WINTER_CLOSED) return { ok: false, error: "closed" };
  if (text(input.website, 200)) return { ok: true, receiptNumber: "" };
  if (typeof input.elapsed === "number" && input.elapsed < MIN_FILL_MS) return { ok: true, receiptNumber: "" };

  const mobile = (value) => {
    const d = String(value || "").replace(/\D/g, "");
    return /^01\d{8,9}$/.test(d) ? d : "";
  };
  const day = (value) => (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "");
  const won = (value) => (typeof value === "number" && value >= 0 && value < 100000000 ? Math.round(value) : "");
  const fee = input.fee && typeof input.fee === "object" ? input.fee : {};
  const consents = (Array.isArray(input.consents) ? input.consents : []).slice(0, 40).map((c) => ({
    code: text(c && c.code, 60),
    title: text(c && c.title, 80),
    required: !!(c && c.required === true),
    agreed: !!(c && c.agreed === true),
    at: text(c && c.at, 30),
  }));

  const d = {
    studentName: text(input.studentName, 50),
    schoolName: text(input.schoolName, 50),
    grade: WINTER_GRADES[input.grade] || "",
    birthDate: day(input.birthDate),
    studentPhone: mobile(input.studentPhone),
    studentEmail: text(input.studentEmail, 100),
    guardianName: text(input.guardianName, 50),
    guardianRelation: WINTER_RELATIONS[input.guardianRelation] || "",
    guardianPhone: mobile(input.guardianPhone),
    alimtalkPhone: mobile(input.alimtalkPhone),
    address: text(input.address, 200),
    regularClass: input.regularClass === true,
    sibling: input.sibling === true,
    siblingName: text(input.siblingName, 50),
    referral: WINTER_REFERRALS[input.referral] || "",
    course: WINTER_COURSES.includes(input.course) ? input.course : "",
    courseName: text(input.courseName, 40),
    tablet: WINTER_TABLETS[input.tablet] || "",
    tabletModel: text(input.tabletModel, 60),
    requestNote: text(input.requestNote, 1000),
    guardianSignatureName: text(input.guardianSignatureName, 50),
    studentSignatureName: text(input.studentSignatureName, 50),
    termsVersion: text(input.termsVersion, 20),
  };
  const filled =
    d.studentName && d.schoolName && d.grade && d.birthDate && d.studentPhone && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.studentEmail) &&
    d.guardianName && d.guardianRelation && d.guardianPhone && d.alimtalkPhone && d.address &&
    d.course && d.courseName && d.tablet && d.guardianSignatureName && d.studentSignatureName && d.termsVersion;
  if (!filled) return { ok: false, error: "invalid" };

  const agreedTo = (code) => consents.some((c) => c.code === code && c.agreed);
  if (!agreedTo("PRIVACY_COLLECTION") || !agreedTo("FEE_REFUND") || consents.some((c) => c.required && !c.agreed)) {
    return { ok: false, error: "consent" };
  }

  const cache = CacheService.getScriptCache();
  const phoneKey = `p:${WINTER_FORM.sheet}:${d.guardianPhone}:${d.studentName}`;
  const sent = cache.get(phoneKey);
  if (sent) return { ok: true, receiptNumber: sent };

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const hourKey = `h:${Math.floor(Date.now() / 3600000)}`;
    const count = Number(cache.get(hourKey) || 0);
    if (count >= HOURLY_LIMIT) return { ok: false, error: "busy" };
    cache.put(hourKey, String(count + 1), 3600);

    const properties = PropertiesService.getScriptProperties();
    const sequence = Number(properties.getProperty("WINTER_SEQUENCE") || 0) + 1;
    properties.setProperty("WINTER_SEQUENCE", String(sequence));
    d.receiptNumber = `${WINTER_RECEIPT_PREFIX}-${String(sequence).padStart(4, "0")}`;
    cache.put(phoneKey, d.receiptNumber, WINTER_SAME_PHONE_SECONDS);

    const row = [
      new Date(), d.receiptNumber, WINTER_STATES[0], "",
      d.studentName, d.schoolName, d.grade, d.birthDate, formatPhone(d.studentPhone), d.studentEmail,
      d.guardianName, d.guardianRelation, formatPhone(d.guardianPhone), formatPhone(d.alimtalkPhone), d.address,
      d.regularClass ? "수강 중" : "해당 없음", d.sibling ? "있음" : "없음", d.sibling ? d.siblingName : "", d.referral,
      d.courseName, d.tablet, d.tabletModel, d.requestNote,
      won(fee.cafeTotal), won(fee.academyTotal),
      consents.filter((c) => c.agreed).map((c) => c.title).join("\n"),
      consents.filter((c) => !c.agreed).map((c) => c.title).join("\n"),
      consents.map((c) => `${c.code}=${c.agreed ? "Y" : "N"}${c.at ? " " + c.at : ""}`).join("\n"),
      d.guardianSignatureName, d.studentSignatureName, d.termsVersion,
    ];
    sheetFor(WINTER_FORM).appendRow(row.map(safeCell));
  } finally {
    lock.releaseLock();
  }

  notify(WINTER_FORM, d);
  return { ok: true, receiptNumber: d.receiptNumber };
}

/** 앞뒤 공백과 제어 문자를 지우고 길이를 자른 글자. 글자가 아니면 빈 글자. */
function text(value, max) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, max);
}

function formatPhone(d) {
  const head = d.startsWith("02") ? 2 : 3;
  const rest = d.slice(head);
  const mid = rest.length > 7 ? 4 : 3;
  return [d.slice(0, head), rest.slice(0, mid), rest.slice(mid)].join("-");
}

/** 시트가 수식으로 읽을 글자(=, +, -, @ 로 시작)는 글자로 남게 앞에 작은따옴표를 붙인다. */
function safeCell(value) {
  return typeof value === "string" && /^[=+\-@]/.test(value) ? `'${value}` : value;
}

/** 스크립트 속성 TURNSTILE_SECRET 이 있을 때만 Cloudflare Turnstile 토큰을 확인한다. 없으면 통과. */
function passesCaptcha(token) {
  const secret = PropertiesService.getScriptProperties().getProperty("TURNSTILE_SECRET");
  if (!secret) return true;
  if (typeof token !== "string" || !token) return false;
  const response = UrlFetchApp.fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "post",
    payload: { secret: secret, response: token },
    muteHttpExceptions: true,
  });
  return JSON.parse(response.getContentText()).success === true;
}

function sheetFor(form) {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(form.sheet);
  // 칸 구성이 바뀌었으면(머리글이 다르면) 예전 탭은 이름을 바꿔 그대로 두고 새 탭을 만든다. 값이 엉뚱한 칸에 적히지 않게 한다.
  // 윈터스쿨 탭에만 한다. 머리글 오른쪽에 직원이 더한 칸은 괜찮다.
  if (sheet && form === WINTER_FORM && sheet.getLastRow() > 0) {
    const current = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), form.headers.length)).getValues()[0];
    const same = form.headers.every((header, i) => current[i] === header);
    if (!same) {
      sheet.setName(`${form.sheet} 이전 ${Utilities.formatDate(new Date(), "Asia/Seoul", "MMdd-HHmmss")}`);
      sheet = null;
    }
  }
  // 단과신청 탭에 나중에 더한 칸("학교" 2026-12-29, "학생 연락처" 2026-12-31)이 없으면 제자리에 칸을 끼운다.
  // 그전에 받은 줄은 그 칸이 빈칸으로 남는다. 머리글 오른쪽에 직원이 더한 칸은 그대로 밀린다.
  if (sheet && form === FORMS.class && sheet.getLastRow() > 0) {
    [["학교", "학년"], ["학생 연락처", "보호자 연락처"]].forEach(([added, after]) => {
      const current = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      const column = current.indexOf(after) + 1;
      if (!current.includes(added) && column > 0) {
        sheet.insertColumnAfter(column);
        sheet.getRange(1, column + 1).setValue(added).setFontWeight("bold");
      }
    });
  }
  if (!sheet) {
    sheet = book.insertSheet(form.sheet);
    sheet.appendRow(form.headers);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, form.headers.length).setFontWeight("bold");
    sheet.getRange("A:A").setNumberFormat("yyyy-mm-dd hh:mm");
    const stateColumn = form.headers.indexOf("처리 상태") + 1;
    const rule = SpreadsheetApp.newDataValidation().requireValueInList(form.states || STATES, true).build();
    sheet.getRange(2, stateColumn, sheet.getMaxRows() - 1, 1).setDataValidation(rule);
  }
  return sheet;
}

/** 알림 메일에는 이름과 연락처를 넣지 않는다. 시트를 열어 본다. */
function notify(form, data) {
  try {
    const url = SpreadsheetApp.getActiveSpreadsheet().getUrl();
    MailApp.sendEmail(NOTIFY_TO, `[자알] ${form.title}이 들어왔습니다`, `${form.summary(data)}\n\n시트에서 보기: ${url}`);
  } catch (error) {
    console.error(error); // 메일 한도를 넘겨도 접수는 남는다
  }
}

/** 처음 한 번 손으로 실행한다. 시트 탭을 만들고, 보유 기간이 지난 줄을 날마다 지우는 예약을 건다. */
function setup() {
  Object.values(FORMS).concat([WINTER_FORM]).forEach(sheetFor);
  ScriptApp.getProjectTriggers()
    .filter((trigger) => trigger.getHandlerFunction() === "purgeExpired")
    .forEach((trigger) => ScriptApp.deleteTrigger(trigger));
  ScriptApp.newTrigger("purgeExpired").timeBased().everyDays(1).atHour(4).create();
}

/** 접수한 날부터 RETENTION_DAYS 가 지난 줄을 지운다. */
function purgeExpired() {
  const limit = Date.now() - RETENTION_DAYS * 86400000;
  Object.values(FORMS).forEach((form) => {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(form.sheet);
    if (!sheet || sheet.getLastRow() < 2) return;
    const dates = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
    for (let i = dates.length - 1; i >= 0; i--) {
      const at = dates[i][0];
      if (at instanceof Date && at.getTime() < limit) sheet.deleteRow(i + 2);
    }
  });
}
