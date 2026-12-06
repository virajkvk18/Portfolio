// HTML layer: everything readable sits in the DOM over the canvas.
import { PROJECTS, MORE_PROJECTS, JOURNEY, ANATOMY, DESIGN, GITHUB } from "./content.js";
import { audio } from "./audio.js";

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
const linkBtn = ([label, href], ghost) =>
  `<a class="btn${ghost ? " is-ghost" : ""}" href="${esc(href)}"${href.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${esc(label)} ↗</a>`;

export function createUI({ scrollToProject, lockScroll }) {
  // ------------------------------------------------ story lines
  const lines = [...document.querySelectorAll("#story .line")].map((el) => ({
    el, ch: el.dataset.ch, from: +el.dataset.from, to: +el.dataset.to,
  }));
  function updateLines(ch, t) {
    for (const l of lines) {
      let o = 0, y = 0;
      if (l.ch === ch) {
        const fin = Math.min(1, Math.max(0, (t - l.from) / 0.05));
        const fout = Math.min(1, Math.max(0, (l.to - t) / 0.05));
        o = Math.min(fin, fout);
        y = (1 - fin) * 26 - (1 - fout) * 26;
      }
      l.el.style.opacity = o.toFixed(3);
      l.el.style.setProperty("--y", y.toFixed(1) + "px");
      l.el.style.visibility = o > 0.001 ? "visible" : "hidden";
    }
  }

  // ------------------------------------------------ projects
  const wheel = $("#projects .wheel");
  const titles = PROJECTS.map((p) => {
    const h = document.createElement("h3");
    h.textContent = p.name;
    wheel.appendChild(h);
    return h;
  });
  const info = {
    box: $(".project-info"), tags: $(".project-tags"), name: $(".project-name"), tagline: $(".project-tagline"),
    metricB: $(".project-metric b"), metricS: $(".project-metric span"), count: $("#project-count"),
    next: $("#project-next"), open: $("#project-open"),
  };
  let current = 0;
  function setProject(i, dir = 1) {
    current = i;
    const p = PROJECTS[i];
    $("#projects").style.setProperty("--tint", p.tint);
    info.tags.textContent = p.tags.join(" · ");
    info.name.textContent = p.name;
    info.tagline.textContent = p.tagline;
    info.metricB.textContent = p.metric[0];
    info.metricS.textContent = p.metric[1];
    info.count.textContent = `${pad(i + 1)} / ${pad(PROJECTS.length)}`;
    info.next.lastChild.textContent = i === PROJECTS.length - 1 ? " More projects →" : " Next →";
    if (window.gsap) window.gsap.fromTo(info.box, { y: 16 * dir, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.6, ease: "power3.out", overwrite: true });
  }
  function updateWheel(f) {
    const step = Math.min(innerHeight * 0.17, 150);
    titles.forEach((h, i) => {
      const d = i - f;
      const a = Math.abs(d);
      h.style.transform = `translate3d(0, ${(d * step).toFixed(1)}px, ${(-a * 130).toFixed(1)}px) translateY(-50%) rotateX(${(-d * 24).toFixed(2)}deg)`;
      h.style.opacity = Math.max(0, 1 - a * 0.42).toFixed(3);
      h.classList.toggle("is-current", a < 0.5);
    });
  }
  info.next.addEventListener("click", () => {
    if (current === PROJECTS.length - 1) openList();
    else scrollToProject(current + 1);
  });
  info.open.addEventListener("click", () => openProject(PROJECTS[current]));
  [info.next, info.open].forEach((b) => b.addEventListener("pointerenter", () => audio.hover()));

  // ------------------------------------------------ project page
  const page = $("#project-page");
  const body = $(".project-body");
  let lastFocus = null;
  function projectHTML(p, i) {
    const split = p.split
      ? `<div class="pp-split"><div><span class="mono">The human part</span><p>${esc(p.split[0])}</p></div><div><span class="mono">The machine part</span><p>${esc(p.split[1])}</p></div></div>`
      : "";
    return `
      <p class="pp-tags mono">${pad(i + 1)} / ${pad(PROJECTS.length)} · ${esc(p.tags.join(" · "))}</p>
      <h2 class="pp-title">${esc(p.name)}</h2>
      <p class="pp-tagline">${esc(p.tagline)}</p>
      <p class="pp-metric"><b>${esc(p.metric[0])}</b><span class="mono">${esc(p.metric[1])}</span></p>
      <p class="pp-lead">${esc(p.text)}</p>
      ${split}
      ${p.more ? `<p class="pp-more">${esc(p.more)}</p>` : ""}
      ${p.image ? `<img class="pp-image" src="${esc(p.image)}" alt="${esc(p.name)} screenshot" loading="lazy">` : ""}
      <div class="pp-links">${p.links.map((l, k) => linkBtn(l, k > 0)).join("")}
        <button type="button" class="btn is-ghost" data-next="${(i + 1) % PROJECTS.length}">Next: ${esc(PROJECTS[(i + 1) % PROJECTS.length].name)} →</button>
        <button type="button" class="btn is-ghost" data-list>All projects</button></div>`;
  }
  function listHTML() {
    const card = (p) => `<article>
        ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)} screenshot" loading="lazy">` : ""}
        <p class="mono">${esc(p.tags.join(" · "))}</p><h3>${esc(p.name)}</h3><p>${esc(p.text)}</p>
        <div class="pp-links">${p.links.map((l, k) => linkBtn(l, k > 0)).join("")}</div></article>`;
    return `
      <p class="pp-tags mono">More projects</p>
      <h2 class="pp-title">Everything else.</h2>
      <p class="pp-tagline">Client work, experiments and hackathon builds.</p>
      <div class="pp-list">${MORE_PROJECTS.map(card).join("")}</div>
      <div class="pp-links"><a class="btn" href="${GITHUB}?tab=repositories" target="_blank" rel="noopener">All repositories on GitHub ↗</a></div>`;
  }
  function show(html, tint) {
    body.innerHTML = html;
    page.style.setProperty("--tint", tint);
    if (page.hidden) {
      lastFocus = document.activeElement;
      page.hidden = false;
      lockScroll(true);
      audio.open();
      requestAnimationFrame(() => requestAnimationFrame(() => page.classList.add("is-open")));
    }
    page.scrollTop = 0;
    $("#project-close").focus({ preventScroll: true });
  }
  function openProject(p) { show(projectHTML(p, PROJECTS.indexOf(p)), p.tint); }
  function openList() { show(listHTML(), "#c7ff4a"); }
  function closePage() {
    if (page.hidden) return;
    page.classList.remove("is-open");
    audio.close();
    lockScroll(false);
    setTimeout(() => { page.hidden = true; body.innerHTML = ""; }, 700);
    lastFocus && lastFocus.focus({ preventScroll: true });
  }
  $("#project-close").addEventListener("click", closePage);
  addEventListener("keydown", (e) => { if (e.key === "Escape") closePage(); });
  body.addEventListener("click", (e) => {
    const n = e.target.closest("[data-next]");
    if (n) { const i = +n.dataset.next; scrollToProject(i, true); openProject(PROJECTS[i]); audio.switchProject(1); }
    if (e.target.closest("[data-list]")) openList();
  });

  // ------------------------------------------------ design caption
  const caption = $(".design-caption");
  let designShown = -1;
  function setDesign(i) {
    if (i === designShown) return;
    designShown = i;
    caption.textContent = `${pad(i + 1)} / ${pad(DESIGN.length)} · ${DESIGN[i].title}`;
  }

  // ------------------------------------------------ journey
  const jc = { box: $(".journey-card"), when: $(".journey-when"), kicker: $(".journey-kicker"), title: $(".journey-card h2"), text: $(".journey-text"), link: $(".journey-link") };
  const dots = JOURNEY.map(() => { const li = document.createElement("li"); $(".journey-dots").appendChild(li); return li; });
  function setJourney(i) {
    const j = JOURNEY[i];
    jc.when.textContent = `${pad(i + 1)} / ${pad(JOURNEY.length)} · ${j.when}`;
    jc.kicker.textContent = j.kicker;
    jc.title.textContent = j.title;
    jc.text.textContent = j.text;
    if (j.link) { jc.link.hidden = false; jc.link.textContent = j.link[0] + " ↗"; jc.link.href = j.link[1]; }
    else jc.link.hidden = true;
    dots.forEach((d, k) => d.classList.toggle("is-on", k === i));
    if (window.gsap) window.gsap.fromTo(jc.box.children, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.05, ease: "power3.out", overwrite: true });
  }

  // ------------------------------------------------ anatomy plate
  const notesEl = $(".plate-notes");
  const svg = $(".plate-lines");
  const NS = "http://www.w3.org/2000/svg";
  const slots = { left: 0, right: 0 };
  const notes = ANATOMY.map((a) => {
    const li = document.createElement("li");
    li.className = "is-" + a.side;
    li.innerHTML = `<i>${esc(a.fig)}</i><h3>${esc(a.title)}</h3><p>${esc(a.text)}</p>`;
    li.style.top = `${40 + slots[a.side]++ * 17}%`;
    notesEl.appendChild(li);
    const path = document.createElementNS(NS, "path");
    const dot = document.createElementNS(NS, "circle");
    dot.setAttribute("r", "3");
    svg.append(path, dot);
    return { ...a, li, path, dot };
  });
  /** `project(name)` returns the anchor's screen position, or null. */
  function updatePlate(project, reveal) {
    notes.forEach((n, i) => {
      const k = Math.min(1, Math.max(0, reveal * 3 - i * 0.25));
      n.li.style.opacity = k.toFixed(3);
      n.path.style.opacity = n.dot.style.opacity = k.toFixed(3);
      const p = project(n.anchor);
      if (!p) return;
      const r = n.li.getBoundingClientRect();
      const x0 = n.side === "left" ? r.right + 12 : r.left - 12;
      const y0 = r.top + 14;
      const xm = x0 + (p.x - x0) * 0.45;
      n.path.setAttribute("d", `M${x0.toFixed(1)} ${y0.toFixed(1)} L${xm.toFixed(1)} ${y0.toFixed(1)} L${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
      n.dot.setAttribute("cx", p.x.toFixed(1));
      n.dot.setAttribute("cy", p.y.toFixed(1));
    });
  }

  // ------------------------------------------------ contact form
  const form = $("#enquiry-form");
  const status = $("#form-status");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    status.className = "";
    if (!data.name?.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email || "") || !data.message?.trim()) {
      status.textContent = "Please add your name, a valid email and a short message.";
      status.className = "is-error";
      return;
    }
    const btn = form.querySelector("button");
    btn.disabled = true;
    status.textContent = "Sending…";
    data._subject = `Portfolio Enquiry: ${data["enquiry-type"] || "General"} from ${data.name}`;
    data._replyto = data.email;
    data._captcha = "false";
    data._template = "table";
    const post = (url) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) });
    let ok = false;
    try { ok = (await post("/api/contact")).ok; } catch (_) { /* fall through */ }
    if (!ok) {
      try {
        const r = await post("https://formsubmit.co/ajax/virajvishwakarma672@gmail.com");
        const j = await r.json().catch(() => ({}));
        ok = r.ok || j.success === "true" || j.success === true;
      } catch (_) { /* reported below */ }
    }
    btn.disabled = false;
    if (ok) {
      form.reset();
      status.textContent = "Thanks — your enquiry has been sent. I'll get back to you soon.";
      audio.settle();
    } else {
      status.textContent = "That didn't send. Please email virajvishwakarma672@gmail.com or message me on WhatsApp.";
      status.className = "is-error";
    }
  });

  return { updateLines, setProject, updateWheel, setDesign, setJourney, updatePlate, closePage, get pageOpen() { return !page.hidden; } };
}
