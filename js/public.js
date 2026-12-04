/* Sitio público */
document.addEventListener("DOMContentLoaded", async () => {
  const cfg = window.NI_CONFIG, u = window.NIu, $ = (s) => document.querySelector(s);

  if (!NI.live) document.body.insertAdjacentHTML("afterbegin", '<div class="demo-bar">Modo demostración: el registro y los mensajes se guardan sólo en este navegador.</div>');

  // Header: borde al hacer scroll + menú móvil
  const header = $(".site-header"), nav = $("#nav"), toggle = $(".nav-toggle");
  addEventListener("scroll", () => header.classList.toggle("scrolled", scrollY > 8), { passive: true });
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
    toggle.innerHTML = `<svg><use href="#i-${open ? "x" : "menu"}"/></svg>`;
  });
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", false); toggle.innerHTML = '<svg><use href="#i-menu"/></svg>'; } });

  // Si ya hay sesión, el botón lleva al panel
  NI.getUser().then((user) => {
    if (user) { const a = $("[data-auth-link]"); a.textContent = "Mi panel"; a.href = "panel.html"; }
  });

  // Representantes
  const reps = cfg.representantes || [];
  const foto = (r, alt) => r.foto ? `<img src="${u.esc(r.foto)}" alt="${alt ? u.esc(r.nombre) : ""}" loading="lazy">` : `<span class="initials" aria-hidden="true">${u.esc(u.iniciales(r.nombre))}</span>`;
  $("#repMini").innerHTML = reps.map(r => `<figure>${foto(r)}<figcaption>${u.esc(r.nombre)}${r.partido ? `<span>${u.esc(r.partido)}</span>` : ""}</figcaption></figure>`).join("");
  $("#reps").innerHTML = reps.map(r => `<article class="rep reveal">${foto(r, true)}<div><h3>${u.esc(r.nombre)}</h3><p>${[r.cargo, r.partido].filter(Boolean).map(u.esc).join(" · ")}</p></div></article>`).join("");
  $("#repCount").textContent = reps.length;
  const enConsejo = new Set(reps.map(r => r.nombre));
  $("#teamStrip").insertAdjacentHTML("beforeend", (cfg.equipo || []).filter(([n]) => !enConsejo.has(n)).map(([n, p]) => `<span>${u.esc(n)}${p ? ` <small>· ${u.esc(p)}</small>` : ""}</span>`).join(""));

  // Contacto
  const links = [];
  if (cfg.email) links.push(`<li><a href="mailto:${u.esc(cfg.email)}"><svg><use href="#i-mail"/></svg>${u.esc(cfg.email)}</a></li>`);
  if (cfg.whatsapp) links.push(`<li><a href="https://wa.me/${u.esc(cfg.whatsapp)}" target="_blank" rel="noopener"><svg><use href="#i-whatsapp"/></svg>WhatsApp</a></li>`);
  if (cfg.instagram) links.push(`<li><a href="${u.esc(cfg.instagram)}" target="_blank" rel="noopener"><svg><use href="#i-instagram"/></svg>@blanca_nuevas_ideas</a></li>`);
  $("#contactList").innerHTML = links.join("");
  $("#year").textContent = new Date().getFullYear();

  // Novedades públicas
  const news = (await NI.novedades({ soloPublicas: true })).slice(0, 3);
  $("#newsGrid").innerHTML = news.length ? news.map(n => `
    <article class="news reveal">
      <div class="meta"><span class="tag">${u.esc(n.categoria)}</span><time datetime="${u.esc(n.fecha)}">${u.fecha(n.fecha)}</time></div>
      <h3>${u.esc(n.titulo)}</h3>
      <p>${u.esc(n.resumen)}</p>
      <a href="acceso.html" class="muted" style="font-size:.88rem;font-weight:600">Leer completo en el panel →</a>
    </article>`).join("") : "";
  if (!news.length) { $("#novedades").hidden = true; document.querySelectorAll('a[href="#novedades"]').forEach(a => a.hidden = true); }

  // Formulario de contacto
  const form = $("#contactForm"), alert = $("#cAlert");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (!data.nombre.trim() || !/^\S+@\S+\.\S+$/.test(data.email) || !data.mensaje.trim()) {
      alert.className = "alert error show"; alert.textContent = "Completá nombre, un email válido y tu mensaje."; return;
    }
    const btn = form.querySelector("button"); btn.disabled = true;
    const { error } = await NI.enviarMensaje(data);
    btn.disabled = false;
    alert.className = "alert show " + (error ? "error" : "ok");
    alert.textContent = error ? "No pudimos enviar el mensaje. Probá de nuevo en un rato." : "¡Gracias! Recibimos tu mensaje y te respondemos a la brevedad.";
    if (!error) form.reset();
  });

  // Aparición al hacer scroll
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }), { threshold: .12 }) : null;
  document.querySelectorAll(".reveal").forEach((el, i) => { el.style.transitionDelay = (i % 4) * 60 + "ms"; io ? io.observe(el) : el.classList.add("in"); });
});
