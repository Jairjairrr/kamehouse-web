/* =========================================================
   Kamehouse — interacciones compartidas
   Sin dependencias. Degradación graceful si JS no corre.
   ========================================================= */

(() => {
  "use strict";

  /* ---------- link canónico ---------- */

  const canonicalHost = "kamehouse-oficial.pages.dev";
  const legacyHosts = [
    "jairjairrr.github.io",
    "kamehouse-otavalo.pages.dev",
    "kamehouse-73m.pages.dev"
  ];

  if (legacyHosts.includes(location.hostname.toLowerCase())) {
    const path = location.pathname.replace(/^\/kamehouse-web(?=\/|$)/, "");
    location.replace(`https://${canonicalHost}${path}${location.search}${location.hash}`);
    return;
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  /* ---------- cabecera ---------- */

  const header = document.querySelector(".site-header");
  if (header) {
    const updateHeader = () => {
      header.dataset.scrolled = String(window.scrollY > 12);
    };
    window.addEventListener("scroll", updateHeader, { passive: true });
    updateHeader();
  }

  /* ---------- enlace activo del nav ---------- */

  const page = document.body.dataset.page || "home";
  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === page) {
      link.setAttribute("aria-current", "page");
    }
  });

  /* ---------- menú móvil ---------- */

  const toggle = document.querySelector("[data-nav-toggle]");
  const menu = document.querySelector("[data-mobile-menu]");

  if (toggle && menu) {
    const setMenu = (open, instant = false) => {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      menu.dataset.open = String(open);
      menu.dataset.instant = String(instant);
      document.body.classList.toggle("menu-open", open);
      header?.classList.toggle("menu-open", open);
      if (open) menu.querySelector("a")?.focus();
    };

    toggle.addEventListener("click", () => {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });

    menu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenu(false, true));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setMenu(false, true);
        toggle.focus();
      }
    });
  }

  /* ---------- revelados al scroll (una sola vez) ---------- */

  document.querySelectorAll("[data-stagger]").forEach((group) => {
    Array.from(group.children)
      .filter((child) => child.hasAttribute("data-reveal"))
      .forEach((child, index) => child.style.setProperty("--i", String(index)));
  });

  const revealEls = Array.from(document.querySelectorAll("[data-reveal]"));

  if (!("IntersectionObserver" in window) || reducedMotion.matches) {
    revealEls.forEach((el) => (el.dataset.visible = "true"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.dataset.visible = "true";
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- paralaje decorativo del hero ---------- */

  const hero = document.querySelector(".hero");
  const layers = hero
    ? Array.from(hero.querySelectorAll("[data-parallax]")).map((el) => ({
        el,
        depth: Number.parseFloat(el.dataset.parallax) || 0.1,
      }))
    : [];

  const emblemStack = hero?.querySelector("[data-emblem-tilt]");

  if (hero && layers.length && !reducedMotion.matches) {
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frame = null;

    const tick = () => {
      currentX += (targetX - currentX) * 0.09;
      currentY += (targetY - currentY) * 0.09;
      layers.forEach(({ el, depth }) => {
        el.style.transform = `translate3d(${(currentX * depth).toFixed(2)}px, ${(currentY * depth).toFixed(2)}px, 0)`;
      });
      if (emblemStack) {
        emblemStack.style.transform =
          `rotateY(${(currentX * 26).toFixed(2)}deg) rotateX(${(-currentY * 20).toFixed(2)}deg)`;
      }
      if (
        Math.abs(targetX - currentX) > 0.001 ||
        Math.abs(targetY - currentY) > 0.001
      ) {
        frame = requestAnimationFrame(tick);
      } else {
        frame = null;
      }
    };

    const aim = (x, y) => {
      targetX = x;
      targetY = y;
      if (frame === null) frame = requestAnimationFrame(tick);
    };

    const aimFromClient = (clientX, clientY) => {
      const rect = hero.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      aim(x - 0.5, y - 0.5);
    };

    if (finePointer.matches) {
      hero.addEventListener("pointermove", (event) =>
        aimFromClient(event.clientX, event.clientY)
      );
      hero.addEventListener("pointerleave", () => aim(0, 0));
    } else {
      const heroInView = () => {
        const rect = hero.getBoundingClientRect();
        return rect.bottom > 0 && rect.top < window.innerHeight;
      };
      const touchAim = (event) => {
        const touch = event.touches[0];
        if (!touch || !heroInView()) return;
        aimFromClient(touch.clientX, touch.clientY);
      };
      const resetAim = () => aim(0, 0);

      window.addEventListener("touchstart", touchAim, { passive: true });
      window.addEventListener("touchmove", touchAim, { passive: true });
      window.addEventListener("touchend", resetAim, { passive: true });
      window.addEventListener("touchcancel", resetAim, { passive: true });
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }
    });
  }

  /* ---------- filtros de horarios ---------- */

  const filters = document.querySelector("[data-filters]");
  if (filters) {
    const indicator = filters.querySelector(".filters__indicator");
    const buttons = Array.from(filters.querySelectorAll(".filter-btn"));
    const items = Array.from(document.querySelectorAll("[data-filter-item]"));

    const positionIndicator = (button) => {
      if (!indicator || !button) return;
      indicator.style.width = `${button.offsetWidth}px`;
      indicator.style.transform = `translateX(${button.offsetLeft}px)`;
    };

    const applyFilter = (value, button) => {
      buttons.forEach((btn) =>
        btn.setAttribute("aria-selected", String(btn === button))
      );
      items.forEach((item) => {
        item.hidden = value !== "all" && item.dataset.filterItem !== value;
      });
      positionIndicator(button);
    };

    buttons.forEach((button) => {
      button.addEventListener("click", () =>
        applyFilter(button.dataset.filter, button)
      );
    });

    window.addEventListener(
      "resize",
      () => positionIndicator(filters.querySelector('[aria-selected="true"]')),
      { passive: true }
    );

    positionIndicator(filters.querySelector('[aria-selected="true"]'));
  }

  /* ---------- lightbox de galería ---------- */

  const lightbox = document.querySelector("[data-lightbox]");
  if (lightbox) {
    const lbImage = lightbox.querySelector("[data-lb-image]");
    const lbCaption = lightbox.querySelector("[data-lb-caption]");
    const lbHint = lightbox.querySelector("[data-lb-hint]");
    const closeButton = lightbox.querySelector("[data-lb-close]");
    let lastTrigger = null;

    const touchQuery = window.matchMedia("(hover: none) and (pointer: coarse)");
    const updateHint = () => {
      if (!lbHint) return;
      lbHint.textContent = touchQuery.matches
        ? "Toca fuera de la foto para cerrar"
        : "Pulsa Esc para cerrar";
    };
    updateHint();
    if (touchQuery.addEventListener) {
      touchQuery.addEventListener("change", updateHint);
    } else {
      touchQuery.addListener(updateHint);
    }

    const openLightbox = (trigger) => {
      lastTrigger = trigger;
      lbImage.src = trigger.dataset.full || trigger.querySelector("img")?.src || "";
      lbImage.alt = trigger.dataset.caption || "";
      lbCaption.textContent = trigger.dataset.caption || "";
      updateHint();
      lightbox.dataset.instant = "false";
      lightbox.dataset.open = "true";
      document.body.classList.add("menu-open");
      closeButton?.focus();
    };

    const closeLightbox = (instant = false) => {
      lightbox.dataset.instant = String(instant);
      lightbox.dataset.open = "false";
      document.body.classList.remove("menu-open");
      lastTrigger?.focus();
    };

    document.querySelectorAll("[data-gallery-trigger]").forEach((trigger) => {
      trigger.addEventListener("click", () => openLightbox(trigger));
    });

    closeButton?.addEventListener("click", () => closeLightbox());
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && lightbox.dataset.open === "true") {
        closeLightbox(true);
      }
    });
  }

  /* ---------- formulario de contacto (mailto, sin backend) ---------- */

  const contactForm = document.querySelector("[data-contact-form]");
  if (contactForm) {
    const note = document.querySelector("[data-form-note]");
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
      }

      const data = new FormData(contactForm);
      const email = contactForm.dataset.email || "1erkamehouse@gmail.com";
      const subject = `Clase de prueba — ${data.get("nombre") || "Nuevo estudiante"}`;
      const body = [
        `Nombre: ${data.get("nombre") || ""}`,
        `Teléfono: ${data.get("telefono") || ""}`,
        `Correo: ${data.get("email") || ""}`,
        `Disciplina: ${data.get("disciplina") || ""}`,
        "",
        "Mensaje:",
        data.get("mensaje") || "",
      ].join("\n");

      window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      if (note) {
        note.dataset.state = "ok";
        note.textContent =
          "Se abrió tu aplicación de correo con el mensaje listo. Envíalo desde ahí.";
      }
    });
  }

  /* ---------- año del footer ---------- */

  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
})();
