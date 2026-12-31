// 단과 수업 신청. 시간표(요일 × 시간대)를 그리고, 수업 칸을 누르면 신청 창을 연다.
// 접수는 상담 신청과 같은 Apps Script 웹 앱으로 보낸다(본문 text/plain, form: "class").
(() => {
  const classes = window.JAAL_CLASSES || [];
  const SUBJECTS = [
    ["physics", "물리"],
    ["chemistry", "화학"],
    ["biology", "생명과학"],
    ["integrated", "통합과학"],
    ["middle", "중등 과학"],
    ["ai", "AI 에이전트"],
  ];
  const DAYS = ["월", "화", "수", "목", "금", "토", "일"];
  const BANDS = [
    ["오전", "9시~", 0],
    ["낮", "12시~", 12],
    ["저녁", "16시~", 16],
    ["밤", "19시~", 19],
  ];
  const HUES = [212, 262, 158, 28, 338, 188];

  const $ = (selector, root = document) => root.querySelector(selector);
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };
  const hour = (time) => Number(time.split(":")[0]) + Number(time.split(":")[1]) / 60;
  const bandOf = (item) => BANDS.reduce((found, band, i) => (hour(item.start) >= band[2] ? i : found), 0);
  const shortTime = (item) => `${item.start} ~ ${item.end}`;
  // pick 인 수업은 적힌 요일 가운데 하루만 고른다.
  const dayText = (item) => `${item.days.join(", ")}${item.pick ? " 중 하루" : ""}`;

  const tabs = $(".cls-tabs");
  const legend = $(".cls-legend");
  const grid = $(".cls-grid");
  const dayBar = $(".cls-days");
  const subjectNote = $(".cls-note");
  const sheet = $(".cls-sheet");
  const form = $(".cls-form");
  const done = $(".cls-done");
  const status = $(".cls-status");
  const submit = $('button[type="submit"]', form);
  let current = null;
  let openedAt = 0;

  // 세부 과목(물리학, 역학과 에너지 …)마다 색을 하나씩 준다.
  const hueOf = (item) => {
    const courses = [...new Set(classes.filter((c) => c.subject === item.subject).map((c) => c.course))];
    const base = SUBJECTS.findIndex(([key]) => key === item.subject);
    return HUES[(base + courses.indexOf(item.course) * 2) % HUES.length];
  };

  const card = (item) => {
    const button = el("button", "cls-card");
    button.type = "button";
    button.dataset.id = item.id;
    button.style.setProperty("--hue", hueOf(item));
    button.append(el("span", "cls-time", shortTime(item)), el("span", "cls-name", item.name));
    button.append(el("span", "cls-who", [item.teacher, item.target].filter(Boolean).join(" · ")));
    const tags = el("span", "cls-tags");
    item.kind.split(" · ").forEach((tag) => tags.append(el("span", "cls-tag", tag === "주 2회" ? `주 2회(${item.days.join("·")})` : tag)));
    if (item.pick) tags.append(el("span", "cls-tag", `${item.days.join("·")} 중 하루`));
    if (item.note) tags.append(el("span", "cls-tag", item.note));
    button.append(tags, el("span", "cls-go", "신청"));
    button.setAttribute("aria-label", `${dayText(item)} ${shortTime(item)} ${item.name} ${item.teacher} 신청`);
    button.addEventListener("click", () => open(item));
    // 주 2회 수업은 한쪽에 올리면 짝이 되는 칸도 함께 표시한다.
    const pair = (on) => grid.querySelectorAll(`[data-id="${item.id}"]`).forEach((node) => node.classList.toggle("is-pair", on && item.days.length > 1 && !item.pick));
    button.addEventListener("pointerenter", () => pair(true));
    button.addEventListener("pointerleave", () => pair(false));
    return button;
  };

  const draw = (subject) => {
    const list = classes.filter((c) => c.subject === subject);
    const days = DAYS.filter((day) => list.some((c) => c.days.includes(day)));
    const bands = BANDS.map((band, i) => i).filter((i) => list.some((c) => bandOf(c) === i));
    grid.replaceChildren();
    grid.style.gridTemplateColumns = `64px repeat(${days.length}, minmax(0, 1fr))`;
    grid.style.gridTemplateRows = `auto repeat(${bands.length}, auto)`;

    grid.append(el("div"));
    days.forEach((day) => grid.append(el("div", `cls-day${"토일".includes(day) ? " is-weekend" : ""}`, day)));
    bands.forEach((b, row) => {
      const band = el("div", "cls-band", BANDS[b][0]);
      band.append(el("small", "", BANDS[b][1]));
      band.style.gridRow = row + 2;
      band.style.gridColumn = 1;
      grid.append(band);
    });
    days.forEach((day, column) => {
      const group = el("section", "cls-daygroup");
      group.dataset.day = day;
      group.append(el("h2", "cls-day-m", `${day}요일`));
      bands.forEach((b, row) => {
        const cell = el("div", "cls-cell");
        cell.style.gridRow = row + 2;
        cell.style.gridColumn = column + 2;
        list
          .filter((c) => c.days.includes(day) && bandOf(c) === b)
          .sort((a, z) => hour(a.start) - hour(z.start))
          .forEach((c) => cell.append(card(c)));
        group.append(cell);
      });
      grid.append(group);
    });

    // 좁은 화면에서 쓰는 요일 단추. "전체"는 요일마다 묶어 모두 보여 준다.
    delete grid.dataset.day;
    dayBar.replaceChildren();
    ["전체", ...days].forEach((day) => {
      const button = el("button", "cls-daybtn", day);
      button.type = "button";
      button.setAttribute("aria-pressed", String(day === "전체"));
      button.addEventListener("click", () => {
        if (day === "전체") delete grid.dataset.day;
        else grid.dataset.day = day;
        dayBar.querySelectorAll(".cls-daybtn").forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
      });
      dayBar.append(button);
    });

    const courses = [...new Set(list.map((c) => c.course))];
    legend.replaceChildren();
    if (courses.length > 1)
      courses.forEach((course) => {
        const item = el("span", "", course);
        const dot = el("i");
        dot.style.setProperty("--hue", hueOf(list.find((c) => c.course === course)));
        item.prepend(dot);
        legend.append(item);
      });
    const note = (window.JAAL_CLASS_NOTES || {})[subject];
    subjectNote.textContent = note || "";
    subjectNote.hidden = !note;
    tabs.querySelectorAll(".cls-tab").forEach((tab) => tab.setAttribute("aria-selected", String(tab.dataset.subject === subject)));
  };

  // 수업이 하나도 없는 과목은 단추를 만들지 않는다.
  const shown = SUBJECTS.filter(([key]) => classes.some((c) => c.subject === key));
  shown.forEach(([key, label]) => {
    const tab = el("button", "cls-tab", label);
    tab.type = "button";
    tab.role = "tab";
    tab.dataset.subject = key;
    tab.append(el("span", "n", String(classes.filter((c) => c.subject === key).length)));
    tab.addEventListener("click", () => {
      draw(key);
      history.replaceState(null, "", `#${key}`);
    });
    tabs.append(tab);
  });

  const open = (item) => {
    current = item;
    openedAt = Date.now();
    $("#cls-sheet-title").textContent = item.name;
    $(".cls-picked").style.setProperty("--hue", hueOf(item));
    const facts = $(".cls-facts");
    facts.replaceChildren();
    [
      ["요일", item.pick ? dayText(item) : `${item.days.join(", ")}${item.days.length > 1 ? ` (주 ${item.days.length}회)` : ""}`],
      ["시간", shortTime(item)],
      ["선생님", item.teacher],
      ["대상", item.target],
      ["구분", [item.kind, item.note].filter(Boolean).join(" · ")],
      ["수업료", item.fee ? `${item.fee.toLocaleString("ko-KR")}원 (4주 기준)` : ""],
    ]
      .filter(([, value]) => value)
      .forEach(([term, value]) => facts.append(el("dt", "", term), el("dd", "", value)));
    status.textContent = "";
    status.classList.remove("is-error");
    form.hidden = false;
    done.hidden = true;
    sheet.showModal();
  };

  const close = () => sheet.close();
  $(".cls-close").addEventListener("click", close);
  $(".cls-more").addEventListener("click", close);
  sheet.addEventListener("click", (event) => {
    if (event.target === sheet) close();
  });

  const phone = form.elements.phone;
  const digits = (value) => value.replace(/\D/g, "");
  const studentPhone = form.elements.studentPhone;
  // 번호를 적는 동안 010-0000-0000 모양으로 맞춘다.
  [phone, studentPhone].forEach((field) =>
    field.addEventListener("input", () => {
      const d = digits(field.value).slice(0, 11);
      const rest = d.slice(3);
      const mid = rest.length > 7 ? 4 : 3;
      field.value = [d.slice(0, 3), rest.slice(0, mid), rest.slice(mid)].filter(Boolean).join("-");
    }),
  );

  const fail = (field, message) => {
    status.textContent = message;
    status.classList.add("is-error");
    field?.focus();
    return false;
  };

  const check = () => {
    if (!form.elements.name.value.trim()) return fail(form.elements.name, "학생 이름을 적어 주세요.");
    if (!form.elements.grade.value) return fail(form.elements.grade, "학년을 골라 주세요.");
    if (!form.elements.school.value.trim()) return fail(form.elements.school, "학교를 적어 주세요.");
    if (!/^0\d{8,10}$/.test(digits(phone.value))) return fail(phone, "보호자 연락처를 다시 확인해 주세요.");
    if (studentPhone.value && !/^0\d{8,10}$/.test(digits(studentPhone.value))) return fail(studentPhone, "학생 연락처를 다시 확인해 주세요.");
    if (!form.elements.privacy.checked) return fail(form.elements.privacy, "개인정보 수집과 이용에 동의해야 신청할 수 있어요.");
    return true;
  };

  const finish = () => {
    $(".cls-done-what").textContent = `${current.name} · ${dayText(current)} ${shortTime(current)} · ${current.teacher}`;
    form.hidden = true;
    done.hidden = false;
    done.focus();
    form.elements.message.value = "";
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.classList.remove("is-error");
    status.textContent = "";
    if (!check()) return;
    // 접수 주소가 비어 있거나 주소에 ?preview 가 붙으면 보내지 않고 완료 화면만 보여 준다(시안 확인용).
    if (!form.dataset.endpoint || new URLSearchParams(location.search).has("preview")) return finish();

    const body = {
      form: "class",
      classId: current.id,
      className: current.name,
      course: current.course,
      days: dayText(current),
      time: shortTime(current),
      teacher: current.teacher,
      name: form.elements.name.value.trim(),
      grade: form.elements.grade.value,
      school: form.elements.school.value.trim(),
      phone: phone.value,
      studentPhone: studentPhone.value,
      message: form.elements.message.value.trim(),
      privacy: true,
      consentVersion: form.dataset.consentVersion,
      website: form.elements.website.value,
      elapsed: Date.now() - openedAt,
    };
    submit.disabled = true;
    status.textContent = "보내는 중이에요.";
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 20000);
    try {
      const response = await fetch(form.dataset.endpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(body),
        signal: abort.signal,
      });
      const result = await response.json();
      if (!result.ok) throw new Error(result.error || "rejected");
      finish();
    } catch {
      status.classList.add("is-error");
      status.textContent = "신청을 보내지 못했어요. 잠시 뒤 다시 시도하거나 010-6482-2526으로 연락해 주세요.";
    } finally {
      submit.disabled = false;
      clearTimeout(timer);
    }
  });

  const wanted = location.hash.slice(1);
  draw(shown.some(([key]) => key === wanted) ? wanted : shown[0][0]);
  // 시간표의 수업 주소(/class/?c=c03)로 들어오면 그 수업 신청 창을 바로 연다.
  const direct = classes.find((c) => c.id === new URLSearchParams(location.search).get("c"));
  if (direct) {
    draw(direct.subject);
    open(direct);
  }
})();
