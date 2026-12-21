// Pixel Gym: datos fijos (músculos, equipamiento, ejercicios y plantillas de rutina)

export const MUSCLES = [
  { id: "pecho", n: "Pecho" },
  { id: "espalda", n: "Espalda" },
  { id: "hombros", n: "Hombros" },
  { id: "biceps", n: "Bíceps" },
  { id: "triceps", n: "Tríceps" },
  { id: "antebrazos", n: "Antebrazos" },
  { id: "core", n: "Core" },
  { id: "lumbar", n: "Lumbar" },
  { id: "gluteos", n: "Glúteos" },
  { id: "cuadriceps", n: "Cuádriceps" },
  { id: "isquios", n: "Isquios" },
  { id: "gemelos", n: "Gemelos" }
];
export const MN = Object.fromEntries(MUSCLES.map(m => [m.id, m.n]));

export const EQUIP = [
  { id: "barra", n: "Barra y discos" },
  { id: "rack", n: "Rack o jaula" },
  { id: "mancuernas", n: "Mancuernas" },
  { id: "banco", n: "Banco" },
  { id: "poleas", n: "Poleas" },
  { id: "maquinas", n: "Máquinas" },
  { id: "dominadas", n: "Barra de dominadas" },
  { id: "paralelas", n: "Paralelas" },
  { id: "kettlebell", n: "Kettlebell" },
  { id: "bandas", n: "Bandas elásticas" }
];
export const EQ_N = Object.fromEntries(EQUIP.map(e => [e.id, e.n]));
export const EQ_PRESETS = [
  { id: "gym", n: "Gimnasio completo", eq: EQUIP.map(e => e.id) },
  { id: "casa", n: "Casa con mancuernas", eq: ["mancuernas", "banco", "bandas", "dominadas"] },
  { id: "pc", n: "Solo peso corporal", eq: [] }
];

export const AREAS = [
  { id: "hombro", n: "Hombro" },
  { id: "codo", n: "Codo" },
  { id: "muneca", n: "Muñeca" },
  { id: "cuello", n: "Cuello" },
  { id: "lumbar", n: "Zona lumbar" },
  { id: "cadera", n: "Cadera" },
  { id: "rodilla", n: "Rodilla" },
  { id: "tobillo", n: "Tobillo" }
];
export const AREA_N = Object.fromEntries(AREAS.map(a => [a.id, a.n]));
export const SEVERITY = [
  { id: "leve", n: "Leve" },
  { id: "moderada", n: "Moderada" },
  { id: "severa", n: "Severa" }
];

export const GOALS = [
  { id: "hipertrofia", n: "Hipertrofia", d: "Ganar masa muscular" },
  { id: "fuerza", n: "Fuerza", d: "Levantar más en los básicos" },
  { id: "grasa", n: "Pérdida de grasa", d: "Mantener músculo en déficit" },
  { id: "resistencia", n: "Resistencia", d: "Aguantar más repeticiones" },
  { id: "salud", n: "Salud general", d: "Moverte mejor y sentirte bien" }
];
export const GOAL_N = Object.fromEntries(GOALS.map(g => [g.id, g.n]));

export const LEVELS = [
  { id: "principiante", n: "Principiante", d: "Menos de 1 año" },
  { id: "intermedio", n: "Intermedio", d: "De 1 a 3 años" },
  { id: "avanzado", n: "Avanzado", d: "Más de 3 años" }
];
export const LEVEL_N = Object.fromEntries(LEVELS.map(l => [l.id, l.n]));

// Series, reps, RIR y descanso por objetivo. vol = series semanales por músculo [principiante, intermedio, avanzado]
export const GOALCFG = {
  hipertrofia: { main: { sets: 3, lo: 6, hi: 10, rir: 2, rest: 150 }, acc: { sets: 3, lo: 10, hi: 15, rir: 1, rest: 90 }, vol: [[8, 12], [10, 16], [12, 20]] },
  fuerza: { main: { sets: 4, lo: 3, hi: 6, rir: 2, rest: 210 }, acc: { sets: 3, lo: 6, hi: 10, rir: 2, rest: 120 }, vol: [[6, 10], [8, 12], [10, 15]] },
  grasa: { main: { sets: 3, lo: 6, hi: 10, rir: 2, rest: 120 }, acc: { sets: 3, lo: 10, hi: 15, rir: 2, rest: 75 }, vol: [[6, 10], [8, 14], [10, 16]] },
  resistencia: { main: { sets: 3, lo: 12, hi: 15, rir: 3, rest: 75 }, acc: { sets: 2, lo: 15, hi: 20, rir: 2, rest: 45 }, vol: [[6, 10], [8, 12], [10, 14]] },
  salud: { main: { sets: 3, lo: 8, hi: 12, rir: 3, rest: 90 }, acc: { sets: 2, lo: 10, hi: 15, rir: 3, rest: 60 }, vol: [[4, 8], [6, 10], [8, 12]] }
};

