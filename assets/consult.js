// 상담 신청 양식. 접수 주소(Apps Script 웹 앱)가 적혀 있을 때만 양식을 보이고, 비어 있으면 메일 단추만 남긴다.
// 본문을 text/plain 으로 보내 사전 요청(preflight) 없이 Apps Script 가 받게 한다.
(() => {
  const form = document.getElementById("consult");
  if (!form || !form.dataset.endpoint) return;

  const band = form.closest(".contact-band");
  const done = band.querySelector(".consult-done");
  const status = form.querySelector(".consult-status");
  const button = form.querySelector('button[type="submit"]');
  const phone = form.elements.phone;
  const shownAt = Date.now();

  band.classList.add("has-form");
  band.querySelector("[data-consult-fallback]").hidden = true;
  form.hidden = false;

  const digits = (value) => value.replace(/\D/g, "");

  // 숫자만 넣어도 010-1234-5678 꼴로 보이게 한다.
  phone.addEventListener("input", () => {
    const d = digits(phone.value).slice(0, 11);
    const head = d.startsWith("02") ? 2 : 3;
    const rest = d.slice(head);
    const mid = rest.length > 7 ? 4 : 3;
    phone.value = [d.slice(0, head), rest.slice(0, mid), rest.slice(mid)].filter(Boolean).join("-");
  });

  const fail = (field, message) => {
    status.textContent = message;
    status.classList.add("is-error");
    field?.focus();
  };

  const check = () => {
    const name = form.elements.name;
    if (!name.value.trim()) return fail(name, "이름을 적어 주세요."), false;
    const d = digits(phone.value);
    if (!/^0\d{8,10}$/.test(d)) return fail(phone, "연락처를 다시 확인해 주세요."), false;
    if (!form.elements.grade.value) return fail(form.elements.grade, "학생 학년을 골라 주세요."), false;
    if (!form.elements.privacy.checked)
      return fail(form.elements.privacy, "개인정보 수집과 이용에 동의해야 신청할 수 있어요."), false;
    return true;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.classList.remove("is-error");
    status.textContent = "";
    if (!check()) return;

    const body = {
      name: form.elements.name.value.trim(),
      phone: phone.value,
      grade: form.elements.grade.value,
      time: form.elements.time.value,
      message: form.elements.message.value.trim(),
      privacy: true,
      marketing: form.elements.marketing.checked,
      consentVersion: form.dataset.consentVersion,
      website: form.elements.website.value,
      elapsed: Date.now() - shownAt,
    };

    button.disabled = true;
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
      form.hidden = true;
      done.hidden = false;
      done.focus();
    } catch {
      button.disabled = false;
      status.classList.add("is-error");
      status.innerHTML =
        '신청을 보내지 못했어요. 잠시 뒤 다시 시도하거나 <a href="mailto:contact@jaaledu.com">contact@jaaledu.com</a>으로 보내 주세요.';
    } finally {
      clearTimeout(timer);
    }
  });
})();
