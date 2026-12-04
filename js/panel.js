/* Panel privado del colegiado */
document.addEventListener("DOMContentLoaded", async () => {
  const $ = (s) => document.querySelector(s), u = window.NIu, cfg = window.NI_CONFIG;
  const say = (el, type, msg) => { el.className = "alert show " + type; el.textContent = msg; };
  const logout = async () => { await NI.signOut(); location.href = "index.html"; };

  const user = await NI.getUser();
  if (!user) {
    // Si venimos de un link de email vencido o ya usado, Supabase lo indica en la dirección
    const linkInvalido = /error_code=|error=access_denied/.test(location.hash + location.search);
    location.replace("acceso.html" + (linkInvalido ? "?aviso=link-vencido" : ""));
    return;
  }

  if (!NI.live) document.body.insertAdjacentHTML("beforeend", '<div class="demo-bar float">Modo demostración · contenido de ejemplo</div>');

  const p = user.perfil || {};
  if (p.estado !== "aprobado") {
    $("#app").replaceWith($("#tplPendiente").content.cloneNode(true));
    document.querySelector("[data-logout]").onclick = logout;
    if (p.estado === "rechazado") {
      document.querySelector(".status-card h1").textContent = "No pudimos verificar tu matrícula";
      document.querySelector(".status-card p").textContent = "Si creés que es un error, escribinos desde el formulario de contacto del sitio con tu número de matrícula.";
    }
    document.body.classList.add("ready");
    return;
  }

  /* ---------- Usuario ---------- */
  const nombre = [p.nombre, p.apellido].filter(Boolean).join(" ") || user.email;
  $("#avatar").textContent = u.iniciales(nombre) || "·";
  $("#whoName").textContent = nombre;
  $("#whoMat").textContent = p.matricula ? "Matrícula " + p.matricula : "";
  const h = new Date().getHours();
  $("#hola").textContent = (h < 12 ? "Buen día" : h < 20 ? "Buenas tardes" : "Buenas noches") + (p.nombre ? ", " + p.nombre : "");
  $("#logout").onclick = logout;
  document.querySelector("[data-salir]").onclick = logout;

  /* ---------- Navegación ---------- */
  const esAdmin = p.rol === "admin" && !!NI.admin;
  const views = ["inicio", "modelos", "calculadoras", "capacitaciones", "consultas", "perfil"].concat(esAdmin ? ["admin"] : []);
  if (esAdmin) document.querySelectorAll("[data-admin]").forEach(el => el.hidden = false);
  const conAgenda = esAdmin || p.ver_agenda === true;
  if (conAgenda) { views.push("agenda"); document.querySelectorAll("[data-agenda]").forEach(el => el.hidden = false); }
  // El administrador aprueba desde Administración; el Colaborador, desde "Registros pendientes"
  const esColab = !esAdmin && p.ver_agenda === true;
  if (esColab) { views.push("solicitudes"); document.querySelectorAll("[data-colab]").forEach(el => el.hidden = false); }
  const side = $("#sidebar"), scrim = $("#scrim");
  const closeSide = () => { side.classList.remove("open"); scrim.classList.remove("show"); };
  $("#openSide").onclick = () => { side.classList.add("open"); scrim.classList.add("show"); };
  scrim.onclick = closeSide;
  const route = () => {
    const v = views.includes(location.hash.slice(1)) ? location.hash.slice(1) : "inicio";
    document.querySelectorAll(".view").forEach(el => el.classList.toggle("active", el.id === "v-" + v));
    document.querySelectorAll("#sideNav a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + v));
    closeSide(); scrollTo(0, 0);
  };
  // Al volver del mail de "Olvidé mi contraseña", Supabase pisa el #... de la dirección con los
  // datos de la sesión (ya leídos en getUser). Detectamos ese caso y abrimos Mi perfil.
  const params = new URLSearchParams(location.search);
  const vieneDeRecuperar = params.get("vista") === "nueva-clave" || /type=recovery/.test(location.hash);
  if (vieneDeRecuperar || params.has("vista")) history.replaceState(null, "", location.pathname + (vieneDeRecuperar ? "#perfil" : location.hash));
  addEventListener("hashchange", route); route();
  document.body.classList.add("ready");

  /* ---------- Contenido ---------- */
  let events = [];

  const dateChip = (iso) => { const d = new Date(iso); return `<div class="date-chip"><span>${d.toLocaleDateString("es-AR", { month: "short" }).replace(".", "")}</span><b>${d.getDate()}</b></div>`; };
  const empty = (t) => `<li class="empty">${t}</li>`;

  /* ---------- Agenda ---------- */
  let contactos = [], agError = false, refrescarAdmin = null, agTipo = "todos", agPartido = "";
  const sinAcentos = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const renderAgenda = () => {
    const q = sinAcentos($("#agBuscar").value.trim());
    const partidos = [...new Set(contactos.map(c => c.partido).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
    if (!partidos.includes(agPartido)) agPartido = "";
    $("#agPartido").innerHTML = '<option value="">Todos los partidos</option>' + partidos.map(x => `<option${x === agPartido ? " selected" : ""}>${u.esc(x)}</option>`).join("");
    const base = contactos.filter(c => (!q || sinAcentos([c.nombre, c.telefono, c.email, c.matricula, c.partido, c.etiqueta, c.notas].join(" ")).includes(q)) && (!agPartido || c.partido === agPartido));
    const grupos = { todos: ["Todos", () => true], registrado: ["Registrados", c => c.origen === "registrado"], manual: ["Agregados a mano", c => c.origen === "manual"] };
    $("#agTipos").innerHTML = Object.entries(grupos).map(([k, [l, f]]) => `<button class="chip" data-agtipo="${k}" aria-pressed="${agTipo === k}">${l} <span class="muted">${base.filter(f).length}</span></button>`).join("");
    const lista = base.filter(grupos[agTipo][1]);
    const tel = (t) => `<a href="https://wa.me/${u.whatsapp(t)}" target="_blank" rel="noopener" title="Escribir por WhatsApp">${u.esc(t)}</a>`;
    $("#agLista").innerHTML = agError ? empty("No se pudo cargar la agenda.") : lista.map(c => `<li class="adm-row"><div class="adm-main">
      <div class="t">${u.esc(c.nombre || "(sin nombre)")} ${c.etiqueta ? `<span class="tag sand">${u.esc(c.etiqueta)}</span>` : ""}</div>
      <div class="s">${[c.telefono ? tel(c.telefono) : "", c.email ? `<a href="mailto:${encodeURIComponent(c.email)}">${u.esc(c.email)}</a>` : "", c.matricula ? "Matrícula " + u.esc(c.matricula) : "", u.esc(c.partido || "")].filter(Boolean).join(" · ")}</div>
      ${c.notas ? `<div class="s">${u.esc(c.notas)}</div>` : ""}</div><div class="adm-acc">${c.telefono ? `<a class="btn sm wa" href="https://wa.me/${u.whatsapp(c.telefono)}" target="_blank" rel="noopener">Contactar por WhatsApp</a>` : ""}${esAdmin ? `<button class="btn sm ghost danger" data-quitar="${contactos.indexOf(c)}">Eliminar</button>` : ""}</div></li>`).join("") || empty(contactos.length ? "No hay coincidencias." : "La agenda está vacía.");
  };
  $("#agBuscar").addEventListener("input", renderAgenda);
  $("#agPartido").addEventListener("change", (e) => { agPartido = e.target.value; renderAgenda(); });
  $("#agTipos").addEventListener("click", (e) => { const b = e.target.closest("[data-agtipo]"); if (b) { agTipo = b.dataset.agtipo; renderAgenda(); } });
  // Eliminar (sólo administrador): un contacto cargado a mano se borra; uno registrado sale de la agenda y conserva su cuenta
  $("#agLista").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-quitar]"); if (!b || !esAdmin) return;
    const c = contactos[+b.dataset.quitar], manual = c.origen === "manual";
    if (!confirm(manual ? `¿Eliminar a ${c.nombre}? No se puede deshacer.` : `¿Eliminar a ${c.nombre} de la agenda? Su cuenta sigue activa y podés volver a agregarlo desde Administración → Colegiados.`)) return;
    b.disabled = true;
    const { error } = manual ? await NI.admin.borrar("contactos", c.id) : await NI.admin.setPerfil(c.perfil_id, { oculto_agenda: true });
    if (error) { b.disabled = false; return alert("No se pudo eliminar. Probá de nuevo."); }
    await cargarAgenda();
    if (refrescarAdmin) await refrescarAdmin();
  });
  const cargarAgenda = async () => {
    if (!conAgenda) return;
    const { data, error } = await NI.agenda();
    contactos = data; agError = !!error; renderAgenda();
  };

  /* ---------- Registros pendientes (Colaborador) ---------- */
  let solicitudes = [];
  const cargarSolicitudes = async () => {
    if (!esColab) return;
    const { data, error } = await NI.solicitudes();
    solicitudes = data;
    $("#solBadge").hidden = !data.length; $("#solBadge").textContent = data.length;
    $("#solLista").innerHTML = error ? empty("No se pudieron cargar los registros.") : data.map(s => `<li class="adm-row"><div class="adm-main">
      <div class="t">${u.esc([s.nombre, s.apellido].filter(Boolean).join(" ") || "(sin nombre)")}</div>
      <div class="s">Matrícula <b>${u.esc(s.matricula || "—")}</b> · ${u.esc(s.partido || "—")} · ${u.esc(s.email || "")}${s.telefono ? " · " + u.esc(s.telefono) : ""} · registrado el ${u.fecha(s.creado, { day: "numeric", month: "short", year: "numeric" })}</div></div>
      <div class="adm-acc"><button class="btn sm" data-sol="${u.esc(s.id)}" data-ok="1">Aprobar</button><button class="btn sm ghost" data-sol="${u.esc(s.id)}">Rechazar</button></div></li>`).join("") || empty("No hay registros pendientes.");
  };
  $("#solLista").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-sol]"); if (!b) return;
    const s = solicitudes.find(x => x.id === b.dataset.sol), aprobar = !!b.dataset.ok;
    const quien = [s.nombre, s.apellido].filter(Boolean).join(" ") || s.email;
    if (!confirm(`¿${aprobar ? "Aprobar" : "Rechazar"} a ${quien}?`)) return;
    b.disabled = true;
    const { data, error } = await NI.resolverSolicitud(s.id, aprobar);
    if (error) say($("#solAlert"), "error", "No se pudo guardar. Probá de nuevo.");
    else say($("#solAlert"), "ok", data ? `${quien} quedó ${aprobar ? "aprobado/a" : "rechazado/a"}.` : "Ese registro ya había sido resuelto.");
    await Promise.all([cargarSolicitudes(), cargarAgenda()]);
  });

  // Carga (y recarga después de cambios en Administración)
  const cargarContenido = async () => {
    events = await NI.eventos();
    const evHtml = (e) => `<li class="event">${dateChip(e.fecha)}<div style="flex:1;min-width:0"><div class="t">${u.esc(e.titulo)}</div><div class="s">${u.fecha(e.fecha, { weekday: "short", day: "numeric", month: "short" })} · ${u.hora(e.fecha)} h · ${u.esc(e.modalidad)}</div></div><span class="tag ok">${u.esc(e.costo)}</span></li>`;
    $("#homeEvents").innerHTML = events.slice(0, 3).map(evHtml).join("") || empty("No hay capacitaciones programadas.");

    $("#eventList").innerHTML = events.map(e => evHtml(e).replace("</li>", u.url(e.inscripcion) ? `<a class="btn sm" href="${u.esc(u.url(e.inscripcion))}" target="_blank" rel="noopener">Inscribirme</a></li>` : "</li>")).join("") || empty("No hay capacitaciones programadas.");
  };
  await Promise.all([cargarContenido(), cargarAgenda(), cargarSolicitudes()]);
  if (esAdmin && window.initAdmin) refrescarAdmin = window.initAdmin({ user, perfil: p, refrescar: () => Promise.all([cargarContenido(), cargarAgenda()]) });

  /* ---------- Calculadoras ---------- */
  // Acepta formato argentino: "85.000", "450.000,50", "18,52" y también "18.52"
  const num = (v) => {
    const s = String(v || "").trim().replace(/[\s$%]|US/g, ""); if (!s) return NaN;
    if (s.includes(",")) return parseFloat(s.replace(/\./g, "").replace(",", "."));
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) return parseFloat(s.replace(/\./g, ""));
    return parseFloat(s);
  };
  const money = (n, cur) => n.toLocaleString("es-AR", { style: "currency", currency: cur || "ARS", maximumFractionDigits: 2 });
  const line = (a, b, cls) => `<div${cls ? ` class="${cls}"` : ""}><span>${a}</span><b>${b}</b></div>`;

  const hon = () => {
    const m = num($("#hMonto").value), c = num($("#hComp").value) || 0, v = num($("#hVend").value) || 0, cur = $("#hMon").value, iva = +$("#hIva").value / 100;
    if (!(m > 0)) { $("#hRes").innerHTML = '<span class="muted" style="font-size:.9rem">Ingresá el monto para ver el cálculo.</span>'; return; }
    const hc = m * c / 100, hv = m * v / 100, t = hc + hv;
    $("#hRes").innerHTML = line(`Comprador / locatario (${c} %)`, money(hc * (1 + iva), cur)) + line(`Vendedor / locador (${v} %)`, money(hv * (1 + iva), cur)) +
      (iva ? line("IVA incluido", money(t * iva, cur)) : "") + line("Total honorarios", money(t * (1 + iva), cur), "total");
  };
  const proyectar = () => {
    const m = num($("#pMonto").value), inf = num($("#pInf").value), cada = +$("#pCada").value, plazo = +$("#pPlazo").value;
    if (!(m > 0) || isNaN(inf) || inf <= -100) { $("#pRes").innerHTML = '<span class="muted" style="font-size:.9rem">Ingresá el alquiler vigente y la inflación estimada.</span>'; return; }
    const [y, mo] = $("#pDesde").value.split("-").map(Number);
    const cuando = (k) => { if (!y) return `Mes ${k + 1}`; const t = new Date(y, mo - 1 + k, 1).toLocaleDateString("es-AR", { month: "long", year: "numeric" }); return t[0].toUpperCase() + t.slice(1); };
    let filas = "", total = 0, valor = m;
    for (let k = 0; k < plazo; k++) {
      if (k && k % cada === 0) {
        valor = m * Math.pow(1 + inf / 100, k);
        filas += line(`${cuando(k)} (+${((Math.pow(1 + inf / 100, cada) - 1) * 100).toLocaleString("es-AR", { maximumFractionDigits: 2 })} %)`, money(valor));
      }
      total += valor;
    }
    $("#pRes").innerHTML = line(`${cuando(0)} (actual)`, money(m)) + filas + line(`Total estimado en ${plazo} meses`, money(total), "total");
  };
  const alq = () => {
    const m = num($("#aMonto").value), i = num($("#aIni").value), f = num($("#aFin").value), pDir = num($("#aPct").value);
    const pct = i > 0 && f > 0 ? (f / i - 1) * 100 : pDir;
    if (!(m > 0) || isNaN(pct)) { $("#aRes").innerHTML = '<span class="muted" style="font-size:.9rem">Ingresá el alquiler y los índices (o la variación).</span>'; return; }
    if ($("#aMesIni").value && +$("#aMesFin").selectedIndex >= +$("#aMesIni").selectedIndex) { $("#aRes").innerHTML = '<span class="muted" style="font-size:.9rem">El mes final tiene que ser posterior al mes base.</span>'; return; }
    const n = m * (1 + pct / 100);
    $("#aRes").innerHTML = line("Variación aplicada", pct.toLocaleString("es-AR", { maximumFractionDigits: 2 }) + " %") + line("Aumento", money(n - m)) + line("Nuevo alquiler", money(n), "total");
  };
  const fechas = () => {
    const ini = $("#fIni").value, dur = parseInt($("#fDur").value, 10), cada = +$("#fCada").value;
    if (!ini || !(dur > 0)) { $("#fRes").innerHTML = '<span class="muted" style="font-size:.9rem">Elegí la fecha de inicio.</span>'; return; }
    const [y, mo, d] = ini.split("-").map(Number);
    const addM = (k) => { const x = new Date(y, mo - 1 + k, 1); x.setDate(Math.min(d, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return x; };
    const f = (x) => x.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
    let out = "";
    for (let k = cada, i = 1; k < dur; k += cada, i++) out += line(`Ajuste ${i}`, f(addM(k)));
    const fin = addM(dur); fin.setDate(fin.getDate() - 1);
    $("#fRes").innerHTML = (out || line("Ajustes", "Sin ajustes en el plazo")) + line("Vencimiento", f(fin), "total");
  };
  // La estimación copia el alquiler de arriba hasta que se escriba otro
  let montoPropio = false;
  $("#pMonto").addEventListener("input", () => { montoPropio = true; });
  $("#aMonto").addEventListener("input", () => { if (!montoPropio) { $("#pMonto").value = $("#aMonto").value; proyectar(); } });
  [["#calcHon", hon], ["#calcAlq", alq], ["#calcEst", proyectar], ["#calcFechas", fechas]].forEach(([s, fn]) => { const el = $(s); el.addEventListener("input", fn); el.addEventListener("change", fn); el.addEventListener("submit", e => e.preventDefault()); fn(); });

  /* ---------- IPC oficial (INDEC, publicado en datos.gob.ar) ---------- */
  (async () => {
    const ini = $("#aMesIni"), fin = $("#aMesFin"), nota = $("#aFuente");
    const mes = (iso) => { const t = new Date(iso + "T12:00").toLocaleDateString("es-AR", { month: "long", year: "numeric" }); return t[0].toUpperCase() + t.slice(1); };
    try {
      const r = await fetch("https://apis.datos.gob.ar/series/api/series/?ids=148.3_INIVELNAL_DICI_M_26&sort=desc&limit=72&format=json");
      if (!r.ok) throw new Error(r.status);
      const datos = (await r.json()).data.filter(d => d[1] > 0);
      if (!datos.length) throw new Error("sin datos");
      const opciones = datos.map(([f, v]) => `<option value="${Number(v)}">${u.esc(mes(f))}</option>`).join("");
      ini.innerHTML = '<option value="">Elegir…</option>' + opciones;
      fin.innerHTML = '<option value="">Elegir…</option>' + opciones;
      fin.selectedIndex = 1;
      ini.selectedIndex = Math.min(4, datos.length); // por defecto, los últimos 3 meses
      ini.disabled = fin.disabled = false;
      // Inflación sugerida: promedio mensual de los últimos 3 meses publicados
      if (datos.length > 3 && !$("#pInf").value) {
        const prom = (Math.pow(datos[0][1] / datos[3][1], 1 / 3) - 1) * 100;
        $("#pInf").value = prom.toFixed(2).replace(".", ",");
        $("#pInfNota").textContent = "Inflación sugerida: promedio de los últimos 3 meses del IPC. Se puede cambiar.";
        proyectar();
      }
      nota.innerHTML = `IPC nacional del INDEC, publicado hasta <b>${u.esc(mes(datos[0][0]))}</b>. <a href="https://www.indec.gob.ar/indec/web/Nivel4-Tema-3-5-31" target="_blank" rel="noopener">Ver en INDEC</a>`;
      const poner = (sel, campo) => { campo.value = sel.value ? sel.value.replace(".", ",") : ""; };
      const usar = () => { poner(ini, $("#aIni")); poner(fin, $("#aFin")); $("#aPct").value = ""; alq(); };
      ini.addEventListener("change", usar); fin.addEventListener("change", usar);
      if (!$("#aIni").value && !$("#aFin").value && !$("#aPct").value) usar();
      // Si se escribe a mano (otro índice), los meses dejan de aplicar
      ["#aIni", "#aFin", "#aPct"].forEach(s => $(s).addEventListener("input", () => { ini.value = fin.value = ""; }));
    } catch (e) {
      ini.innerHTML = fin.innerHTML = '<option value="">No disponible</option>';
      nota.textContent = "No se pudo consultar el IPC oficial. Cargá los índices a mano.";
      $("#aManual").open = true;
    }
  })();

  /* ---------- Consultas ---------- */
  $("#consForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const a = $("#consAlert"), msg = $("#consMsg").value.trim();
    if (msg.length < 10) return say(a, "error", "Contanos un poco más (al menos 10 caracteres).");
    const b = e.target.querySelector("button"); b.disabled = true;
    const { error } = await NI.enviarMensaje({ tipo: $("#consTipo").value, mensaje: msg, nombre: nombre, email: user.email, matricula: p.matricula || "" });
    b.disabled = false;
    if (error) return say(a, "error", "No se pudo enviar. Probá de nuevo en un rato.");
    e.target.reset(); say(a, "ok", "Enviado. Te respondemos por email.");
  });

  /* ---------- Perfil ---------- */
  $("#pNombre").value = nombre; $("#pMat").value = p.matricula || ""; $("#pEmail").value = user.email; $("#pTel").value = p.telefono || "";
  $("#pPartido").innerHTML = cfg.partidos.map(x => `<option${x === p.partido ? " selected" : ""}>${u.esc(x)}</option>`).join("");
  $("#perfForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if ($("#pTel").value.replace(/\D/g, "").length < 8) return say($("#perfAlert"), "error", "Ingresá tu celular, con código de área.");
    const { error } = await NI.updatePerfil({ partido: $("#pPartido").value, telefono: $("#pTel").value.trim() });
    say($("#perfAlert"), error ? "error" : "ok", error ? "No se pudieron guardar los cambios." : "Cambios guardados.");
  });
  if (vieneDeRecuperar) {
    $("#passAlert").className = "alert info show";
    $("#passAlert").textContent = "Escribí tu nueva contraseña y tocá “Cambiar contraseña”.";
    setTimeout(() => $("#pPass").focus(), 100);
  }
  $("#passForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const pw = $("#pPass").value;
    if (pw.length < 8) return say($("#passAlert"), "error", "Mínimo 8 caracteres.");
    const { error } = await NI.updatePassword(pw);
    say($("#passAlert"), error ? "error" : "ok", error ? "No se pudo cambiar la contraseña." : "Contraseña actualizada.");
    if (!error) e.target.reset();
  });
});
