# Nuevas Ideas · Espacio Colegiados

Sitio nuevo para los colegiados de la jurisdicción Zárate–Campana. Parte pública y área privada con registro.
El sitio viejo (Mobirise, de la campaña) sigue en la carpeta de arriba y no se tocó.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | Página pública: compromisos, herramientas, novedades, representantes, contacto |
| `acceso.html` | Ingreso y registro (nombre, matrícula, partido, email, contraseña) |
| `panel.html` | Área privada: novedades, reservas y contratos, calculadoras, capacitaciones, consultas, perfil |
| `documentos/` | Reserva, contrato de alquiler y boleto (sólo colegiados aprobados). Copia de "Reservas template" |
| `js/config.js` | **Lo único que hay que editar a mano**: claves de Supabase, contacto, representantes, equipo |
| `js/api.js` | Registro/login y lectura de datos (Supabase o modo demostración) |
| `supabase/schema.sql` | Tablas y permisos de la base de datos |

## Dónde vive

- **Base de datos y usuarios:** Supabase, proyecto `nuevas-ideas-colegiados` en la organización **listanuevasideas** (región São Paulo, plan gratuito).
  Panel: https://supabase.com/dashboard/project/ogacrfypfaeqfzwcbbyb
- **Hosting:** GitHub Pages, cuenta `listanuevasideas-cmzc`, repo `listanuevasideas-cmzc.github.io` → https://listanuevasideas-cmzc.github.io/
  Cada `git push` a `main` actualiza el sitio en 1–2 minutos.
- Si en `js/config.js` se borran las claves de Supabase, el sitio vuelve a "modo demostración" (todo local).

## Día a día: sección Administración del panel

Los administradores ven **Administración** al final del menú del panel. Desde ahí:

- **Colegiados**: aprobar o rechazar registros (verificar antes la matrícula en el padrón), “Avisar” abre un email listo
  para el colegiado, dar o quitar la agenda, quitar el acceso.
- **Contactos**: cargar, editar y borrar contactos de la agenda. Los registrados aparecen solos.
- **Novedades**: crear, editar y borrar. Si se marca “Mostrar también en la página pública”, aparece en la portada.
- **Capacitaciones**: fecha, hora, modalidad y link de inscripción (por ejemplo un Google Form).
- **Mensajes**: lo que llega del formulario de contacto y de “Consultas y denuncias”; responder, marcar leído, borrar.

Todo eso también se puede hacer desde Supabase → Table Editor (tablas `perfiles`, `novedades`, `eventos`, `mensajes`).

## Ideas para sumar al área privada

- Base de inquilinos con incumplimientos (antes, revisión legal por Ley 25.326 de datos personales).
- Red inmobiliaria / bolsa de propiedades compartidas entre colegiados.
- Índices de actualización (ICL/IPC) cargados automáticamente.
- Trámites del Colegio en línea y estado de cuenta.

## Aviso de mensajes por email

Cada mensaje (formulario de contacto y "Consultas y denuncias") se reenvía por email con la función `aviso-mensaje`.
Necesita tres secretos en Supabase → Edge Functions → Secrets: `SMTP_USER` (Gmail de la lista),
`SMTP_PASS` (contraseña de aplicación) y `AVISO_PARA` (quién recibe; varios separados por coma).

Hay un único administrador (lo impone la base). La agenda sólo la ven el administrador y las cuentas a las que les dé el permiso.
