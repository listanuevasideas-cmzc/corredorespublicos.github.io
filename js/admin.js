/* ============================================================
   Administración del panel (sólo administradores).
   La seguridad real está en la base (políticas RLS): si alguien
   que no es admin intentara usar estas funciones, la base lo rechaza.
   ============================================================ */
window.initAdmin = function ({ user, perfil, refrescar }) {
  const $ = (s) => document.querySelector(s), u = window.NIu, A = NI.admin, cfg = window.NI_CONFIG;
  const SITIO = new URL(".", location.href).href;
  const body = $("#admBody");
  let tab = "colegiados", filtro = "pendiente", busqueda = "";
  let perfiles = [], mensajes = [], filas = [];

  /* ---------- Utilidades ---------- */
  const toast = (msg, tipo) => {
    const t = document.createElement("div");
    t.className = "toast " + (tipo || "ok"); t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.classList.add("out"), 2600); setTimeout(() => t.remove(), 3000);
  };
  const fallo = (error) => { if (error) { toast("No se pudo guardar: " + (error.message || "error"), "error"); return true; } return false; };
  const badge = (el, n) => { el.hidden = !n; el.textContent = n; };
  const ESTADO = { pendiente: ["Pendiente", "warn"], aprobado: ["Aprobado", "ok"], rechazado: ["Rechazado", ""] };
  const mailto = (to, asunto, cuerpo) => `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
  const toLocalInput = (iso) => { if (!iso) return ""; const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
  const hoy = () => new Date().toISOString().slice(0, 10);

  async function contadores() {
    const [p, m] = await Promise.all([A.perfiles(), A.todas("mensajes", "creado")]);
    perfiles = p.data; mensajes = m.data;
    const pend = perfiles.filter(x => x.estado === "pendiente").length, sinLeer = mensajes.filter(x => !x.leido).length;
    badge($("#cntPend"), pend); badge($("#cntMsg"), sinLeer); badge($("#adminBadge"), pend + sinLeer);
  }

  /* ---------- Formulario genérico (dialog) ---------- */
  const dlg = $("#admDlg"), form = $("#admForm");
  let alGuardar = null;
  const campoHTML = (f, v) => {
    const id = "f_" + f.k, val = v ?? f.def ?? "";
    const lab = `<label for="${id}">${f.label}${f.req ? "" : ' <span class="muted">(opcional)</span>'}</label>`;
    const hint = f.hint ? `<div class="hint">${f.hint}</div>` : "";
    if (f.tipo === "check") return `<label class="check"><input type="checkbox" id="${id}" name="${f.k}" ${val ? "checked" : ""}>${f.label}</label>`;
    if (f.tipo === "area") return `<div class="field">${lab}<textarea class="input" id="${id}" name="${f.k}" rows="${f.rows || 5}">${u.esc(val)}</textarea>${hint}</div>`;
    const list = f.opciones ? ` list="${id}_l"` : "";
    const dl = f.opciones ? `<datalist id="${id}_l">${f.opciones.map(o => `<option value="${u.esc(o)}">`).join("")}</datalist>` : "";
    return `<div class="field">${lab}<input class="input" id="${id}" name="${f.k}" type="${f.tipo || "text"}" value="${u.esc(val)}"${list}>${dl}${hint}</div>`;
  };
  function abrirForm(titulo, campos, fila, guardar) {
    $("#admDlgTitle").textContent = titulo;
    $("#admFields").innerHTML = campos.map(f => campoHTML(f, f.leer ? f.leer(fila?.[f.k]) : fila?.[f.k])).join("");
    $("#admAlert").className = "alert";
    alGuardar = async () => {
      const datos = {};
      for (const f of campos) {
        const el = form.elements[f.k];
        let v = f.tipo === "check" ? el.checked : el.value.trim();
        if (f.req && !v) return f.label + " es obligatorio.";
        if (f.tipo === "url" && v && !u.url(v)) return "El enlace de “" + f.label + "” tiene que empezar con https://";
        if (f.escribir) v = f.escribir(v);
        datos[f.k] = v === "" ? null : v;
      }
      if (fila?.id) datos.id = fila.id;
      return guardar(datos);
    };
    dlg.showModal();
    setTimeout(() => form.querySelector("input,textarea")?.focus(), 30);
  }
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const b = form.querySelector('button[type="submit"]'); b.disabled = true;
    const err = await alGuardar();
    b.disabled = false;
    if (err) { $("#admAlert").className = "alert error show"; $("#admAlert").textContent = err; return; }
    dlg.close();
  });
  $("#admDlgClose").onclick = $("#admDlgCancel").onclick = () => dlg.close();

  /* ---------- Definición de las tablas de contenido ---------- */
  const TABLAS = {
    contactos: {
      titulo: "Contactos", nuevo: "Nuevo contacto", orden: "nombre", asc: true,
      campos: [
        { k: "nombre", label: "Nombre y apellido", req: true },
        { k: "telefono", label: "Teléfono", tipo: "tel" },
        { k: "email", label: "Email", tipo: "email" },
        { k: "etiqueta", label: "Etiqueta", opciones: ["Colegio", "Proveedor", "Profesional", "Organismo", "Prensa"] },
        { k: "notas", label: "Notas", tipo: "area", rows: 3 }
      ],
      fila: (c) => `<div class="t">${u.esc(c.nombre)} ${c.etiqueta ? `<span class="tag sand">${u.esc(c.etiqueta)}</span>` : ""}</div><div class="s">${[c.telefono, c.email].filter(Boolean).map(u.esc).join(" · ")}</div>`
    },
    eventos: {
      titulo: "Capacitaciones", nuevo: "Nueva capacitación", orden: "fecha",
      campos: [
        { k: "titulo", label: "Título", req: true },
        { k: "fecha", label: "Fecha y hora", tipo: "datetime-local", req: true, leer: toLocalInput, escribir: (v) => v ? new Date(v).toISOString() : v },
        { k: "modalidad", label: "Modalidad", def: "Virtual", opciones: ["Virtual", "Presencial · Zárate", "Presencial · Campana", "Presencial · Escobar", "Híbrida"] },
        { k: "costo", label: "Costo", def: "Sin costo" },
        { k: "inscripcion", label: "Link de inscripción", tipo: "url", hint: "Por ejemplo un Google Form. Si lo dejás vacío no aparece el botón “Inscribirme”." }
      ],
      fila: (e) => `<div class="t">${u.esc(e.titulo)}</div><div class="s">${u.fecha(e.fecha, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · ${u.hora(e.fecha)} h · ${u.esc(e.modalidad || "")}${new Date(e.fecha) < new Date() ? ' · <span class="tag">Ya pasó</span>' : ""}</div>`
    }
  };

  /* ---------- Vistas ---------- */
  function vistaColegiados() {
    const q = busqueda.toLowerCase();
    const lista = perfiles.filter(p => (filtro === "todos" || p.estado === filtro) &&
      (!q || [p.nombre, p.apellido, p.matricula, p.email, p.partido].join(" ").toLowerCase().includes(q)));
    const chips = [["pendiente", "Pendientes"], ["aprobado", "Aprobados"], ["rechazado", "Rechazados"], ["todos", "Todos"]]
      .map(([k, l]) => `<button class="chip" data-filtro="${k}" aria-pressed="${filtro === k}">${l} <span class="muted">${k === "todos" ? perfiles.length : perfiles.filter(p => p.estado === k).length}</span></button>`).join("");
    body.innerHTML = `
      <div class="toolbar"><input class="input" id="admBuscar" placeholder="Buscar por nombre, matrícula o email" value="${u.esc(busqueda)}">${chips}</div>
      <div class="panel"><ul class="list adm-list">${lista.map(p => {
        const [txt, cls] = ESTADO[p.estado] || [p.estado, ""];
        const nombre = [p.nombre, p.apellido].filter(Boolean).join(" ") || "(sin nombre)";
        const yo = p.id === user.id;
        const acciones = [];
        if (p.estado !== "aprobado") acciones.push(`<button class="btn sm" data-acc="aprobar" data-id="${p.id}">Aprobar</button>`);
        if (p.estado === "pendiente") acciones.push(`<button class="btn sm ghost" data-acc="rechazar" data-id="${p.id}">Rechazar</button>`);
        if (p.estado === "aprobado" && p.email) acciones.push(`<a class="btn sm ghost" href="${mailto(p.email, "Tu acceso al Espacio Colegiados ya está habilitado", `Hola ${p.nombre || ""}:\n\nVerificamos tu matrícula y ya podés ingresar al área de colegiados de Nuevas Ideas:\n${SITIO}acceso.html\n\nCualquier consulta, respondé este correo.\n\nSaludos,\nNuevas Ideas`)}"><svg><use href="#i-mail"/></svg>Avisar</a>`);
        if (p.estado === "aprobado" && p.rol !== "admin") acciones.push(`<select class="input perfil-sel" data-perfil="${p.id}" aria-label="Perfil de ${u.esc(nombre)}">
          <option value="colegiado"${p.ver_agenda ? "" : " selected"}>Colegiado</option>
          <option value="colaborador"${p.ver_agenda ? " selected" : ""}>Colaborador</option></select>`);
        if (p.oculto_agenda) acciones.push(`<button class="btn sm ghost" data-acc="mostrar" data-id="${p.id}">Volver a la agenda</button>`);
        if (p.estado === "aprobado" && !yo) acciones.push(`<button class="btn sm ghost" data-acc="suspender" data-id="${p.id}">Quitar acceso</button>`);
        return `<li class="adm-row">
          <div class="adm-main">
            <div class="t">${u.esc(nombre)} ${p.rol === "admin" ? '<span class="tag">Administrador</span>' : p.ver_agenda ? '<span class="tag sand">Colaborador</span>' : '<span class="tag">Colegiado</span>'} <span class="tag ${cls}">${txt}</span></div>
            <div class="s">Matrícula <b>${u.esc(p.matricula || "—")}</b> · ${u.esc(p.partido || "—")} · ${u.esc(p.email || "")}${p.telefono ? " · " + u.esc(p.telefono) : ""} · registrado el ${u.fecha(p.creado, { day: "numeric", month: "short", year: "numeric" })}</div>
          </div>
          <div class="adm-acc">${acciones.join("")}</div>
        </li>`;
      }).join("") || '<li class="empty">No hay colegiados en esta lista.</li>'}</ul></div>
      <p class="note">Para aprobar, verificá primero que la matrícula figure en el padrón del Colegio. “Avisar” abre tu correo con un mensaje listo para enviar.</p>`;
    const inp = $("#admBuscar");
    inp.oninput = () => { busqueda = inp.value; const pos = inp.selectionStart; vistaColegiados(); const n = $("#admBuscar"); n.focus(); n.setSelectionRange(pos, pos); };
  }

  async function vistaTabla(nombre) {
    const T = TABLAS[nombre];
    body.innerHTML = '<div class="panel empty">Cargando…</div>';
    const { data } = await A.todas(nombre, T.orden, T.asc);
    filas = data;
    body.innerHTML = `
      <div class="toolbar"><button class="btn sm" data-acc="nuevo">+ ${T.nuevo}</button></div>
      <div class="panel"><ul class="list adm-list">${filas.map(f => `<li class="adm-row"><div class="adm-main">${T.fila(f)}</div>
        <div class="adm-acc"><button class="btn sm ghost" data-acc="editar" data-id="${f.id}">Editar</button><button class="btn sm ghost danger" data-acc="borrar" data-id="${f.id}">Borrar</button></div></li>`).join("")
        || `<li class="empty">Todavía no hay ${T.titulo.toLowerCase()}. Tocá “${T.nuevo}”.</li>`}</ul></div>`;
  }

  // Contactos = registrados en el sitio (automáticos) + los cargados a mano: lo mismo que alimenta la agenda
  const filtroC = { texto: "", tipo: "todos", partido: "" };
  const sinAcentos = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const nom = (p) => [p.nombre, p.apellido].filter(Boolean).join(" ") || "(sin nombre)";
  const whatsapp = (tel) => tel ? `<a class="btn sm wa" href="https://wa.me/${u.whatsapp(tel)}" target="_blank" rel="noopener">Contactar por WhatsApp</a>` : "";
  let items = [];

  async function vistaContactos() {
    const T = TABLAS.contactos;
    body.innerHTML = '<div class="panel empty">Cargando…</div>';
    const { data } = await A.todas("contactos", T.orden, T.asc);
    filas = data;
    items = [
      ...perfiles.filter(p => p.estado !== "rechazado").map(p => ({
        orden: nom(p), tipo: "registrado", oculto: !!p.oculto_agenda, partido: p.partido || "",
        texto: sinAcentos([nom(p), p.telefono, p.email, p.matricula, p.partido].join(" ")),
        html: `<li class="adm-row"><div class="adm-main">
          <div class="t">${u.esc(nom(p))} <span class="tag sand">${p.estado === "pendiente" ? "Pendiente de verificación" : "Registrado"}</span>${p.oculto_agenda ? ' <span class="tag warn">Fuera de la agenda</span>' : ""}</div>
          <div class="s">${[p.telefono, p.email, p.matricula ? "Matrícula " + p.matricula : "", p.partido].filter(Boolean).map(u.esc).join(" · ")}</div></div>
          <div class="adm-acc">${whatsapp(p.telefono)}${p.oculto_agenda
            ? `<button class="btn sm ghost" data-acc="mostrar" data-id="${p.id}">Volver a la agenda</button>`
            : `<button class="btn sm ghost danger" data-acc="ocultar" data-id="${p.id}">Eliminar</button>`}</div></li>` })),
      ...filas.map(f => ({
        orden: f.nombre, tipo: "manual", oculto: false, partido: "",
        texto: sinAcentos([f.nombre, f.telefono, f.email, f.etiqueta, f.notas].join(" ")),
        html: `<li class="adm-row"><div class="adm-main">${T.fila(f)}</div>
          <div class="adm-acc">${whatsapp(f.telefono)}<button class="btn sm ghost" data-acc="editar" data-id="${f.id}">Editar</button><button class="btn sm ghost danger" data-acc="borrar" data-id="${f.id}">Eliminar</button></div></li>` }))
    ].sort((a, b) => a.orden.localeCompare(b.orden, "es"));
    const partidos = [...new Set(items.map(x => x.partido).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
    if (!partidos.includes(filtroC.partido)) filtroC.partido = "";
    body.innerHTML = `
      <div class="toolbar"><button class="btn sm" data-acc="nuevo">+ ${T.nuevo}</button></div>
      <div class="toolbar"><input class="input" id="conBuscar" type="search" placeholder="Buscar por nombre, teléfono, email o matrícula" aria-label="Buscar contacto" value="${u.esc(filtroC.texto)}">
        <select class="input con-partido" id="conPartido" aria-label="Filtrar por partido"><option value="">Todos los partidos</option>${partidos.map(x => `<option${x === filtroC.partido ? " selected" : ""}>${u.esc(x)}</option>`).join("")}</select></div>
      <div class="toolbar" id="conTipos"></div>
      <div class="panel"><ul class="list adm-list" id="conLista"></ul></div>
      <p class="note">Los registrados en el sitio aparecen solos. “Eliminar” los saca de la agenda, pero su cuenta sigue activa.</p>`;
    $("#conBuscar").oninput = (e) => { filtroC.texto = e.target.value; pintarContactos(); };
    $("#conPartido").onchange = (e) => { filtroC.partido = e.target.value; pintarContactos(); };
    pintarContactos();
  }

  function pintarContactos() {
    const grupos = { todos: ["Todos", () => true], registrado: ["Registrados", x => x.tipo === "registrado"], manual: ["Agregados a mano", x => x.tipo === "manual"], oculto: ["Fuera de la agenda", x => x.oculto] };
    const q = sinAcentos(filtroC.texto.trim());
    const base = items.filter(x => (!q || x.texto.includes(q)) && (!filtroC.partido || x.partido === filtroC.partido));
    $("#conTipos").innerHTML = Object.entries(grupos).map(([k, [l, f]]) => `<button class="chip" data-tipo="${k}" aria-pressed="${filtroC.tipo === k}">${l} <span class="muted">${base.filter(f).length}</span></button>`).join("");
    const lista = base.filter(grupos[filtroC.tipo][1]);
    $("#conLista").innerHTML = lista.map(x => x.html).join("") || `<li class="empty">${items.length ? "No hay coincidencias." : "Todavía no hay contactos."}</li>`;
  }

  function vistaMensajes() {
    body.innerHTML = `<div class="panel"><ul class="list adm-list">${mensajes.map(m => `
      <li class="adm-row ${m.leido ? "" : "nuevo"}">
        <div class="adm-main">
          <div class="t">${u.esc(m.nombre || "Sin nombre")} ${m.leido ? "" : '<span class="tag warn">Nuevo</span>'} <span class="tag sand">${u.esc(m.tipo || "Contacto web")}</span></div>
          <div class="s">${u.esc(m.email || "")}${m.matricula ? " · Matrícula " + u.esc(m.matricula) : ""} · ${u.fecha(m.creado, { day: "numeric", month: "short", year: "numeric" })} ${u.hora(m.creado)} h</div>
          <p class="adm-msg">${u.esc(m.mensaje).replace(/\n/g, "<br>")}</p>
        </div>
        <div class="adm-acc">
          ${m.email ? `<a class="btn sm" href="${mailto(m.email, "Re: tu mensaje a Nuevas Ideas", `Hola ${m.nombre || ""}:\n\n\n\n—\nTu mensaje:\n${m.mensaje}`)}" data-acc="responder" data-id="${m.id}">Responder</a>` : ""}
          <button class="btn sm ghost" data-acc="${m.leido ? "noleido" : "leido"}" data-id="${m.id}">${m.leido ? "Marcar no leído" : "Marcar leído"}</button>
          <button class="btn sm ghost danger" data-acc="borrarmsg" data-id="${m.id}">Borrar</button>
        </div>
      </li>`).join("") || '<li class="empty">No hay mensajes.</li>'}</ul></div>`;
  }

  async function mostrar() {
    document.querySelectorAll("#admTabs [data-tab]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tab === tab));
    if (tab === "colegiados") vistaColegiados();
    else if (tab === "mensajes") vistaMensajes();
    else if (tab === "contactos") await vistaContactos();
    else await vistaTabla(tab);
  }

  /* ---------- Acciones ---------- */
  $("#admTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) { tab = b.dataset.tab; mostrar(); } });

  body.addEventListener("click", async (e) => {
    const fb = e.target.closest("[data-filtro]");
    if (fb) { filtro = fb.dataset.filtro; return vistaColegiados(); }
    const ft = e.target.closest("[data-tipo]");
    if (ft) { filtroC.tipo = ft.dataset.tipo; return pintarContactos(); }
    const b = e.target.closest("[data-acc]"); if (!b) return;
    const acc = b.dataset.acc, id = b.dataset.id;

    // Colegiados
    const p = perfiles.find(x => x.id === id);
    const nombreP = p ? [p.nombre, p.apellido].filter(Boolean).join(" ") : "";
    const cambiosPerfil = {
      aprobar: [{ estado: "aprobado" }, `${nombreP} aprobado/a. Tocá “Avisar” para mandarle el email.`],
      rechazar: [{ estado: "rechazado" }, `${nombreP} rechazado/a.`],
      mostrar: [{ oculto_agenda: false }, `${nombreP} volvió a la agenda.`],
      ocultar: [{ oculto_agenda: true }, `${nombreP} salió de la agenda.`],
      suspender: [{ estado: "rechazado", ver_agenda: false }, `Se quitó el acceso a ${nombreP}.`]
    };
    if (cambiosPerfil[acc]) {
      if (acc === "ocultar" && !confirm(`¿Eliminar a ${nombreP} de la agenda? Su cuenta sigue activa.`)) return;
      if ((acc === "rechazar" || acc === "suspender") && !confirm(`¿${acc === "rechazar" ? "Rechazar" : "Quitar el acceso a"} ${nombreP}?`)) return;
      b.disabled = true;
      const { error } = await A.setPerfil(id, cambiosPerfil[acc][0]);
      if (fallo(error)) { b.disabled = false; return; }
      toast(cambiosPerfil[acc][1]);
      if (acc === "mostrar" || acc === "ocultar" || acc === "aprobar") refrescar();
      await contadores(); if (acc === "aprobar") filtro = "aprobado"; return mostrar();
    }

    // Mensajes
    if (acc === "leido" || acc === "noleido" || acc === "responder") {
      const { error } = await A.guardar("mensajes", { id: Number(id), leido: acc !== "noleido" });
      if (acc !== "responder" && fallo(error)) return;
      await contadores(); return vistaMensajes();
    }
    if (acc === "borrarmsg") {
      if (!confirm("¿Borrar este mensaje? No se puede deshacer.")) return;
      if (fallo((await A.borrar("mensajes", Number(id))).error)) return;
      toast("Mensaje borrado."); await contadores(); return vistaMensajes();
    }

    // Contenido (eventos / contactos)
    const T = TABLAS[tab]; if (!T) return;
    if (acc === "nuevo" || acc === "editar") {
      const fila = acc === "editar" ? filas.find(f => String(f.id) === id) : null;
      return abrirForm(fila ? "Editar" : T.nuevo, T.campos, fila, async (datos) => {
        const { error } = await A.guardar(tab, datos);
        if (error) return "No se pudo guardar: " + error.message;
        toast("Guardado."); await mostrar(); refrescar();
      });
    }
    if (acc === "borrar") {
      const fila = filas.find(f => String(f.id) === id);
      if (!confirm(`¿Borrar “${fila?.titulo || fila?.nombre}”? No se puede deshacer.`)) return;
      if (fallo((await A.borrar(tab, Number(id))).error)) return;
      toast("Borrado."); await mostrar(); refrescar();
    }
  });

  /* ---------- Perfil: Colegiado o Colaborador (el administrador es único y no se asigna) ---------- */
  body.addEventListener("change", async (e) => {
    const sel = e.target.closest("[data-perfil]"); if (!sel) return;
    const p = perfiles.find(x => x.id === sel.dataset.perfil); if (!p) return;
    const nombre = [p.nombre, p.apellido].filter(Boolean).join(" "), colab = sel.value === "colaborador";
    if (colab && !confirm(`¿Asignar el perfil Colaborador a ${nombre}? Va a ver teléfonos y emails de la agenda y va a poder aprobar o rechazar registros nuevos.`)) { sel.value = "colegiado"; return; }
    sel.disabled = true;
    const { error } = await A.setPerfil(p.id, { ver_agenda: colab });
    if (fallo(error)) { sel.disabled = false; sel.value = colab ? "colegiado" : "colaborador"; return; }
    toast(`${nombre} ahora es ${colab ? "Colaborador" : "Colegiado"}.`);
    await contadores(); vistaColegiados();
  });

  // Al entrar: pendientes si los hay; si no, la lista completa (para no mostrar una lista vacía)
  // Para que Administración se actualice cuando se elimina algo desde la agenda
  const recargar = async () => { await contadores(); await mostrar(); };

  contadores().then(() => { if (!perfiles.some(x => x.estado === "pendiente")) filtro = "todos"; return mostrar(); });
  return recargar;
};
