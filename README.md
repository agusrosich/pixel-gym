# Pixel Gym

App de entrenamiento de fuerza con estética pixel art animada: perfil, rutina con periodización, registro de series (peso, reps, RPE, RIR y descansos), biblioteca de ejercicios, progresión, recuperación, ayuno intermitente, modo boxeo y estadísticas.

Se instala en el iPhone desde Safari (sin App Store) y manda **notificaciones push** los días de entrenamiento, usando GitHub Pages para la página y GitHub Actions para los avisos. Todo gratis.

- Los datos quedan **solo en tu celular**, dentro de la app. No se suben a ningún lado.
- Funciona sin conexión una vez instalada.

---

## 1. Crear el repositorio

1. En GitHub: **New repository** → nombre `pixel-gym` → **Public** → **Create repository**.
   (Tiene que ser público para que GitHub Pages y Actions sean gratis.)
2. Tocá **uploading an existing file** y arrastrá **todo el contenido** de esta carpeta (no la carpeta en sí).
   - Ojo: la carpeta `.github` y el archivo `.nojekyll` están ocultos.
     En Mac, en el Finder apretá **Cmd + Shift + .** para verlos. En Windows: Explorador → Ver → Mostrar → Elementos ocultos.
   - Si la carpeta `.github` no se sube al arrastrar, creá los archivos a mano con **Add file → Create new file**, escribiendo la ruta completa
     (por ejemplo `.github/workflows/avisos.yml`) y pegando el contenido. Son cuatro: `.github/workflows/avisos.yml`,
     `.github/scripts/avisos.mjs`, `.github/scripts/package.json` y `.github/scripts/package-lock.json`.
3. **Commit changes**.

Con Git, desde esta carpeta:

```bash
git init -b main
git add .
git commit -m "Pixel Gym"
git remote add origin https://github.com/TU-USUARIO/pixel-gym.git
git push -u origin main
```

## 2. Publicar la página

1. En el repositorio: **Settings → Pages**.
2. En *Build and deployment*: **Source: Deploy from a branch**, **Branch: main**, carpeta **/(root)** → **Save**.
3. En uno o dos minutos la app queda en `https://TU-USUARIO.github.io/pixel-gym/`.

## 3. Instalarla en el iPhone

1. Abrí esa dirección en **Safari** (tiene que ser Safari).
2. Tocá **Compartir** (el cuadrado con la flecha) → **Agregar a pantalla de inicio** (si no aparece, tocá **Ver más**) → **Agregar**.
3. Abrí **Pixel Gym desde el ícono**. Usala siempre desde ahí: la app instalada guarda sus datos aparte de Safari.

Necesitás iOS 16.4 o posterior para las notificaciones.

## 4. Activar las notificaciones

1. En la app instalada: creá tu personaje y después andá a **Más → Perfil → Notificaciones** (**Más** está en la barra de abajo).
2. Elegí la hora del aviso de entrenamiento y, si querés, el recordatorio diario del check-in de recuperación.
   Si usás la sección **Ayuno**, tildá también **Avisos de ayuno**: te avisa cuando se abre y se cierra tu ventana de comida
   y cuando entrás en quema de grasa (12 h de ayuno), según el horario de tu plan.
3. Tocá **Activar avisos** y aceptá el permiso. Aparece tu **código de avisos**: tocá **Copiar código**.
4. En GitHub: **Settings → Secrets and variables → Actions → New repository secret**.
   - Name: `PUSH_CONFIG`
   - Secret: pegá el código → **Add secret**.
5. Probalo: pestaña **Actions** → **Avisos** → **Run workflow** → dejá tildado *Mandar un aviso de prueba ahora* → **Run workflow**.
   En menos de un minuto te tiene que llegar una notificación.

Si en Actions aparece un cartel pidiendo habilitar los workflows, tocá **I understand my workflows, go ahead and enable them**.

### Cuándo hay que generar un código nuevo

El código incluye tus días de entrenamiento, horarios y plan de ayuno. Si cambiás la rutina, los días, las horas o el plan de ayuno, la app te avisa en
**Más → Perfil → Notificaciones**: tocá **Generar código nuevo** y reemplazá el secreto `PUSH_CONFIG` (lápiz → pegar → *Update secret*).

También si borrás y volvés a instalar la app: la suscripción anterior deja de servir. En ese caso el workflow falla y
GitHub te manda un mail; generá un código nuevo y reemplazá el secreto.

**No compartas el código**: con él se te pueden mandar notificaciones. Por eso va como secreto y no en un archivo del repositorio.

## 5. Pasar tus datos desde la versión de Claude

1. En la versión de Claude: **Perfil → Tus datos → Copiar copia de seguridad** (o *Descargar copia*).
2. En la app instalada: **Más → Perfil → Tus datos → Importar copia** y pegá el texto (o elegí el archivo).

