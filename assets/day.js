/* ==================================================================
   AMD AI DevDay Hong Kong — page behaviour
   Parallax hero, chapter nav, reveals, gallery + lightbox, copy link.
================================================================== */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const lang = (document.documentElement.lang || "en").toLowerCase().startsWith("zh") ? "zh" : "en";
  const TEXT = {
    copied: { en: "Link copied", zh: "链接已复制" },
    prev: { en: "Previous photo", zh: "上一张" },
    next: { en: "Next photo", zh: "下一张" },
    close: { en: "Close", zh: "关闭" },
  };
  const t = (key) => TEXT[key][lang];

  /* ------------------------------- chrome ------------------------------- */
  const bar = $(".progress span");
  const topbar = $("#topbar");
  const heroImg = $(".hero-media img");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function onScroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.width = (max > 0 ? Math.min(1, scrollY / max) * 100 : 0) + "%";
    if (topbar) topbar.classList.toggle("is-stuck", scrollY > 24);

    if (heroImg && !reduceMotion) {
      const y = Math.min(scrollY, innerHeight);
      heroImg.style.setProperty("--parallax", (y * 0.18).toFixed(1) + "px");
    }
  }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  /* ------------------------------ reveals ------------------------------ */
  const revealables = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.05 }
    );
    revealables.forEach((node) => io.observe(node));
  } else {
    revealables.forEach((node) => node.classList.add("in"));
  }

  /* ---------------------------- chapter nav ---------------------------- */
  const navLinks = $$(".chapters a");
  if (navLinks.length && "IntersectionObserver" in window) {
    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute("href")))
      .filter(Boolean);
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = "#" + entry.target.id;
          navLinks.forEach((link) => {
            if (link.getAttribute("href") === id) link.setAttribute("aria-current", "true");
            else link.removeAttribute("aria-current");
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    sections.forEach((section) => spy.observe(section));
  }

  /* ------------------------------ gallery ------------------------------ */
  const gallery = $("#gallery-grid");
  const photos = window.PHOTOS || [];
  if (gallery && photos.length) {
    const frag = document.createDocumentFragment();
    photos.forEach((photo) => {
      const fig = document.createElement("figure");
      const img = document.createElement("img");
      img.src = "assets/images/day/" + photo.file;
      img.alt = photo[lang] || photo.en;
      img.loading = "lazy";
      img.decoding = "async";
      img.dataset.lightbox = "";
      img.dataset.cap = photo[lang] || photo.en;
      const cap = document.createElement("figcaption");
      cap.textContent = photo[lang] || photo.en;
      fig.append(img, cap);
      frag.append(fig);
    });
    gallery.append(frag);
  }

  /* ------------------------------ lightbox ------------------------------ */
  const lb = $("#lightbox");
  const lbImg = lb && $("img", lb);
  const lbCap = lb && $("figcaption", lb);
  const lbCount = lb && $(".lb-count", lb);
  let items = [];
  let index = 0;

  function collect() {
    items = $$("img[data-lightbox]").map((img) => {
        const fig = img.closest("figure");
        const cap =
          img.dataset.cap ||
          (fig && fig.querySelector("figcaption") && fig.querySelector("figcaption").textContent) ||
          img.alt;
        return { src: img.currentSrc || img.src, cap };
    });
  }

  function show(i) {
    if (!items.length) return;
    index = (i + items.length) % items.length;
    const item = items[index];
    lbImg.src = item.src;
    lbImg.alt = item.cap;
    lbCap.textContent = item.cap;
    lbCount.textContent = index + 1 + " / " + items.length;
    lb.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function close() {
    lb.hidden = true;
    lbImg.removeAttribute("src");
    document.body.style.overflow = "";
  }

  document.addEventListener("click", (event) => {
    const img = event.target.closest("img[data-lightbox]");
    if (img) {
      collect();
      const all = $$("img[data-lightbox]");
      show(all.indexOf(img));
      return;
    }
    if (!lb || lb.hidden) return;
    if (event.target.closest(".lb-close") || event.target === lb) close();
    else if (event.target.closest(".lb-prev")) show(index - 1);
    else if (event.target.closest(".lb-next")) show(index + 1);
  });

  if (lb) {
    lbImg.draggable = false;
    $(".lb-prev").setAttribute("aria-label", t("prev"));
    $(".lb-next").setAttribute("aria-label", t("next"));
    $(".lb-close").setAttribute("aria-label", t("close"));
  }

  addEventListener("keydown", (event) => {
    if (!lb || lb.hidden) return;
    if (event.key === "Escape") close();
    else if (event.key === "ArrowLeft") show(index - 1);
    else if (event.key === "ArrowRight") show(index + 1);
  });

  /* ------------------------------ copy link ------------------------------ */
  let toastTimer = null;
  function toast(message) {
    const node = $("#toast");
    if (!node) return;
    node.textContent = message;
    node.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove("show"), 2200);
  }

  async function copyLink() {
    const url = location.href;
    try {
      await navigator.clipboard.writeText(url);
      toast(t("copied"));
    } catch (err) {
      const area = document.createElement("textarea");
      area.value = url;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.select();
      try {
        document.execCommand("copy");
        toast(t("copied"));
      } catch (e) {
        prompt(url, url);
      }
      area.remove();
    }
  }

  ["#share", "#share2"].forEach((sel) => {
    const btn = $(sel);
    if (btn) btn.addEventListener("click", copyLink);
  });
})();