export const MODELS = [
  { id: "lineal", n: "Lineal", d: "Cada semana menos reps y más carga, hasta la descarga." },
  { id: "ondulante", n: "Ondulante", d: "Cada día cambia el foco: fuerza, hipertrofia y resistencia." },
  { id: "bloques", n: "Por bloques", d: "Acumulación de volumen, intensificación y pico." }
];
export const MODEL_N = Object.fromEntries(MODELS.map(m => [m.id, m.n]));

export const WEEKDAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
export const WD = ["L", "M", "X", "J", "V", "S", "D"];
export const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

// Ejercicio: id, nombre, músculos principales, secundarios, equipamiento requerido (a|b = cualquiera),
// zonas que exige, animación, herramienta que sostiene, c = compuesto / i = aislamiento, incremento kg,
// técnica, errores comunes, alternativas
const X = (id, n, m, s, eq, st, a, tool, k, inc, t, e, alts, x = {}) => ({ id, n, m, s, eq, st, a, tool, k, inc, t, e, alts, unit: "reps", ...x });

export const EXERCISES = [
  X("sentadilla", "Sentadilla trasera", ["cuadriceps", "gluteos"], ["isquios", "lumbar", "core"], ["barra", "rack"], ["rodilla", "lumbar", "cadera"], "squat", "bb", "c", 5,
    ["Barra sobre los trapecios, agarre firme y codos debajo de la barra.", "Inspirá y bloqueá el abdomen antes de cada repetición.", "Bajá llevando la cadera atrás y las rodillas en la línea de los pies.", "Llegá al menos a la paralela y subí empujando con todo el pie."],
    ["Rodillas que colapsan hacia adentro al subir.", "Talones que se levantan o espalda baja que se redondea abajo."],
    ["sentadilla-goblet", "prensa", "sentadilla-bulgara"], { tempo: "Bajada 2-3 s · subida potente" }),
  X("sentadilla-goblet", "Sentadilla goblet", ["cuadriceps"], ["gluteos", "core"], ["mancuernas|kettlebell"], ["rodilla"], "goblet", "db", "c", 2,
    ["Sostené la mancuerna pegada al pecho con los codos hacia abajo.", "Torso erguido: los codos bajan por dentro de las rodillas.", "Bajá lo más profundo que puedas sin perder la espalda neutra."],
    ["Inclinar el torso y despegar el peso del pecho.", "Rebotar abajo sin control."],
    ["sentadilla", "prensa", "sentadilla-libre"], { tempo: "Bajada 3 s · pausa 1 s abajo" }),
  X("sentadilla-libre", "Sentadilla con peso corporal", ["cuadriceps"], ["gluteos", "core"], [], ["rodilla"], "bwsquat", "none", "c", 0,
    ["Pies al ancho de hombros con las puntas un poco hacia afuera.", "Brazos al frente como contrapeso y pecho alto.", "Controlá la bajada en 2-3 segundos para que sea más exigente."],
    ["Hacerla rápido y a medio recorrido.", "Dejar que las rodillas se junten."],
    ["sentadilla-goblet", "zancadas", "sentadilla-bulgara"], { tempo: "Bajada 3 s · subida 1 s" }),
  X("prensa", "Prensa de piernas", ["cuadriceps"], ["gluteos", "isquios"], ["maquinas"], ["rodilla"], "legPress", "none", "c", 10,
    ["Espalda y cadera apoyadas en el respaldo todo el recorrido.", "Pies al ancho de cadera en el centro de la plataforma.", "Bajá hasta unos 90° de rodilla sin que se despegue la pelvis."],
    ["Bloquear las rodillas de golpe arriba.", "Bajar tanto que se levanta la cadera y se redondea la zona lumbar."],
    ["sentadilla", "sentadilla-goblet", "sentadilla-bulgara"], { tempo: "Bajada 2 s · subida 1 s" }),
  X("zancadas", "Zancadas con mancuernas", ["cuadriceps", "gluteos"], ["isquios", "core"], [], ["rodilla"], "lunge", "db", "c", 2,
    ["Paso largo: la rodilla de adelante queda sobre el medio del pie.", "Bajá en vertical hasta casi tocar el suelo con la rodilla de atrás.", "Empujá con el talón de adelante para volver."],
    ["Paso demasiado corto que carga la rodilla.", "Torso que se cae hacia adelante."],
    ["sentadilla-bulgara", "sentadilla-goblet", "sentadilla-libre"], { tempo: "Bajada 2 s · subida 1 s" }),
  X("sentadilla-bulgara", "Sentadilla búlgara", ["cuadriceps", "gluteos"], ["isquios", "core"], [], ["rodilla"], "splitSquat", "db", "c", 2,
    ["Empeine de atrás apoyado en un banco o una silla estable.", "La mayor parte del peso va en la pierna de adelante.", "Bajá controlado y subí sin impulsarte con la pierna de atrás."],
    ["Pie de adelante demasiado cerca del banco.", "Perder el equilibrio por no fijar la mirada."],
    ["zancadas", "sentadilla-goblet", "prensa"], { tempo: "Bajada 3 s · subida 1 s" }),
  X("extension-cuadriceps", "Extensión de cuádriceps", ["cuadriceps"], [], ["maquinas"], ["rodilla"], "legExt", "none", "i", 5,
    ["Alineá la rodilla con el eje de la máquina.", "Extendé completo y apretá 1 segundo arriba.", "Bajá en 2-3 segundos sin soltar el peso."],
    ["Patear el peso con impulso.", "Levantar la cadera del asiento."],
    ["sentadilla-goblet", "prensa", "sentadilla-bulgara"], { tempo: "Subida 1 s · pausa 1 s · bajada 3 s" }),
  X("peso-muerto", "Peso muerto", ["isquios", "gluteos", "lumbar"], ["espalda", "cuadriceps", "antebrazos"], ["barra"], ["lumbar", "cadera"], "deadlift", "bb", "c", 5,
    ["Barra sobre el medio del pie y tibias casi tocándola.", "Tensá los dorsales y sacá la flojedad de la barra antes de tirar.", "Empujá el suelo con las piernas y extendé la cadera al final.", "La barra sube pegada al cuerpo."],
    ["Redondear la espalda baja al despegar.", "Hiperextender la zona lumbar arriba."],
    ["peso-muerto-rumano", "hip-thrust", "kettlebell-swing"], { tempo: "Subida firme · bajada controlada" }),
  X("peso-muerto-rumano", "Peso muerto rumano", ["isquios"], ["gluteos", "lumbar"], ["barra|mancuernas"], ["lumbar"], "rdl", "bb", "c", 2.5,
    ["Rodillas un poco flexionadas y fijas durante todo el movimiento.", "Llevá la cadera atrás hasta sentir el estiramiento de los isquios.", "La barra baja pegada a los muslos hasta media tibia."],
    ["Convertirlo en sentadilla doblando mucho las rodillas.", "Redondear la espalda para bajar más."],
    ["peso-muerto", "curl-femoral", "hip-thrust"], { tempo: "Bajada 3 s · subida 1 s" }),
  X("hip-thrust", "Hip thrust con barra", ["gluteos"], ["isquios"], ["barra|mancuernas", "banco"], [], "hipThrust", "bb", "c", 5,
    ["Borde del banco a la altura de los omóplatos.", "Pies firmes: arriba las tibias quedan verticales.", "Subí la cadera apretando glúteos con el mentón hacia el pecho."],
    ["Arquear la zona lumbar en vez de extender la cadera.", "Pies muy lejos: trabajan más los isquios."],
    ["puente-gluteo", "peso-muerto-rumano", "kettlebell-swing"], { tempo: "Subida 1 s · pausa 2 s arriba" }),
  X("puente-gluteo", "Puente de glúteo", ["gluteos"], ["isquios", "core"], [], [], "glutebridge", "none", "i", 0,
    ["Boca arriba con los pies apoyados cerca de la cadera.", "Empujá con los talones hasta alinear rodilla, cadera y hombro.", "Pausá 2 segundos arriba apretando glúteos."],
    ["Empujar con la zona lumbar.", "Bajar sin control."],
    ["hip-thrust", "kettlebell-swing"], { tempo: "Subida 1 s · pausa 2 s · bajada 2 s" }),
  X("curl-femoral", "Curl femoral en máquina", ["isquios"], ["gemelos"], ["maquinas"], [], "legCurl", "none", "i", 5,
    ["Rodilla alineada con el eje de la máquina.", "Llevá el talón hacia el glúteo sin levantar la cadera.", "Bajada lenta de 2-3 segundos."],
    ["Despegar la cadera para ayudarte.", "Recorrido incompleto."],
    ["curl-nordico", "peso-muerto-rumano"], { tempo: "Subida 1 s · bajada 3 s" }),
  X("curl-nordico", "Curl nórdico", ["isquios"], ["gluteos"], [], ["rodilla"], "nordic", "none", "i", 0,
    ["Fijá los tobillos bajo un mueble firme o con un compañero.", "Cuerpo recto de rodillas a cabeza: bajá lo más lento posible.", "Frená la caída con las manos y empujá para volver."],
    ["Doblar la cadera para acortar la palanca.", "Dejarse caer sin control."],
    ["curl-femoral", "peso-muerto-rumano"], { tempo: "Bajada 4-5 s" }),
  X("elevacion-talones", "Elevación de talones de pie", ["gemelos"], [], [], ["tobillo"], "calfRaise", "db", "i", 2,
    ["Puntas en un escalón para ganar recorrido.", "Subí lo más alto posible y pausá 1 segundo.", "Bajá hasta estirar bien el gemelo."],
    ["Rebotar abajo.", "Recorrido corto y rápido."],
    [], { tempo: "Subida 1 s · pausa 1 s · bajada 2 s" }),
  X("kettlebell-swing", "Swing con kettlebell", ["gluteos"], ["isquios", "lumbar", "core"], ["kettlebell|mancuernas"], ["lumbar"], "swing", "kb", "c", 4,
    ["Es una bisagra de cadera, no una sentadilla.", "Proyectá la pesa con un golpe de cadera: los brazos solo guían.", "Arriba: glúteos apretados y cuerpo en plancha de pie."],
    ["Levantar la pesa con los hombros.", "Hiperextender la espalda arriba."],
    ["hip-thrust", "peso-muerto-rumano", "puente-gluteo"], { tempo: "Explosivo y continuo" }),
  X("press-banca", "Press de banca", ["pecho"], ["triceps", "hombros"], ["barra", "banco"], ["hombro", "muneca"], "bench", "bb", "c", 2.5,
    ["Omóplatos juntos y hacia abajo, pies firmes en el suelo.", "Agarre algo más ancho que los hombros y muñecas rectas.", "Bajá la barra al pecho medio con los codos a 45-70°.", "Empujá hacia arriba y un poco hacia la cara."],
    ["Rebotar la barra en el pecho.", "Codos abiertos a 90°."],
    ["press-inclinado-mancuernas", "press-pecho-maquina", "flexiones"], { tempo: "Bajada 2 s · pausa breve · subida potente" }),
  X("press-inclinado-mancuernas", "Press inclinado con mancuernas", ["pecho"], ["hombros", "triceps"], ["mancuernas", "banco"], ["hombro"], "inclineDb", "db", "c", 2,
    ["Banco a 30-45°.", "Bajá las mancuernas a los costados del pecho alto con control.", "Subí acercando las mancuernas sin chocarlas."],
    ["Tanta inclinación que se vuelve un press de hombro.", "Perder la retracción de los omóplatos."],
    ["press-banca", "press-pecho-maquina", "flexiones"], { tempo: "Bajada 2-3 s · subida 1 s" }),
  X("press-pecho-maquina", "Press de pecho en máquina", ["pecho"], ["triceps", "hombros"], ["maquinas"], [], "machinePress", "none", "c", 5,
    ["Ajustá el asiento para que las manijas queden a la altura del pecho medio.", "Espalda apoyada y omóplatos atrás.", "Empujá sin bloquear los codos de golpe."],
    ["Despegar la espalda del respaldo.", "Hombros que suben hacia las orejas."],
    ["press-banca", "press-inclinado-mancuernas", "flexiones"], { tempo: "Bajada 2 s · subida 1 s" }),
  X("fondos", "Fondos en paralelas", ["pecho", "triceps"], ["hombros"], ["paralelas"], ["hombro", "codo"], "dip", "none", "c", 2.5,
    ["Arrancá con los brazos extendidos y los hombros lejos de las orejas.", "Inclinate un poco hacia adelante para trabajar más pecho.", "Bajá hasta que el hombro quede a la altura del codo."],
    ["Bajar demasiado si te molesta el hombro.", "Balancear las piernas para subir."],
    ["flexiones", "fondos-banco", "press-banca"], { tempo: "Bajada 2 s · subida 1 s" }),
  X("flexiones", "Flexiones", ["pecho"], ["triceps", "hombros", "core"], [], ["muneca", "hombro"], "pushup", "none", "c", 0,
    ["Manos algo más anchas que los hombros y cuerpo en línea recta.", "Bajá el pecho hasta casi tocar el suelo con los codos a 45°.", "Apretá glúteos y abdomen para no hundir la cadera."],
    ["Cadera caída o en pico.", "Recorrido corto."],
    ["press-banca", "fondos", "press-pecho-maquina"], { tempo: "Bajada 2 s · subida 1 s" }),
  X("aperturas-polea", "Aperturas en polea", ["pecho"], ["hombros"], ["poleas"], ["hombro"], "cableFly", "cable", "i", 2.5,
    ["Poleas a la altura de los hombros o un poco más arriba.", "Codos un poco flexionados y fijos.", "Juntá las manos al frente apretando el pecho."],
    ["Convertirlo en un press doblando los codos.", "Abrir demasiado y forzar el hombro."],
    ["press-inclinado-mancuernas", "press-pecho-maquina"], { tempo: "Cierre 1 s · pausa · apertura 3 s" }),
  X("press-militar", "Press militar con barra", ["hombros"], ["triceps", "core"], ["barra"], ["hombro", "lumbar"], "ohp", "bb", "c", 2.5,
    ["Barra sobre las clavículas, agarre justo por fuera de los hombros.", "Glúteos y abdomen apretados para no arquear la espalda.", "Llevá la cabeza atrás para pasar la barra y después metela debajo."],
    ["Arquear la zona lumbar para empujar.", "Empujar la barra hacia adelante en vez de en vertical."],
    ["press-hombro-mancuernas", "flexiones-pica"], { tempo: "Subida firme · bajada 2 s" }),
  X("press-hombro-mancuernas", "Press de hombros con mancuernas", ["hombros"], ["triceps"], ["mancuernas"], ["hombro"], "seatedOhp", "db", "c", 2,
    ["Sentado con respaldo y mancuernas a la altura de las orejas.", "Empujá en vertical hasta casi juntar las mancuernas.", "Bajá controlado sin perder la posición de los codos."],
    ["Arquear la espalda y despegarla del respaldo.", "Bajar a medio recorrido."],
    ["press-militar", "flexiones-pica", "elevaciones-laterales"], { tempo: "Bajada 2 s · subida 1 s" }),
  X("flexiones-pica", "Flexiones en pica", ["hombros"], ["triceps"], [], ["hombro", "muneca"], "pikePushup", "none", "c", 0,
    ["Cadera alta formando una V invertida.", "Bajá la cabeza hacia el suelo entre las manos.", "Empujá hasta extender los brazos."],
    ["Bajar la cadera y convertirla en una flexión común.", "Codos totalmente abiertos."],
    ["press-hombro-mancuernas", "press-militar"], { tempo: "Bajada 2 s · subida 1 s" }),
  X("elevaciones-laterales", "Elevaciones laterales", ["hombros"], [], ["mancuernas|poleas|bandas"], ["hombro"], "lateralRaise", "db", "i", 1,
    ["Codos un poco flexionados: subí hacia los costados.", "Pará a la altura de los hombros.", "Bajá en 2-3 segundos sin balancear el cuerpo."],
    ["Usar impulso del torso.", "Subir los hombros hacia las orejas."],
    ["face-pull", "press-hombro-mancuernas"], { tempo: "Subida 1 s · bajada 3 s" }),
  X("face-pull", "Face pull", ["hombros"], ["espalda"], ["poleas|bandas"], [], "facePull", "cable", "i", 2.5,
    ["Polea a la altura de la cara, con cuerda.", "Tirá hacia la frente separando las manos.", "Codos altos y rotación externa al final."],
    ["Tirar con la espalda baja inclinándote atrás.", "Tanto peso que no podés rotar."],
    ["elevaciones-laterales", "remo-polea"], { tempo: "Tirón 1 s · pausa 1 s · vuelta 2 s" }),
  X("dominadas", "Dominadas", ["espalda"], ["biceps", "antebrazos"], ["dominadas"], ["hombro", "codo"], "pullup", "none", "c", 2.5,
    ["Agarre prono algo más ancho que los hombros.", "Empezá bajando los omóplatos y llevá el pecho a la barra.", "Bajá hasta extender los brazos por completo."],
    ["Balancearse o patear para subir.", "Recorrido parcial arriba y abajo."],
    ["jalon-pecho", "remo-invertido"], { tempo: "Subida 1 s · bajada 2-3 s" }),
  X("jalon-pecho", "Jalón al pecho", ["espalda"], ["biceps"], ["poleas|maquinas"], ["hombro"], "pulldown", "cable", "c", 5,
    ["Muslos fijos bajo el apoyo y torso apenas inclinado atrás.", "Llevá la barra al pecho alto tirando con los codos.", "Volvé hasta estirar bien los dorsales."],
    ["Tirar detrás de la nuca.", "Inclinarse mucho atrás y usar impulso."],
    ["dominadas", "remo-polea"], { tempo: "Tirón 1 s · vuelta 2-3 s" }),
  X("remo-barra", "Remo con barra", ["espalda"], ["biceps", "lumbar"], ["barra"], ["lumbar"], "row", "bb", "c", 2.5,
    ["Torso inclinado unos 45° o más, con la espalda neutra.", "Llevá la barra hacia el ombligo tirando con los codos.", "Mantené la cadera quieta durante toda la serie."],
    ["Levantar el torso en cada repetición.", "Redondear la espalda."],
    ["remo-mancuerna", "remo-polea", "remo-invertido"], { tempo: "Tirón 1 s · bajada 2 s" }),
  X("remo-mancuerna", "Remo con mancuerna a una mano", ["espalda"], ["biceps"], ["mancuernas"], [], "dbRow", "db", "c", 2,
    ["Apoyá mano y rodilla en un banco, con la espalda plana.", "Tirá de la mancuerna hacia la cadera.", "Estirá completo abajo sin rotar el torso."],
    ["Girar el torso para subir más peso.", "Tirar con el bíceps en vez de con el codo."],
    ["remo-barra", "remo-polea", "remo-invertido"], { tempo: "Tirón 1 s · bajada 2 s" }),
  X("remo-polea", "Remo sentado en polea", ["espalda"], ["biceps"], ["poleas"], [], "cableRow", "cable", "c", 5,
    ["Pies firmes en el apoyo y rodillas un poco flexionadas.", "Tirá hacia el abdomen juntando los omóplatos.", "Volvé estirando los brazos sin redondear la espalda."],
    ["Balancear el torso adelante y atrás.", "Encoger los hombros."],
    ["remo-barra", "remo-mancuerna", "jalon-pecho"], { tempo: "Tirón 1 s · pausa · vuelta 2 s" }),
  X("remo-invertido", "Remo invertido", ["espalda"], ["biceps", "core"], [], [], "invertedRow", "none", "c", 0,
    ["Barra a la altura de la cadera: rack, mesa firme o anillas.", "Cuerpo recto de talones a cabeza.", "Llevá el pecho a la barra y bajá controlado."],
    ["Cadera que se hunde.", "Tirar solo con los brazos."],
    ["remo-barra", "dominadas", "remo-polea"], { tempo: "Tirón 1 s · bajada 2 s" }),
  X("curl-barra", "Curl con barra", ["biceps"], ["antebrazos"], ["barra"], ["codo", "muneca"], "curl", "bb", "i", 2.5,
    ["Codos pegados al cuerpo y fijos.", "Subí sin balancear el torso.", "Bajá completo en 2-3 segundos."],
    ["Usar impulso de la cadera.", "Adelantar los codos al subir."],
    ["curl-mancuernas", "curl-martillo"], { tempo: "Subida 1 s · bajada 3 s" }),
  X("curl-mancuernas", "Curl con mancuernas", ["biceps"], ["antebrazos"], ["mancuernas"], ["codo"], "curl", "db", "i", 1,
    ["Palmas hacia adelante: girá la muñeca al subir.", "Codos fijos al costado del cuerpo.", "Alterná brazos o hacé los dos juntos, siempre con control."],
    ["Balancear las mancuernas.", "Recorrido parcial abajo."],
    ["curl-barra", "curl-martillo"], { tempo: "Subida 1 s · bajada 3 s" }),
  X("curl-martillo", "Curl martillo", ["biceps", "antebrazos"], [], ["mancuernas"], [], "curl", "db", "i", 1,
    ["Agarre neutro con las palmas enfrentadas.", "Subí hasta el hombro sin mover el codo.", "Buena opción si te molesta la muñeca en el curl clásico."],
    ["Usar impulso del torso.", "Codos que se separan del cuerpo."],
    ["curl-mancuernas", "curl-barra"], { tempo: "Subida 1 s · bajada 2 s" }),
  X("extension-triceps-polea", "Extensión de tríceps en polea", ["triceps"], [], ["poleas|bandas"], ["codo"], "pushdown", "cable", "i", 2.5,
    ["Codos pegados al cuerpo y fijos.", "Extendé completo y apretá abajo.", "Subí solo hasta 90° de codo."],
    ["Mover los hombros y los codos.", "Echarte sobre la polea con todo el cuerpo."],
    ["press-frances", "extension-overhead", "fondos-banco"], { tempo: "Bajada 1 s · pausa · subida 2 s" }),
  X("press-frances", "Press francés", ["triceps"], [], ["barra|mancuernas", "banco"], ["codo"], "skullcrusher", "bb", "i", 2.5,
    ["Acostado, con los brazos verticales o un poco inclinados hacia atrás.", "Bajá la barra hacia la frente doblando solo los codos.", "Extendé sin abrir los codos."],
    ["Abrir los codos hacia afuera.", "Mover los hombros para ayudarte."],
    ["extension-triceps-polea", "extension-overhead"], { tempo: "Bajada 3 s · subida 1 s" }),
  X("extension-overhead", "Extensión de tríceps sobre la cabeza", ["triceps"], [], ["mancuernas"], ["codo", "hombro"], "ohExt", "db", "i", 2,
    ["Mancuerna con ambas manos detrás de la cabeza.", "Codos apuntando al techo y cerca de la cabeza.", "Estirá completo arriba sin arquear la espalda."],
    ["Codos abiertos.", "Arquear la zona lumbar."],
    ["press-frances", "extension-triceps-polea"], { tempo: "Bajada 3 s · subida 1 s" }),
  X("fondos-banco", "Fondos en banco", ["triceps"], ["pecho", "hombros"], [], ["hombro", "muneca"], "benchDip", "none", "i", 0,
    ["Manos en el borde de un banco o una silla, dedos hacia adelante.", "Bajá hasta 90° de codo con la espalda cerca del banco.", "Empujá con los tríceps hasta extender."],
    ["Bajar demasiado y forzar el hombro.", "Alejar la cadera del banco."],
    ["extension-triceps-polea", "fondos", "flexiones"], { tempo: "Bajada 2 s · subida 1 s" }),
  X("plancha", "Plancha", ["core"], ["hombros"], [], [], "plank", "none", "i", 0,
    ["Antebrazos debajo de los hombros y cuerpo recto.", "Apretá glúteos y llevá el ombligo hacia adentro.", "Respirá sin perder la posición."],
    ["Cadera hundida.", "Cadera demasiado alta."],
    ["pallof", "crunch"], { unit: "s", tempo: "Isométrico: sostené el tiempo indicado" }),
  X("crunch", "Crunch abdominal", ["core"], [], [], ["cuello"], "crunch", "none", "i", 0,
    ["Rodillas flexionadas y pies apoyados.", "Enrollá el torso despegando los omóplatos.", "Exhalá al subir y bajá lento."],
    ["Tirar del cuello con las manos.", "Subir con impulso."],
    ["plancha", "elevacion-piernas"], { tempo: "Subida 1 s · bajada 2 s" }),
  X("elevacion-piernas", "Elevación de piernas colgado", ["core"], ["antebrazos"], ["dominadas"], ["lumbar"], "hangingLegRaise", "none", "i", 0,
    ["Colgado con los hombros activos y sin balanceo.", "Subí las rodillas hacia el pecho enrollando la pelvis.", "Bajá controlado."],
    ["Balancearse para subir.", "Subir solo las piernas sin enrollar la pelvis."],
    ["crunch", "plancha"], { tempo: "Subida 1 s · bajada 2 s" }),
  X("pallof", "Press Pallof", ["core"], [], ["poleas|bandas"], [], "pallof", "cable", "i", 2.5,
    ["De costado a la polea, con las manos en el pecho.", "Extendé los brazos sin dejar que el torso gire.", "Sostené 2 segundos y volvé."],
    ["Dejar que el cable te gire el torso.", "Tanto peso que perdés la postura."],
    ["plancha", "crunch"], { tempo: "Extensión 1 s · pausa 2 s" })
];
export const EX = Object.fromEntries(EXERCISES.map(e => [e.id, e]));

