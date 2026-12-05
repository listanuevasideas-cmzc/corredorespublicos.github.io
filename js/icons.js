/* Íconos de línea (estilo Lucide). Uso: <svg><use href="#i-nombre"/></svg> */
(function () {
  const p = {
    logo: '<rect x="5" y="5" width="30" height="30" rx="8" fill="none" stroke="currentColor" stroke-width="2"/><text x="20" y="24.5" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="600" font-size="18" fill="currentColor" stroke="none">cp</text>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    news: '<path d="M4 5h13v14a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v10a2 2 0 0 1-2 2M8 9h5M8 13h5M8 17h3"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M10.6 5.1A10 10 0 0 1 12 5c6.500 0 10 7 10 7a17 17 0 0 1-2.2 3.1M6.600 6.600C3.700 8.500 2 12 2 12s3.500 7 10 7a9.700 9.700 0 0 0 5.400-1.600M9.900 9.900a3 3 0 0 0 4.200 4.200M3 3l18 18"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    home: '<path d="m3 11 9-7 9 7"/><path d="M5 10v10h14V10"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6" fill="currentColor"/>',
    whatsapp: '<path d="M20 12a8 8 0 0 1-11.8 7L4 20l1.1-4A8 8 0 1 1 20 12z"/><path d="M9 9.5c.3 2.2 2.3 4.2 4.5 4.5l1-1.2 1.8.8-.4 1.4c-3.4.4-7.4-3.6-7-7l1.4-.4.8 1.8z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
    graduation: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5M22 9v6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'
  };
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">' +
    Object.entries(p).map(([k, v]) =>
      `<symbol id="i-${k}" viewBox="${k === "logo" ? "0 0 40 40" : "0 0 24 24"}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${v}</symbol>`
    ).join("") + "</svg>";
  document.addEventListener("DOMContentLoaded", () => document.body.insertAdjacentHTML("afterbegin", svg));
  window.ico = (n, cls) => `<svg class="${cls || ""}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
})();

/* Botón para ver u ocultar cada contraseña */
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll('input[type="password"]').forEach((input) => {
    const caja = document.createElement("div"), b = document.createElement("button");
    caja.className = "pass-box"; b.type = "button"; b.className = "pass-eye";
    input.replaceWith(caja); caja.append(input, b);
    const poner = (ver) => {
      input.type = ver ? "text" : "password";
      b.innerHTML = `<svg><use href="#i-${ver ? "eyeoff" : "eye"}"/></svg>`;
      b.setAttribute("aria-label", ver ? "Ocultar contraseña" : "Ver contraseña");
      b.title = b.getAttribute("aria-label");
    };
    b.addEventListener("click", () => poner(input.type === "password"));
    // Al enviar o limpiar el formulario vuelve a quedar oculta
    input.form?.addEventListener("submit", () => poner(false));
    input.form?.addEventListener("reset", () => poner(false));
    poner(false);
  });
});
