// Mark the page as JS-enabled so the CSS can hide text for the animation
document.documentElement.classList.add("js");

document.addEventListener("DOMContentLoaded", () => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  initNav();

  const hero = document.querySelector(".hero");
  if (hero) initHero(hero, reduceMotion);

  initWorkList();
  initScrollReveal(reduceMotion);
});

/* Reveals the headline, then "writes" the script signature and its flourish */
function initHero(hero, reduceMotion) {
  const svg = hero.querySelector(".signature");
  const text = svg.querySelector(".signature-text");
  const reveal = svg.querySelector(".write-reveal");
  const flourish = svg.querySelector(".flourish");
  const nib = svg.querySelector(".pen-nib");
  const flourishLength = flourish.getTotalLength();

  // Hide the flourish by offsetting its dash by its full length
  flourish.style.strokeDasharray = flourishLength;
  flourish.style.strokeDashoffset = flourishLength;

  // Start the headline reveal right away
  requestAnimationFrame(() => hero.classList.add("is-ready"));

  if (reduceMotion) {
    reveal.setAttribute("width", "100%");
    flourish.style.strokeDashoffset = 0;
    return;
  }

  // Wait for the script font so we measure the real letter shapes
  document.fonts.load('120px "Great Vibes"').then(() => {
    const box = text.getBBox();
    reveal.setAttribute("x", box.x);

    setTimeout(() => {
      // Step 1: write the name left to right
      setTimeout(() => {
      // Step 1: write the name left to right
      animate(3200, (t) => {
        reveal.setAttribute("width", box.width * t);
      }, () => {
        // Step 2: draw the flourish with the pen nib riding the tip
        nib.classList.add("is-writing");
        animate(1800, (t) => {
          const drawn = flourishLength * t;
          flourish.style.strokeDashoffset = flourishLength - drawn;
          const point = flourish.getPointAtLength(drawn);
          nib.setAttribute("cx", point.x);
          nib.setAttribute("cy", point.y);
        }, () => nib.classList.remove("is-writing"));
      });
    }, 2800);
        // Step 2: draw the flourish with the pen nib riding the tip
        nib.classList.add("is-writing");
        animate(1100, (t) => {
          const drawn = flourishLength * t;
          flourish.style.strokeDashoffset = flourishLength - drawn;
          const point = flourish.getPointAtLength(drawn);
          nib.setAttribute("cx", point.x);
          nib.setAttribute("cy", point.y);
        }, () => nib.classList.remove("is-writing"));
      });
    }, 1300);
  };

  // Parallax: the signature drifts gently opposite the mouse
  hero.addEventListener("mousemove", (e) => {
    const rect = hero.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    svg.style.transform = `translate(${x * -20}px, ${y * -14}px)`;
  });

  hero.addEventListener("mouseleave", () => {
    svg.style.transform = "";
  });


/* Runs a frame-by-frame animation; update() receives eased progress from 0 to 1 */
function animate(duration, update, done) {
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  let start = null;

  function frame(now) {
    if (!start) start = now;
    const progress = Math.min((now - start) / duration, 1);
    update(easeInOut(progress));
    if (progress < 1) requestAnimationFrame(frame);
    else if (done) done();
  }

  requestAnimationFrame(frame);
}

/* Fades in any .reveal element when it scrolls into view */
function initScrollReveal(reduceMotion) {
  const items = document.querySelectorAll(".reveal");

  if (reduceMotion || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.2 });

  items.forEach((el) => observer.observe(el));
}

/* Opens and closes the hamburger menu on tablet and mobile */
function initNav() {
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if (!toggle || !links) return;

  function setOpen(open) {
    toggle.setAttribute("aria-expanded", open);
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    links.classList.toggle("is-open", open);
  }

  toggle.addEventListener("click", () => {
    setOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  // Close after choosing a link
  links.addEventListener("click", (e) => {
    if (e.target.closest("a")) setOpen(false);
  });

  // Close with the Escape key and return focus to the button
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      toggle.focus();
    }
  });

  // Reset if the window is resized back to desktop width
  window.matchMedia("(min-width: 901px)").addEventListener("change", (e) => {
    if (e.matches) setOpen(false);
  });
}

/* Work page: expanding rows and a preview image that follows the mouse */
function initWorkList(reduceMotion) {
  const items = document.querySelectorAll(".work-item");
  if (!items.length) return;

  let preview = null;   // created below, only on devices with a mouse

  // Open and close each row
  items.forEach((item) => {
    const button = item.querySelector(".work-toggle");
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", open);
      item.classList.toggle("is-open", open);
      if (open && preview) preview.classList.remove("is-visible");
    });
  });

  // The floating preview only makes sense with a real mouse
  const hasMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!hasMouse || reduceMotion) return;

  preview = document.createElement("div");
  preview.className = "work-preview";
  preview.setAttribute("aria-hidden", "true");
  const img = document.createElement("img");
  img.alt = "";
  preview.appendChild(img);
  document.body.appendChild(preview);

  let mouseX = 0, mouseY = 0;   // where the mouse is
  let x = 0, y = 0;             // where the preview is
  let frameId = null;

  // Each frame, move the preview 15% of the way toward the mouse,
  // which makes it glide and trail slightly behind
  function follow() {
    x += (mouseX - x) * 0.15;
    y += (mouseY - y) * 0.15;
    preview.style.translate = `${x}px ${y}px`;
    frameId = requestAnimationFrame(follow);
  }

  items.forEach((item) => {
    const src = item.dataset.preview;
    if (!src) return;
    const button = item.querySelector(".work-toggle");

    button.addEventListener("mouseenter", (e) => {
      if (item.classList.contains("is-open")) return;
      img.src = src;
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!frameId) {
        x = mouseX;
        y = mouseY;
        frameId = requestAnimationFrame(follow);
      }
      preview.classList.add("is-visible");
    });

    button.addEventListener("mousemove", (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    });

    button.addEventListener("mouseleave", () => {
      preview.classList.remove("is-visible");
      cancelAnimationFrame(frameId);
      frameId = null;
    });
  });
}
/* Work page: expanding rows and a direction-aware ink fill on hover */
function initWorkList() {
  const items = document.querySelectorAll(".work-item");
  if (!items.length) return;

  // Open and close each row
  items.forEach((item) => {
    const button = item.querySelector(".work-toggle");
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", open);
      item.classList.toggle("is-open", open);
    });
  });

  // The ink fill only makes sense with a real mouse
  const hasMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!hasMouse) return;

  // Was the mouse in the top half or bottom half of the row?
  function setSide(button, e) {
    const rect = button.getBoundingClientRect();
    const fromTop = e.clientY < rect.top + rect.height / 2;
    button.classList.toggle("from-top", fromTop);
    button.classList.toggle("from-bottom", !fromTop);
  }

  items.forEach((item) => {
    const button = item.querySelector(".work-toggle");

    // Ink floods in from the side the mouse entered
    button.addEventListener("mouseenter", (e) => {
      setSide(button, e);
      button.classList.add("is-inked");
    });

    // Ink drains out the side the mouse left
    button.addEventListener("mouseleave", (e) => {
      setSide(button, e);
      button.classList.remove("is-inked");
    });
  });
}