// Huecos de la rutina: lista de candidatos por prioridad
export const SLOTS = {
  squat: ["sentadilla", "sentadilla-goblet", "prensa", "sentadilla-bulgara", "sentadilla-libre"],
  squat_alt: ["prensa", "sentadilla-goblet", "sentadilla-bulgara", "sentadilla", "zancadas", "sentadilla-libre"],
  hinge: ["peso-muerto", "peso-muerto-rumano", "hip-thrust", "kettlebell-swing", "puente-gluteo"],
  hinge_light: ["peso-muerto-rumano", "hip-thrust", "kettlebell-swing", "curl-nordico", "puente-gluteo"],
  single_leg: ["sentadilla-bulgara", "zancadas"],
  knee_flex: ["curl-femoral", "curl-nordico", "peso-muerto-rumano"],
  knee_ext: ["extension-cuadriceps", "sentadilla-goblet", "zancadas"],
  glute: ["hip-thrust", "puente-gluteo", "kettlebell-swing"],
  calves: ["elevacion-talones"],
  hpush: ["press-banca", "press-inclinado-mancuernas", "press-pecho-maquina", "flexiones"],
  hpush_alt: ["press-inclinado-mancuernas", "fondos", "press-pecho-maquina", "flexiones"],
  vpush: ["press-militar", "press-hombro-mancuernas", "flexiones-pica"],
  vpush_alt: ["press-hombro-mancuernas", "press-militar", "flexiones-pica"],
  hpull: ["remo-barra", "remo-mancuerna", "remo-polea", "remo-invertido"],
  hpull_alt: ["remo-polea", "remo-mancuerna", "remo-invertido", "remo-barra"],
  vpull: ["dominadas", "jalon-pecho", "remo-invertido"],
  delts: ["elevaciones-laterales", "face-pull"],
  delts_rear: ["face-pull", "elevaciones-laterales"],
  biceps: ["curl-barra", "curl-mancuernas", "curl-martillo"],
  biceps_alt: ["curl-martillo", "curl-mancuernas", "curl-barra"],
  triceps: ["extension-triceps-polea", "press-frances", "extension-overhead", "fondos-banco"],
  triceps_alt: ["extension-overhead", "fondos-banco", "press-frances", "extension-triceps-polea"],
  core: ["plancha", "crunch", "pallof"],
  core_alt: ["pallof", "elevacion-piernas", "crunch", "plancha"]
};

