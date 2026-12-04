"""Arma curso/<id>.html para cada capacitación: es lo que lee WhatsApp para la vista previa.
Lo ejecuta GitHub Actions (.github/workflows/vistas-cursos.yml). No editar curso/ a mano."""
import html, json, pathlib, re, urllib.request
from datetime import datetime, timedelta, timezone

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SITIO = "https://listanuevasideas-cmzc.github.io/"
DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]

config = (RAIZ / "js" / "config.js").read_text(encoding="utf-8")
url = re.search(r'SUPABASE_URL:\s*"([^"]+)"', config).group(1)
clave = re.search(r'SUPABASE_ANON_KEY:\s*"([^"]+)"', config).group(1)  # clave pública
pedido = urllib.request.Request(f"{url}/rest/v1/rpc/cursos_publicos", data=b"{}",
    headers={"apikey": clave, "Authorization": f"Bearer {clave}", "Content-Type": "application/json"})
# Si la consulta falla, el programa termina acá y no se borra ninguna página
cursos = json.load(urllib.request.urlopen(pedido, timeout=30))

destino = RAIZ / "curso"
destino.mkdir(exist_ok=True)
vigentes = set()
for c in cursos:
    n = int(c["id"])
    f = datetime.fromisoformat(c["fecha"].replace("Z", "+00:00")).astimezone(timezone(timedelta(hours=-3)))
    cuando = f"{DIAS[f.weekday()]} {f.day} de {MESES[f.month - 1]}, {f:%H:%M} h"
    e = lambda t: html.escape(str(t or ""), quote=True)
    descripcion = " · ".join(x for x in [cuando, c.get("modalidad"), "Inscribite"] if x)
    imagen = c.get("imagen") or ""
    if not imagen.startswith("https://"):
        imagen = SITIO + "img/og-curso.jpg"
    (destino / f"{n}.html").write_text(f"""<!doctype html>
<html lang="es-AR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{e(c["titulo"])} · Nuevas Ideas</title>
  <meta name="robots" content="noindex">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Nuevas Ideas · Espacio Colegiados">
  <meta property="og:url" content="{SITIO}curso/{n}.html">
  <meta property="og:title" content="{e(c["titulo"])}">
  <meta property="og:description" content="{e(descripcion)}">
  <meta property="og:image" content="{e(imagen)}">
  <link rel="icon" type="image/png" href="../img/favicon.png">
</head>
<body style="font-family:sans-serif;text-align:center;padding:40px 16px">
  <p><a href="../panel.html?curso={n}">Continuar a la inscripción</a></p>
  <script>location.replace("../panel.html?curso={n}");</script>
</body>
</html>
""", encoding="utf-8")
    vigentes.add(f"{n}.html")

# Cursos borrados (o de hace más de 60 días): se quita su página
for vieja in destino.glob("*.html"):
    if vieja.name not in vigentes:
        vieja.unlink()
print(f"{len(vigentes)} curso(s)")
