/* ============================================================
   CONFIGURACIÓN DEL SITIO — editar acá, no en el resto del código
   ============================================================ */
window.NI_CONFIG = {
  // --- Backend (Supabase) ---------------------------------------
  // Mientras estén vacíos, el sitio funciona en "modo demostración":
  // los registros se guardan sólo en el navegador de quien prueba.
  SUPABASE_URL: "https://ogacrfypfaeqfzwcbbyb.supabase.co",
  // Clave pública (anon): es segura en el navegador; los permisos los controla la base.
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9nYWNyZnlwZmFlcWZ6d2NiYnliIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzNDg0MDEsImV4cCI6MjExMTkyNDQwMX0.v7IOtEweRCaK_nqeBNb94_6RKKoLcQIZ5INBw22gZ0c",

  // --- Datos de contacto ----------------------------------------
  instagram: "https://www.instagram.com/blanca_nuevas_ideas/",
  email: "",          // ej: "contacto@nuevasideas.org.ar"
  whatsapp: "",       // ej: "5493487000000" (sin + ni espacios)

  // --- Representantes en el Consejo Directivo -------------------
  // Confirmados el 03/12/2026. Si falta la foto o el partido, dejar "" (se muestran iniciales).
  representantes: [
    { nombre: "Pablo Turdera",   partido: "Escobar", cargo: "Consejero", foto: "img/equipo/turdera.jpg" },
    { nombre: "Ezequiel Curzio", partido: "Zárate", cargo: "Consejero", foto: "img/equipo/curzio.jpg" },
    { nombre: "Camila Muñoz",    partido: "Escobar", cargo: "Consejera", foto: "img/equipo/munoz.jpg" },
    { nombre: "Sonia Ratner",    partido: "Escobar", cargo: "Consejera", foto: "img/equipo/ratner.jpg" },
    { nombre: "Claudia Giordano", partido: "Campana", cargo: "Consejera", foto: "img/equipo/giordano.jpg" }
  ],

  // Partidos de la jurisdicción (para el formulario de registro)
  partidos: ["Zárate", "Campana", "Escobar", "Exaltación de la Cruz", "Otro"]
};