Si todavía no creaste el personaje en la app instalada, crealo con cualquier nombre e importá: la copia reemplaza lo que sea más viejo.

---

## Cómo funciona

| Pieza | Qué hace |
|---|---|
| `index.html`, `app.css`, `js/` | La app. Guarda los datos en el celular (localStorage). |
| `manifest.webmanifest`, `icons/` | Nombre, ícono y modo pantalla completa al instalarla. |
| `sw.js` | Service worker: guarda la app para usarla sin conexión y muestra las notificaciones. |
| `js/fast.js` | Ayuno intermitente: protocolos, fases, calorías estimadas, estadísticas y horario de avisos. |
| `js/boxing.js` | Modo boxeo: rounds y descansos, campana y tabla (sonidos generados en la app) y calorías estimadas. |
| `js/push.js` | Pide permiso, crea las claves y la suscripción, y arma el código de avisos. |
| `.github/workflows/avisos.yml` | Corre cada media hora en GitHub Actions. |
| `.github/scripts/avisos.mjs` | Mira la hora en tu zona horaria y, si toca, manda el aviso con la librería `web-push`. |

- Las claves de las notificaciones se generan en tu celular: no hay ningún servidor de terceros.
- GitHub a veces demora las tareas programadas: el aviso puede llegar algunos minutos tarde (el script tiene dos horas de margen
  y nunca manda el mismo aviso dos veces).
- Los avisos de ayuno que manda GitHub siguen el **horario de tu plan**. Los que salen con la app abierta (quema de grasa,
  meta cumplida, 30 minutos antes de que cierre la ventana) siguen la hora real en la que tocaste «Empezar ayuno» o «Terminar ayuno». Si no tocás nada, el ayuno arranca solo
  cuando se cierra tu ventana de comida.
- «Hoy no puedo» y «Hoy quiero entrenar» mueven la sesión solo en la app: el aviso de entrenamiento de GitHub sigue los
  días fijos de tu rutina.
- GitHub pausa las tareas programadas de los repositorios sin actividad durante 60 días. El workflow hace un commit vacío cada
  50 días para evitarlo. Si igual se pausa: **Actions → Avisos → Enable workflow**.
- El temporizador de descanso suena y vibra con la app abierta; el celular no se bloquea mientras hay una sesión en curso
  (si el sistema lo permite).
- El modo boxeo (**Más → Boxeo**) tiene dos formas de sonar:
  - **Pantalla apagada**: al tocar «Empezar», la app arma una sola pista de audio con todo el boxeo (silencio y cada sonido
    en su segundo) y la reproduce como un podcast. Así sigue sonando con el celular bloqueado o en otra app, también en modo
    silencio. Mientras suena, iOS pausa la música de otras apps. Probalo con «Probar sonidos» y bloqueando el celular: hay
    versiones de iOS que cortan el audio de las apps instaladas desde Safari.
  - **Con tu música**: la campana se mezcla con Spotify u otra app, pero solo suena con Pixel Gym abierta (la pantalla queda
    prendida mientras corre el timer). En modo silencio puede no sonar.
  Antes de empezar elegís qué vas a hacer (sombra, bolsa, sparring o combate): cambia la animación y las calorías.
- Cada sesión de la rutina empieza con un **calentamiento** animado (bicicleta fija o trote, de 5 a 15 minutos) que podés
  hacer con el timer, marcar como listo o saltear. Se elige en **Planificación**; por defecto, bici si tenés máquinas.
- Al terminar cada sesión de la rutina aparece **Para cerrar**: 100 abdominales (los vas sumando por bloques) y boxeo de
  4 rounds de 3 minutos con el timer. Cada uno tiene su «Hoy no puedo», que se puede deshacer. Suman XP y calorías, pero no
  cuentan como sesiones aparte en la constancia ni en la frecuencia. Las cantidades están en `POST`, en `js/logic.js`.
- **Registrar actividad** (en Entrenamiento y en Boxeo) guarda lo que hiciste por tu cuenta: correr, caminar, bici, sombra,
  bolsa o sparring. Las calorías salen del gasto típico de cada actividad y la intensidad (con los kilómetros, del ritmo);
  suman XP y, si cayeron durante un ayuno, se agregan a lo que gastaste en él.

## Actualizar la app

Si cambiás archivos de la app, subí el número de `VERSION` en `sw.js` (por ejemplo `pixelgym-v2`).
El celular descarga la versión nueva y la aplica la próxima vez que abras la app.

## Licencias

- Fuentes **Pixelify Sans** y **Press Start 2P**: SIL Open Font License 1.1 (ver `fonts/LICENSE.txt`).
- Librería `web-push` (solo en GitHub Actions): licencia MPL-2.0.

Pixel Gym es una guía de entrenamiento: no reemplaza la consulta con profesionales de la salud o del deporte.
