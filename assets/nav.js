// 좁은 화면의 접는 메뉴와 아래 고정 단추. 스크립트가 없으면 머리의 링크가 그대로 보인다.
(() => {
  const header = document.querySelector(".site-header");
  const toggle = header?.querySelector(".menu-toggle");
  const nav = header?.querySelector(".site-nav");
  if (toggle && nav) {
    header.classList.add("has-menu");
    toggle.hidden = false;

    const set = (open) => {
      header.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
    };

    toggle.addEventListener("click", () => set(!header.classList.contains("is-open")));
    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) set(false);
    });
    addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !header.classList.contains("is-open")) return;
      set(false);
      toggle.focus();
    });
    addEventListener("click", (event) => {
      if (!header.contains(event.target)) set(false);
    });
  }

  // 상담 신청 구획이 화면에 들어온 뒤로는 고정 단추를 숨긴다. 양식과 바닥글을 가리지 않게 한다.
  const bar = document.querySelector(".cta-bar");
  const contact = document.getElementById("contact");
  if (bar && contact && "IntersectionObserver" in window) {
    bar.hidden = false;
    document.body.classList.add("has-cta-bar");
    new IntersectionObserver(
      ([entry]) => bar.classList.toggle("is-away", entry.isIntersecting),
      { rootMargin: "100000px 0px 0px 0px" },
    ).observe(contact);
  }
})();