const DAY = {
  fbA: { n: "Cuerpo completo A", s: ["squat", "hpush", "hpull", "hinge_light", "delts", "core"] },
  fbB: { n: "Cuerpo completo B", s: ["hinge", "vpush", "vpull", "single_leg", "biceps", "triceps"] },
  fbC: { n: "Cuerpo completo C", s: ["squat_alt", "hpush_alt", "hpull_alt", "glute", "delts_rear", "calves"] },
  upA: { n: "Torso A", s: ["hpush", "hpull", "vpush", "vpull", "delts", "biceps", "triceps"] },
  upB: { n: "Torso B", s: ["vpull", "hpush_alt", "hpull_alt", "vpush_alt", "delts_rear", "biceps_alt", "triceps_alt"] },
  loA: { n: "Pierna A", s: ["squat", "hinge_light", "single_leg", "knee_flex", "calves", "core"] },
  loB: { n: "Pierna B", s: ["hinge", "squat_alt", "glute", "knee_ext", "calves", "core_alt"] },
  push: { n: "Empuje", s: ["hpush", "vpush", "hpush_alt", "delts", "triceps", "triceps_alt"] },
  pull: { n: "Tirón", s: ["vpull", "hpull", "hpull_alt", "delts_rear", "biceps", "biceps_alt"] },
  legs: { n: "Pierna", s: ["squat", "hinge_light", "single_leg", "knee_flex", "calves", "core"] },
  push2: { n: "Empuje B", s: ["vpush", "hpush_alt", "hpush", "delts", "triceps_alt", "core_alt"] },
  pull2: { n: "Tirón B", s: ["hpull", "vpull", "hpull_alt", "delts_rear", "biceps_alt", "core"] },
  legs2: { n: "Pierna B", s: ["hinge", "squat_alt", "glute", "knee_ext", "calves", "core_alt"] }
};
export const SPLITS = {
  2: { n: "Cuerpo completo", days: [DAY.fbA, DAY.fbB], wd: [0, 3] },
  3: { n: "Cuerpo completo", days: [DAY.fbA, DAY.fbB, DAY.fbC], wd: [0, 2, 4] },
  4: { n: "Torso / Pierna", days: [DAY.upA, DAY.loA, DAY.upB, DAY.loB], wd: [0, 1, 3, 4] },
  5: { n: "Torso / Pierna + Empuje / Tirón / Pierna", days: [DAY.upA, DAY.loA, DAY.push, DAY.pull, DAY.legs], wd: [0, 1, 2, 4, 5] },
  6: { n: "Empuje / Tirón / Pierna ×2", days: [DAY.push, DAY.pull, DAY.legs, DAY.push2, DAY.pull2, DAY.legs2], wd: [0, 1, 2, 3, 4, 5] }
};
