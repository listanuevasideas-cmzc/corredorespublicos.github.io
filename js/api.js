/* ============================================================
   Capa de datos y autenticación.
   - Con SUPABASE_URL/KEY en config.js → usa Supabase (real).
   - Sin ellos → modo demostración (localStorage, sólo para probar).
   ============================================================ */
(function () {
  const cfg = window.NI_CONFIG || {};
  const live = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase);
  const sb = live ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;

  /* ---------- Contenido de ejemplo (se reemplaza por la base) ---------- */
  const DEMO = {
    novedades: [
      { id: 1, fecha: "2026-12-01", categoria: "Consejo Directivo", publico: true,
        titulo: "Primera reunión del nuevo Consejo Directivo",
        resumen: "Asumimos con cuatro representantes. Te contamos los temas tratados y las propuestas que presentamos.",
        cuerpo: "En la primera sesión presentamos formalmente nuestras propuestas: capacitación gratuita, revisión de gastos y un plan de comunicación mensual con los colegiados. Vamos a publicar acá un resumen de cada reunión." },
      { id: 2, fecha: "2026-11-24", categoria: "Ejercicio ilegal", publico: true,
        titulo: "Cómo denunciar una inmobiliaria que opera sin matrícula",
        resumen: "Paso a paso para presentar la denuncia y qué información conviene reunir.",
        cuerpo: "Reuní la dirección, publicaciones en portales o redes, capturas y cualquier dato del responsable. Presentá la denuncia ante el Colegio; el seguimiento lo informamos en esta sección." },
      { id: 3, fecha: "2026-11-18", categoria: "Informe interno", publico: false,
        titulo: "Informe de gastos: primer relevamiento",
        resumen: "Exclusivo para colegiados: el estado de los principales rubros de gasto del Colegio.",
        cuerpo: "Estamos solicitando la información detallada de gastos fijos y contratos vigentes. Cuando la tengamos completa la vas a ver acá, con nuestro análisis." }
    ],
    documentos: [
      { id: 1, categoria: "Compraventa", titulo: "Reserva de compra", formato: "DOCX", actualizado: "2026-11-30", url: "" },
      { id: 2, categoria: "Compraventa", titulo: "Boleto de compraventa", formato: "DOCX", actualizado: "2026-11-30", url: "" },
      { id: 3, categoria: "Locaciones", titulo: "Contrato de locación de vivienda", formato: "DOCX", actualizado: "2026-11-30", url: "" },
      { id: 4, categoria: "Locaciones", titulo: "Contrato de locación comercial", formato: "DOCX", actualizado: "2026-11-30", url: "" },
      { id: 5, categoria: "Locaciones", titulo: "Inventario y estado del inmueble", formato: "DOCX", actualizado: "2026-11-30", url: "" },
      { id: 6, categoria: "Gestión", titulo: "Autorización de venta en exclusiva", formato: "DOCX", actualizado: "2026-11-30", url: "" },
      { id: 7, categoria: "Gestión", titulo: "Recibo de seña", formato: "DOCX", actualizado: "2026-11-30", url: "" }
    ],
    eventos: [
      { id: 1, fecha: "2026-12-12T18:30", titulo: "Contratos de locación: cambios recientes", modalidad: "Virtual", costo: "Sin costo", inscripcion: "" },
      { id: 2, fecha: "2026-12-19T18:30", titulo: "Herramientas digitales para la inmobiliaria", modalidad: "Virtual", costo: "Sin costo", inscripcion: "" },
      { id: 3, fecha: "2027-02-06T10:00", titulo: "Tasación: criterios y casos prácticos", modalidad: "Presencial · Zárate", costo: "Sin costo", inscripcion: "" }
    ]
  };

  /* ---------- Modo demostración ---------- */
  const LS_USERS = "ni_demo_users", LS_SESSION = "ni_demo_session", LS_MSGS = "ni_demo_msgs";
  const ls = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const err = (m) => ({ error: { message: m } });

  const demo = {
    async signUp({ email, password, perfil }) {
      const users = ls.get(LS_USERS, []);
      if (users.some(u => u.email === email)) return err("Ya existe una cuenta con ese email.");
      // En demo se aprueba al instante para poder recorrer el panel.
      const user = { id: String(Date.now()), email, password, perfil: { ...perfil, estado: "aprobado", rol: "colegiado" } };
      users.push(user); ls.set(LS_USERS, users);
      ls.set(LS_SESSION, user.id);
      return { data: { needsConfirmation: false } };
    },
    async signIn({ email, password }) {
      const u = ls.get(LS_USERS, []).find(u => u.email === email && u.password === password);
      if (!u) return err("Email o contraseña incorrectos.");
      ls.set(LS_SESSION, u.id); return { data: {} };
    },
    async signOut() { ls.del(LS_SESSION); },
    async resetPassword() { return { data: {} }; },
    async updatePassword(password) {
      const id = ls.get(LS_SESSION, null), users = ls.get(LS_USERS, []);
      const u = users.find(u => u.id === id); if (!u) return err("Sesión vencida.");
      u.password = password; ls.set(LS_USERS, users); return { data: {} };
    },
    async getUser() {
      const id = ls.get(LS_SESSION, null);
      const u = ls.get(LS_USERS, []).find(u => u.id === id);
      return u ? { id: u.id, email: u.email, perfil: u.perfil } : null;
    },
    async updatePerfil(cambios) {
      const id = ls.get(LS_SESSION, null);
      const users = ls.get(LS_USERS, []);
      const u = users.find(u => u.id === id); if (!u) return err("Sesión vencida.");
      Object.assign(u.perfil, cambios); ls.set(LS_USERS, users); return { data: {} };
    },
    async novedades({ soloPublicas }) { return DEMO.novedades.filter(n => !soloPublicas || n.publico); },
    async documentos() { return DEMO.documentos; },
    async eventos() { return DEMO.eventos; },
    async enviarMensaje(msg) { const m = ls.get(LS_MSGS, []); m.push({ ...msg, fecha: new Date().toISOString() }); ls.set(LS_MSGS, m); return { data: {} }; }
  };

  /* ---------- Supabase ---------- */
  const real = {
    async signUp({ email, password, perfil }) {
      const { error } = await sb.auth.signUp({
        email, password,
        options: { data: perfil, emailRedirectTo: new URL("panel.html", location.href).href }
      });
      if (error) return { error };
      const { data: s } = await sb.auth.getSession();
      return { data: { needsConfirmation: !s.session } };
    },
    async signIn({ email, password }) { return sb.auth.signInWithPassword({ email, password }); },
    async signOut() { await sb.auth.signOut(); },
    async resetPassword(email) {
      return sb.auth.resetPasswordForEmail(email, { redirectTo: new URL("panel.html?vista=nueva-clave", location.href).href });
    },
    async updatePassword(password) { return sb.auth.updateUser({ password }); },
    async getUser() {
      const { data } = await sb.auth.getUser();
      if (!data.user) return null;
      const { data: perfil } = await sb.from("perfiles").select("*").eq("id", data.user.id).single();
      return { id: data.user.id, email: data.user.email, perfil: perfil || { estado: "pendiente" } };
    },
    async updatePerfil(cambios) {
      const { data } = await sb.auth.getUser();
      return sb.from("perfiles").update(cambios).eq("id", data.user.id);
    },
    async novedades({ soloPublicas }) {
      let q = sb.from("novedades").select("*").order("fecha", { ascending: false });
      if (soloPublicas) q = q.eq("publico", true);
      const { data } = await q; return data || [];
    },
    async documentos() { const { data } = await sb.from("documentos").select("*").order("categoria"); return data || []; },
    async eventos() {
      const { data } = await sb.from("eventos").select("*").gte("fecha", new Date().toISOString()).order("fecha");
      return data || [];
    },
    async enviarMensaje(msg) { return sb.from("mensajes").insert(msg); },

    /* --- Administración (la base rechaza todo esto si el usuario no es admin) --- */
    admin: {
      async perfiles() { const { data, error } = await sb.from("perfiles").select("*").order("creado", { ascending: false }); return { data: data || [], error }; },
      async setPerfil(id, cambios) { return sb.from("perfiles").update(cambios).eq("id", id); },
      async todas(tabla, orden, asc) { const { data, error } = await sb.from(tabla).select("*").order(orden, { ascending: !!asc }); return { data: data || [], error }; },
      async guardar(tabla, fila) {
        const { id, ...resto } = fila;
        return id ? sb.from(tabla).update(resto).eq("id", id) : sb.from(tabla).insert(resto);
      },
      async borrar(tabla, id) { return sb.from(tabla).delete().eq("id", id); }
    }
  };

  window.NI = Object.assign({ live }, live ? real : demo);
})();

/* ---------- Utilidades compartidas ---------- */
window.NIu = {
  esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); },
  fecha(iso, opts) {
    const d = new Date(iso.length === 10 ? iso + "T12:00" : iso);
    return d.toLocaleDateString("es-AR", opts || { day: "numeric", month: "long", year: "numeric" });
  },
  hora(iso) { return new Date(iso).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false }); },
  pesos(n) { return n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 2 }); },
  // Sólo deja pasar enlaces http(s); cualquier otra cosa devuelve ""
  url(v) { try { const x = new URL(String(v || "").trim()); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch (e) { return ""; } },
  iniciales(n) { return String(n || "").split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join(""); }
};
