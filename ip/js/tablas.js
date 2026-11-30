/*!
 * tablas.js — simulador de tablas (arrays) en C++ de la guía de teoría de IP (tema 5).
 * Ejecuta paso a paso, en C++ y con índices desde 0, recorridos y búsquedas en tablas marcadas y no marcadas,
 * matrices y los métodos de ordenación (inserción directa, inserción binaria y selección directa).
 * Cada paso guarda una «foto» del estado (tabla, variables, salida, casillas comparadas y escritas), así que
 * se puede avanzar, retroceder y saltar a cualquier paso. Cada vez que se evalúa la condición de un bucle se
 * comprueba el invariante con los valores reales.
 * Marcado esperado: <section class="tool maq tb" id="tab"> con los elementos #tab-alg, #tab-datos, … (ver guia.html).
 * Requiere: assets/js/core.js (App.esc).
 */
(function () {
  "use strict";
  var root = document.getElementById("tab");
  if (!root) return;
  var esc = window.App.esc;
  var $ = function (id) { return document.getElementById(id); };
  var MF = -1;
  var LIMITE = 5000;
  var MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  var MESES_L = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  var TP = [1, 32, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];

  /* ---------- utilidades ---------- */
  function f(v) {
    if (v === null || v === undefined) return "?";
    if (typeof v === "number") return v < 0 ? "−" + String(-v) : String(v);
    return String(v);
  }
  function seg(tn, a, b) { return b < a ? tn + "[" + a + ".." + f(b) + "] (vacío)" : tn + "[" + a + ".." + b + "]"; }
  function trozo(T, a, b) { var r = []; for (var k = a; k <= b; k++) r.push(T[k]); return r; }
  function lista(arr) { return arr.length ? "{" + arr.map(f).join(", ") + "}" : "{ }"; }
  function ordenado(arr) { for (var k = 1; k < arr.length; k++) if (arr[k - 1] > arr[k]) return false; return true; }
  function copia(T) { return T.map(function (x) { return Array.isArray(x) ? x.slice() : x; }); }
  function cel(i, j) { return i + "," + j; }
  function vf(b) { return b ? "verdadero" : "falso"; }

  /* ---------- zonas (clase de cada casilla) ---------- */
  function zonaSec(s, k, m) {
    if (m.marca !== undefined && k === m.marca) return "mf";
    if (k > m.ultimo) return "basura";
    var i = s.V.i;
    if (s.fase === "enc" && k === i) return "enc";
    if (i !== undefined && k === i && s.fase !== "fin" && !s.sinAct) return "act";
    return s.visto[k] ? "hecho" : "";
  }
  function zonaMat(s, i, j) {
    var I = s.V.i, J = s.V.j;
    if (s.fase === "enc" && i === I && j === J) return "enc";
    if (i === I && j === J && s.fase !== "fin" && !s.sinAct) return "act";
    return s.visto[cel(i, j)] ? "hecho" : "";
  }

  /* ---------- leyendas ---------- */
  var LEY = {
    hecho: "ya mirado (parte izquierda)",
    act: "elemento actual t[i]",
    enc: "el que cumple lo que se busca",
    mf: "marca de fin MF = −1",
    basura: "basura: no es de la secuencia, no se mira nunca",
    cmp: "se compara en este paso",
    mod: "se escribe en este paso",
    orden: "parte ordenada",
    def: "ordenada y definitiva",
    rango: "intervalo de búsqueda [inf, sup]",
    fuera: "fuera de la tabla"
  };

  /* ---------- los algoritmos ---------- */
  var ALGS = [
    /* ===== Recorridos ===== */
    {
      id: "aprobados", grupo: "Recorrido", nombre: "Contar los aprobados · tabla marcada",
      tipo: "marcada", tn: "t", datos: "7, 4.5, 9, 5, 3, 10",
      etiqueta: "Notas (separadas por comas; decimales con punto; la marca −1 se añade sola)",
      info: "<p><b>Qué hace:</b> cuenta las notas ≥ 5 de una secuencia guardada en una tabla <b>marcada</b>: detrás del último dato está la marca de fin <code>MF = -1</code> y lo que haya después es basura.</p>" +
            "<p><b>Cómo:</b> un <code>while</code> que avanza con <code>i = i + 1</code> hasta encontrar la marca. No hace falta saber cuántos datos hay: la marca dice dónde parar.</p>" +
            "<p><b>Prueba:</b> borra todas las notas (sólo queda la marca y el <code>while</code> no da ninguna vuelta) o mete un −1 en medio (lo que vaya detrás deja de contar).</p>",
      decl: "const float MF = -1;\nfloat t[LMAX];\nint i, conta;",
      lineas: [
        "i = 0; conta = 0;",
        "while (t[i] != MF) {",
        "    if (t[i] >= 5) { conta = conta + 1; }",
        "    i = i + 1;",
        "}",
        "cout << conta;"
      ],
      vars: ["i", "conta"],
      vinfo: { i: "posición del elemento actual", conta: "aprobados contados hasta ahora" },
      ptrs: ["i"],
      invTxt: "conta = número de aprobados de la parte ya tratada t[0..i−1].",
      inv: function (s) {
        var i = s.inv.i, p = trozo(s.T, 0, i - 1), n = p.filter(function (v) { return v >= 5; }).length;
        return { ok: n === s.V.conta, t: "conta = " + s.V.conta + " y en " + seg("t", 0, i - 1) + " hay " + n + " aprobado" + (n === 1 ? "" : "s") + "." };
      },
      zona: zonaSec,
      run: function (c) {
        var T = c.T, V = c.V;
        V.i = 0; V.conta = 0;
        c.step(0, "i = 0 apunta al primer elemento (en C++ los índices empiezan en 0). conta = 0, porque todavía no se ha contado nada.");
        for (;;) {
          var i = V.i, e = T[i];
          if (e === MF) {
            c.step(1, "t[" + i + "] = −1 es la marca: t[i] != MF es falso y se sale del while.", { cmp: [i], inv: { i: i } });
            break;
          }
          c.step(1, "t[" + i + "] = " + f(e) + " no es la marca: t[i] != MF es verdadero y se entra en el while a tratar t[" + i + "].", { cmp: [i], inv: { i: i } });
          if (e >= 5) { V.conta++; c.step(2, f(e) + " >= 5 es verdadero: es un aprobado. conta = conta + 1 = " + V.conta + ".", { cmp: [i] }); }
          else c.step(2, f(e) + " >= 5 es falso: es un suspenso, conta no cambia (sigue en " + V.conta + ").", { cmp: [i] });
          V.i++;
          c.step(3, "i = i + 1 = " + V.i + ". t[" + i + "] pasa a la parte ya tratada y t[" + V.i + "] es el nuevo elemento actual.");
        }
        c.out.push(String(V.conta));
        c.step(5, "cout << conta escribe " + V.conta + ". Las casillas que hay detrás de la marca (?) no se han mirado nunca: son basura.", { fase: "fin" });
      }
    },
    {
      id: "maximo", grupo: "Recorrido", nombre: "Máximo y su posición · no marcada, for",
      tipo: "nomarcada", tn: "t", datos: "12, 7, 25, 3, 25, 18, 9",
      etiqueta: "Datos (separados por comas; lon se calcula sola)",
      info: "<p><b>Qué hace:</b> busca el mayor elemento y su posición en una tabla <b>no marcada</b>: la longitud está en <code>lon</code> y lo que hay de <code>t[lon]</code> en adelante es basura.</p>" +
            "<p><b>Cómo:</b> como se sabe cuántas vueltas hay, se usa un <code>for</code>. El primer elemento no se compara con nadie: sirve para inicializar <code>mayor</code>, y por eso el <code>for</code> empieza en 1. Hay que tratar aparte <code>lon == 0</code>, porque si no <code>t[0]</code> sería basura.</p>" +
            "<p><b>Prueba:</b> repite el máximo (con <code>&gt;</code> estricto se queda la primera posición), un solo dato o ninguno.</p>",
      decl: "float t[LMAX];\nint lon, i, pos;\nfloat mayor;",
      lineas: [
        "if (lon == 0) {",
        "    cout << \"Tabla vacía\";",
        "} else {",
        "    mayor = t[0]; pos = 0;",
        "    for (i = 1; i < lon; i = i + 1) {",
        "        if (t[i] > mayor) { mayor = t[i]; pos = i; }",
        "    }",
        "    cout << mayor << \" \" << pos;",
        "}"
      ],
      vars: ["lon", "i", "mayor", "pos"],
      vinfo: { lon: "dato: longitud de la secuencia", i: "índice del for", mayor: "mayor de t[0..i−1]", pos: "posición de mayor" },
      ptrs: ["i", "pos"],
      invTxt: "mayor = mayor elemento de t[0..i−1] y pos = la primera posición donde está.",
      inv: function (s) {
        var i = s.inv.i, p = trozo(s.T, 0, i - 1), m = Math.max.apply(null, p), ps = p.indexOf(m);
        return { ok: m === s.V.mayor && ps === s.V.pos, t: "el mayor de " + seg("t", 0, i - 1) + " = " + lista(p) + " es " + f(m) + ", en la posición " + ps + "; mayor = " + f(s.V.mayor) + " y pos = " + s.V.pos + "." };
      },
      zona: zonaSec,
      run: function (c) {
        var T = c.T, V = c.V, n = V.lon;
        if (n === 0) {
          c.step(0, "lon == 0 es verdadero: la tabla está vacía.");
          c.out.push("Tabla vacía");
          c.step(1, "Se escribe «Tabla vacía». (Sin este if, mayor = t[0] leería basura.)", { fase: "fin" });
          return;
        }
        c.step(0, "lon == 0 es falso (lon = " + n + "): se va al else.");
        V.mayor = T[0]; V.pos = 0;
        c.step(3, "t[0] = " + f(T[0]) + " no se compara con nadie: inicializa mayor = " + f(T[0]) + " y pos = 0.", { cmp: [0] });
        V.i = 1;
        if (n < 2) c.step(4, "Empieza el for: i = 1. 1 < lon (" + n + ") es falso: el for no da ninguna vuelta.", { inv: { i: 1 }, sinAct: true });
        for (var i = 1; i < n; i++) {
          V.i = i;
          c.step(4, (i === 1 ? "Empieza el for: i = 1. " : "i = i + 1 = " + i + ". ") + i + " < lon (" + n + ") es verdadero: se entra en el cuerpo.", { inv: { i: i } });
          if (T[i] > V.mayor) {
            var old = V.mayor; V.mayor = T[i]; V.pos = i;
            c.step(5, "t[" + i + "] = " + f(T[i]) + " > mayor = " + f(old) + " es verdadero: nuevo máximo. mayor = " + f(T[i]) + " y pos = " + i + ".", { cmp: [i] });
          } else c.step(5, "t[" + i + "] = " + f(T[i]) + " > mayor = " + f(V.mayor) + " es falso: no cambia nada.", { cmp: [i] });
        }
        if (n >= 2) { V.i = n; c.step(4, "i = i + 1 = " + n + ". " + n + " < lon (" + n + ") es falso: termina el for. i se queda valiendo lon.", { inv: { i: n }, fase: "fin" }); }
        c.out.push(f(V.mayor) + " " + V.pos);
        c.step(7, "Se escribe el máximo, " + f(V.mayor) + ", y su posición, " + V.pos + ".", { fase: "fin" });
      }
    },
    {
      id: "segceros", grupo: "Recorrido", nombre: "NumSegLimCeros · ejemplo de clase",
      tipo: "nomarcada", tn: "t", datos: "0, 9, 0, 0, 1, 2, 0, 0",
      etiqueta: "Datos enteros (separados por comas)",
      info: "<p><b>Qué hace:</b> el ejemplo de clase de 5.3. Un segmento limitado por ceros empieza y acaba en 0. Hay que sumar, para todos ellos, cuántos no-ceros tienen dentro, <b>mirando cada elemento una sola vez</b>. Con {0, 9, 0, 0, 1, 2, 0, 0} sale 16.</p>" +
            "<p><b>Cómo:</b> un <code>for</code> con dos variables de apoyo: <code>ceros</code> (ceros vistos) y <code>pesoNoCeros</code> (para cada no-cero visto, cuántos ceros tiene delante, sumado).</p>" +
            "<p><b>Fíjate en:</b> un 0 cierra segmentos nuevos y suma pesoNoCeros al resultado; un no-cero no cierra nada, pero aumenta pesoNoCeros en tantos como ceros tenga delante.</p>",
      decl: "int t[LMAX];\nint lon, i, ceros, pesoNoCeros, noCerosSLC;",
      lineas: [
        "noCerosSLC = 0; pesoNoCeros = 0; ceros = 0;",
        "for (i = 0; i < lon; i = i + 1) {",
        "    if (t[i] == 0) {",
        "        noCerosSLC = noCerosSLC + pesoNoCeros;",
        "        ceros = ceros + 1;",
        "    } else {",
        "        pesoNoCeros = pesoNoCeros + ceros;",
        "    }",
        "}",
        "cout << noCerosSLC;"
      ],
      vars: ["lon", "i", "ceros", "pesoNoCeros", "noCerosSLC"],
      vinfo: { lon: "dato: longitud", i: "índice del for", ceros: "ceros de t[0..i−1]", pesoNoCeros: "Σ ceros delante de cada no-cero", noCerosSLC: "el resultado para t[0..i−1]" },
      ptrs: ["i"],
      invTxt: "ceros, pesoNoCeros y noCerosSLC tienen los valores que corresponden a la parte ya tratada t[0..i−1].",
      inv: function (s) {
        var i = s.inv.i, p = trozo(s.T, 0, i - 1), z = 0, peso = 0, res = 0;
        p.forEach(function (v) { if (v === 0) { res += peso; z++; } else peso += z; });
        return { ok: z === s.V.ceros && peso === s.V.pesoNoCeros && res === s.V.noCerosSLC,
                 t: "en " + seg("t", 0, i - 1) + " hay " + z + " ceros, el peso de los no-ceros es " + peso + " y la suma pedida es " + res + ": coinciden con ceros, pesoNoCeros y noCerosSLC." };
      },
      zona: zonaSec,
      run: function (c) {
        var T = c.T, V = c.V, n = V.lon;
        V.noCerosSLC = 0; V.pesoNoCeros = 0; V.ceros = 0;
        c.step(0, "Antes de mirar nada no hay ceros, ni no-ceros, ni segmentos: todo a 0.");
        V.i = 0;
        if (n === 0) c.step(1, "Empieza el for: i = 0. 0 < lon (0) es falso: el for no da ninguna vuelta.", { inv: { i: 0 }, sinAct: true });
        for (var i = 0; i < n; i++) {
          V.i = i;
          c.step(1, (i === 0 ? "Empieza el for: i = 0. " : "i = i + 1 = " + i + ". ") + i + " < lon (" + n + ") es verdadero: se entra en el cuerpo.", { inv: { i: i } });
          if (T[i] === 0) {
            c.step(2, "t[" + i + "] == 0 es verdadero: es un cero, así que cierra un segmento nuevo con cada cero anterior (hay " + V.ceros + ").", { cmp: [i] });
            var a = V.noCerosSLC; V.noCerosSLC += V.pesoNoCeros;
            c.step(3, "Cada no-cero visto entra en tantos segmentos nuevos como ceros tiene delante: se suma pesoNoCeros. noCerosSLC = " + a + " + " + V.pesoNoCeros + " = " + V.noCerosSLC + ".", { cmp: [i] });
            V.ceros++;
            c.step(4, "Un cero más: ceros = " + V.ceros + ".", { cmp: [i] });
          } else {
            c.step(2, "t[" + i + "] = " + f(T[i]) + ", así que t[i] == 0 es falso: no cierra ningún segmento, se va al else.", { cmp: [i] });
            var b = V.pesoNoCeros; V.pesoNoCeros += V.ceros;
            c.step(6, "Este no-cero estará dentro de un segmento por cada cero que tiene delante (" + V.ceros + "): pesoNoCeros = " + b + " + " + V.ceros + " = " + V.pesoNoCeros + ".", { cmp: [i] });
          }
        }
        if (n > 0) { V.i = n; c.step(1, "i = i + 1 = " + n + ". " + n + " < lon (" + n + ") es falso: termina el for.", { inv: { i: n }, fase: "fin" }); }
        c.out.push(String(V.noCerosSLC));
        c.step(9, "Se escribe noCerosSLC = " + V.noCerosSLC + ".", { fase: "fin" });
      }
    },

    /* ===== Búsquedas ===== */
    {
      id: "suspenso", grupo: "Búsqueda", nombre: "¿Hay algún suspenso? · tabla marcada",
      tipo: "marcada", tn: "t", datos: "7, 6.5, 9, 4, 8, 3",
      etiqueta: "Notas (separadas por comas; decimales con punto; la marca −1 se añade sola)",
      info: "<p><b>Qué hace:</b> busca el primer suspenso (nota &lt; 5) en una tabla <b>marcada</b> con −1.</p>" +
            "<p><b>Cómo:</b> un <code>while</code> con dos condiciones unidas por <code>&amp;&amp;</code>: seguir mientras no sea la marca <b>y</b> no sea un suspenso. El <code>&amp;&amp;</code> no evalúa la segunda parte si la primera es falsa: con la marca ni se pregunta si es un suspenso.</p>" +
            "<p><b>Fíjate en:</b> tras el bucle se pregunta <b>por qué</b> se ha salido mirando <code>t[i]</code>. Lo que hay detrás del encontrado no se mira. <b>Prueba:</b> sin ningún suspenso, o con el suspenso el primero.</p>",
      decl: "const float MF = -1;\nfloat t[LMAX];\nint i;",
      lineas: [
        "i = 0;",
        "while ((t[i] != MF) && !(t[i] < 5)) {",
        "    i = i + 1;",
        "}",
        "if (t[i] != MF) { cout << \"Suspenso en \" << i; }",
        "else { cout << \"No hay suspensos\"; }"
      ],
      vars: ["i"],
      vinfo: { i: "posición del elemento actual" },
      ptrs: ["i"],
      invTxt: "ningún elemento de t[0..i−1] es un suspenso.",
      inv: function (s) {
        var i = s.inv.i, p = trozo(s.T, 0, i - 1), mal = p.filter(function (v) { return v < 5; });
        return { ok: mal.length === 0, t: "en " + seg("t", 0, i - 1) + " " + (p.length ? "no hay ninguna nota < 5" : "no hay nada") + "." };
      },
      zona: zonaSec,
      run: function (c) {
        var T = c.T, V = c.V;
        V.i = 0;
        c.step(0, "i = 0: se empieza por el primero.");
        for (;;) {
          var i = V.i, e = T[i];
          if (e === MF) {
            c.step(1, "t[" + i + "] es la marca: t[i] != MF es falso y se sale del while. El && ni siquiera evalúa !(t[i] < 5).", { cmp: [i], inv: { i: i } });
            break;
          }
          if (e < 5) {
            c.step(1, "t[" + i + "] = " + f(e) + " no es la marca, así que el && evalúa la segunda parte: " + f(e) + " < 5, es un suspenso. !(t[i] < 5) es falso y se sale: encontrado.", { cmp: [i], inv: { i: i } });
            break;
          }
          c.step(1, "t[" + i + "] = " + f(e) + " no es la marca y " + f(e) + " ≥ 5: no es lo que se busca. La condición es verdadera y se sigue.", { cmp: [i], inv: { i: i } });
          V.i++;
          c.step(2, "i = i + 1 = " + V.i + ".");
        }
        if (T[V.i] !== MF) {
          c.out.push("Suspenso en " + V.i);
          c.step(4, "Hay dos motivos posibles para haber salido; se mira t[i]. t[" + V.i + "] = " + f(T[V.i]) + " != MF es verdadero: se ha salido porque es un suspenso. Lo que hay detrás no se ha mirado.", { cmp: [V.i], fase: "enc" });
        } else {
          c.out.push("No hay suspensos");
          c.step(5, "Hay dos motivos posibles para haber salido; se mira t[i]. t[" + V.i + "] es la marca, así que el if es falso y se va al else: no hay ningún suspenso.", { cmp: [V.i], fase: "fin" });
        }
      }
    },
    {
      id: "buscarx", grupo: "Búsqueda", nombre: "Buscar x · no marcada",
      tipo: "nomarcada", tn: "t", datos: "14, 3, 27, 8, 19, 5, 11",
      etiqueta: "Datos (separados por comas)",
      param: { n: "x", etiqueta: "x (el valor que se busca)", def: "8" },
      info: "<p><b>Qué hace:</b> busca x en una tabla <b>no marcada</b> de longitud lon y escribe su posición.</p>" +
            "<p><b>Cómo:</b> el <code>while</code> se para <b>en</b> el último (<code>i == lon - 1</code>), no después, así que i <b>nunca se sale</b> de la tabla. Por eso, después del bucle, hay que comprobar si <code>t[i] == x</code>.</p>" +
            "<p><b>Prueba:</b> x en la última posición, x que no esté y la tabla vacía.</p>",
      decl: "int t[LMAX];\nint lon, x, i;",
      lineas: [
        "if (lon == 0) {",
        "    cout << \"No está\";",
        "} else {",
        "    i = 0;",
        "    while ((i != lon - 1) && (t[i] != x)) {",
        "        i = i + 1;",
        "    }",
        "    if (t[i] == x) { cout << \"Está en \" << i; }",
        "    else { cout << \"No está\"; }",
        "}"
      ],
      vars: ["lon", "x", "i"],
      vinfo: { lon: "dato: longitud", x: "dato: lo que se busca", i: "posición del elemento actual" },
      ptrs: ["i"],
      invTxt: "x no está en t[0..i−1].",
      inv: function (s) {
        var i = s.inv.i, p = trozo(s.T, 0, i - 1);
        return { ok: p.indexOf(s.V.x) < 0, t: f(s.V.x) + " no está en " + seg("t", 0, i - 1) + (p.length ? " = " + lista(p) : "") + "." };
      },
      zona: zonaSec,
      run: function (c) {
        var T = c.T, V = c.V, n = V.lon, x = V.x;
        if (n === 0) {
          c.step(0, "lon == 0 es verdadero: la tabla está vacía.");
          c.out.push("No está");
          c.step(1, "x no puede estar. Este if es necesario: con lon = 0, t[0] sería basura.", { fase: "fin" });
          return;
        }
        c.step(0, "lon == 0 es falso (lon = " + n + "): se va al else.");
        V.i = 0;
        c.step(3, "i = 0: se empieza por el primero.");
        for (;;) {
          var i = V.i, e = T[i];
          if (i === n - 1) {
            c.step(4, "i = " + i + " = lon − 1: es el último, así que i != lon - 1 es falso y se sale (se para en el último, sin pasarse). Si es x o no, se mira después.", { cmp: [i], inv: { i: i } });
            break;
          }
          if (e === x) {
            c.step(4, "t[" + i + "] = " + f(e) + " es x: t[i] != x es falso y se sale: encontrado.", { cmp: [i], inv: { i: i } });
            break;
          }
          c.step(4, "i = " + i + " no es el último y t[" + i + "] = " + f(e) + " != x: la condición es verdadera, se sigue buscando.", { cmp: [i], inv: { i: i } });
          V.i++;
          c.step(5, "i = i + 1 = " + V.i + ".");
        }
        if (T[V.i] === x) {
          c.out.push("Está en " + V.i);
          c.step(7, "Para saber por qué se ha salido se mira t[i]: t[" + V.i + "] == x es verdadero. Está, en la posición " + V.i + ".", { cmp: [V.i], fase: "enc" });
        } else {
          c.out.push("No está");
          c.step(8, "Para saber por qué se ha salido se mira t[i]: t[" + V.i + "] = " + f(T[V.i]) + ", así que t[i] == x es falso y era el último: x no está.", { cmp: [V.i], fase: "fin" });
        }
      }
    },
    {
      id: "fecha", grupo: "Búsqueda", nombre: "Del día del año a la fecha · ejemplo de clase",
      tipo: "fija", tn: "tp",
      param: { n: "p", etiqueta: "p (día del año, de 1 a 365)", def: "144" },
      info: "<p><b>Qué hace:</b> el ejemplo de clase de 5.3: pasa la posición p de un día del año (no bisiesto) a día/mes. La tabla <code>tp</code> está fija y guarda el día del año en que empieza cada mes: <code>tp[0] = 1</code> es el 1 de enero, <code>tp[1] = 32</code> el 1 de febrero… En C++ el mes número m está en la casilla <b>m − 1</b>.</p>" +
            "<p><b>Cómo:</b> se busca la <b>primera casilla cuyo mes empieza después de p</b>; el mes bueno es el anterior. Se empieza en i = 1 (febrero) porque enero siempre ha empezado, y el <code>while</code> se para como muy tarde en la última casilla (i = 11, diciembre).</p>" +
            "<p><b>Prueba:</b> p = 24 (24/1), p = 144 (24/5), p = 335 o 365: diciembre, se sale por i = 11.</p>",
      decl: "int tp[12] = {1, 32, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335};\nint p, i, mes, dia;",
      lineas: [
        "i = 1;",
        "while ((i != 11) && (tp[i] <= p)) {",
        "    i = i + 1;",
        "}",
        "if (tp[i] > p) { mes = i; }",
        "else { mes = 12; }",
        "dia = p - tp[mes - 1] + 1;",
        "cout << dia << \"/\" << mes;"
      ],
      vars: ["p", "i", "mes", "dia"],
      vinfo: { p: "dato: día del año", i: "casilla que se mira (mes i + 1)", mes: "resultado: número del mes (1 a 12)", dia: "resultado: el día del mes" },
      ptrs: ["i"],
      etiq: function (k) { return k + "<small>" + MESES[k] + "</small>"; },
      invTxt: "todos los meses de las casillas 0..i−1 han empezado ya el día p: tp[k] <= p para 0 ≤ k < i.",
      inv: function (s) {
        var i = s.inv.i, p = trozo(s.T, 0, i - 1), ok = p.every(function (v) { return v <= s.V.p; });
        return { ok: ok, t: "tp[0.." + (i - 1) + "] = " + lista(p) + ": todos <= p = " + s.V.p + " (de enero a " + MESES_L[i - 1] + " ya han empezado)." };
      },
      zona: function (s, k, m) { if (s.V.mes !== undefined && k === s.V.mes - 1) return "enc"; return zonaSec(s, k, m); },
      run: function (c) {
        var T = c.T, V = c.V, p = V.p;
        V.i = 1;
        c.step(0, "i = 1: se busca el primer mes que empiece después del día " + p + ". Enero (tp[0] = 1) siempre ha empezado, así que se empieza en febrero, la casilla 1.");
        for (;;) {
          var i = V.i, e = T[i];
          if (i === 11) {
            c.step(1, "i = 11 es la última casilla (diciembre): i != 11 es falso y se sale; lo demás se mira después.", { cmp: [11], inv: { i: 11 } });
            break;
          }
          if (e > p) {
            c.step(1, "tp[" + i + "] = " + e + " > p = " + p + ": " + MESES_L[i] + " empieza después del día p. tp[i] <= p es falso y se sale: encontrado.", { cmp: [i], inv: { i: i } });
            break;
          }
          c.step(1, "tp[" + i + "] = " + e + " <= p = " + p + ": " + MESES_L[i] + " ya ha empezado el día p, hay que seguir.", { cmp: [i], inv: { i: i } });
          V.i++;
          c.step(2, "i = i + 1 = " + V.i + ".");
        }
        if (T[V.i] > p) {
          V.mes = V.i;
          c.step(4, "tp[" + V.i + "] = " + T[V.i] + " > p: " + MESES_L[V.i] + " aún no ha empezado, así que el día p cae en el mes anterior, el de la casilla " + (V.i - 1) + ". Como el mes número m está en la casilla m − 1, ese mes es el número i: mes = " + V.mes + " (" + MESES_L[V.mes - 1] + ").", { cmp: [V.i] });
        } else {
          V.mes = 12;
          c.step(5, "tp[11] = 335 <= p: diciembre ya ha empezado, mes = 12.", { cmp: [11] });
        }
        V.dia = p - T[V.mes - 1] + 1;
        c.step(6, "dia = p − tp[mes − 1] + 1 = " + p + " − " + T[V.mes - 1] + " + 1 = " + V.dia + ": los días que han pasado desde el 1 de " + MESES_L[V.mes - 1] + ", contando ese.", { cmp: [V.mes - 1] });
        c.out.push(V.dia + "/" + V.mes);
        c.step(7, "Se escribe la fecha: " + V.dia + "/" + V.mes + " (" + V.dia + " de " + MESES_L[V.mes - 1] + ").", { sinAct: true });
      }
    },

    /* ===== Matrices ===== */
    {
      id: "summayores", grupo: "Matrices", nombre: "Suma de los mayores de cada fila",
      tipo: "matriz", tn: "t", datos: "3 9 1 4 / 7 2 8 5 / 6 6 -1 0",
      etiqueta: "Matriz (filas separadas por /, números por espacios)",
      info: "<p><b>Qué hace:</b> el ejemplo completo de 5.4: suma los mayores de cada fila de una matriz de nf × nc. Con la de ejemplo: 9 + 8 + 6 = 23.</p>" +
            "<p><b>Cómo:</b> dos <code>for</code> anidados. El <b>externo</b> recorre las filas y el <b>interno</b>, los elementos de la fila i. Dentro de cada fila, <code>t[i][0]</code> inicializa <code>mayor</code> y el interno empieza en j = 1.</p>" +
            "<p><b>Fíjate en:</b> hay <b>dos invariantes</b>, uno por bucle: el del externo habla de las filas 0..i−1 y el del interno, de t[i][0..j−1].</p>",
      decl: "int t[NF][NC];\nint nf, nc, i, j, mayor, sm;",
      lineas: [
        "sm = 0;",
        "for (i = 0; i < nf; i = i + 1) {",
        "    mayor = t[i][0];",
        "    for (j = 1; j < nc; j = j + 1) {",
        "        if (mayor < t[i][j]) { mayor = t[i][j]; }",
        "    }",
        "    sm = sm + mayor;",
        "}",
        "cout << sm;"
      ],
      vars: ["nf", "nc", "i", "j", "mayor", "sm"],
      vinfo: { nf: "dato: número de filas", nc: "dato: número de columnas", i: "fila (for externo)", j: "columna (for interno)", mayor: "mayor de t[i][0..j−1]", sm: "suma de los mayores de las filas 0..i−1" },
      invTxt: "externo: sm = suma de los mayores de las filas 0..i−1. Interno: mayor = mayor de t[i][0..j−1].",
      inv: function (s) {
        var t = s.T, I = s.inv.i;
        if (s.inv.j !== undefined) {
          var J = s.inv.j, p = t[I].slice(0, J), m = Math.max.apply(null, p);
          return { ok: m === s.V.mayor, t: "(interno) el mayor de t[" + I + "][0.." + (J - 1) + "] = " + lista(p) + " es " + f(m) + " = mayor." };
        }
        var sum = 0, ms = [];
        for (var r = 0; r < I; r++) { var mr = Math.max.apply(null, t[r]); ms.push(mr); sum += mr; }
        return { ok: sum === s.V.sm, t: "(externo) " + (ms.length ? "los mayores de las filas 0.." + (I - 1) + " son " + lista(ms) + " y suman " + f(sum) : "aún no se ha tratado ninguna fila: la suma es 0") + " = sm." };
      },
      run: function (c) {
        var t = c.T, V = c.V, nf = V.nf, nc = V.nc;
        V.sm = 0;
        c.step(0, "sm = 0: todavía no se ha sumado ninguna fila.");
        for (var i = 0; i < nf; i++) {
          V.i = i;
          c.step(1, (i === 0 ? "Empieza el for externo: i = 0. " : "i = i + 1 = " + i + ". ") + i + " < nf (" + nf + ") es verdadero: se trata la fila " + i + ".", { inv: { i: i }, sinAct: true });
          V.mayor = t[i][0];
          c.step(2, "mayor = t[" + i + "][0] = " + f(t[i][0]) + ". El primero de la fila no se compara con nadie.", { cmp: [cel(i, 0)], sinAct: true });
          V.j = 1;
          if (nc < 2) c.step(3, "Empieza el for interno: j = 1. 1 < nc (1) es falso: la fila sólo tiene un elemento.", { inv: { i: i, j: 1 }, sinAct: true });
          for (var j = 1; j < nc; j++) {
            V.j = j;
            c.step(3, (j === 1 ? "Empieza el for interno: j = 1. " : "j = j + 1 = " + j + ". ") + j + " < nc (" + nc + ") es verdadero.", { inv: { i: i, j: j } });
            if (V.mayor < t[i][j]) {
              var old = V.mayor; V.mayor = t[i][j];
              c.step(4, "mayor = " + f(old) + " < t[" + i + "][" + j + "] = " + f(t[i][j]) + " es verdadero: nuevo mayor de la fila. mayor = " + f(t[i][j]) + ".", { cmp: [cel(i, j)] });
            } else c.step(4, "mayor = " + f(V.mayor) + " < t[" + i + "][" + j + "] = " + f(t[i][j]) + " es falso: no cambia.", { cmp: [cel(i, j)] });
          }
          if (nc >= 2) { V.j = nc; c.step(3, "j = j + 1 = " + nc + ". " + nc + " < nc es falso: termina el for interno. mayor = " + f(V.mayor) + " es el mayor de la fila " + i + ".", { inv: { i: i, j: nc } }); }
          var a = V.sm; V.sm += V.mayor;
          c.step(6, "sm = sm + mayor = " + f(a) + " + " + f(V.mayor) + " = " + f(V.sm) + ".", { sinAct: true });
        }
        V.i = nf;
        c.step(1, "i = i + 1 = " + nf + ". " + nf + " < nf es falso: termina el for externo. Se han tratado las " + nf + " filas.", { inv: { i: nf }, fase: "fin" });
        c.out.push(f(V.sm));
        c.step(8, "Se escribe sm = " + f(V.sm) + ".", { fase: "fin" });
      }
    },
    {
      id: "filasneg", grupo: "Matrices", nombre: "Filas con algún negativo · for fuera, while dentro",
      tipo: "matriz", tn: "t", datos: "3 -2 5 1 / 4 1 7 2 / -1 0 2 6 / 6 8 3 -9",
      etiqueta: "Matriz (filas separadas por /, números por espacios)",
      info: "<p><b>Qué hace:</b> cuenta cuántas filas tienen algún número negativo (5.4).</p>" +
            "<p><b>Cómo:</b> un <code>for</code> fuera, porque hay que mirar <b>todas</b> las filas, y un <code>while</code> de búsqueda dentro, porque en cada fila basta con encontrar <b>un</b> negativo.</p>" +
            "<p><b>Fíjate en:</b> en cada fila la búsqueda se para en el primer negativo, y el resto de la fila <b>no se mira</b> (casillas en blanco).</p>",
      decl: "int t[NF][NC];\nint nf, nc, i, j, cont;",
      lineas: [
        "cont = 0;",
        "for (i = 0; i < nf; i = i + 1) {",
        "    j = 0;",
        "    while ((j != nc - 1) && !(t[i][j] < 0)) {",
        "        j = j + 1;",
        "    }",
        "    if (t[i][j] < 0) { cont = cont + 1; }",
        "}",
        "cout << cont;"
      ],
      vars: ["nf", "nc", "i", "j", "cont"],
      vinfo: { nf: "dato: número de filas", nc: "dato: número de columnas", i: "fila (for)", j: "columna (búsqueda)", cont: "filas con negativo entre 0..i−1" },
      invTxt: "externo: cont = número de filas con algún negativo entre las filas 0..i−1. Interno: no hay ningún negativo en t[i][0..j−1].",
      inv: function (s) {
        var t = s.T, I = s.inv.i;
        if (s.inv.j !== undefined) {
          var J = s.inv.j, p = t[I].slice(0, J);
          return { ok: p.every(function (v) { return v >= 0; }), t: "(interno) en " + (J ? "t[" + I + "][0.." + (J - 1) + "] = " + lista(p) : "t[" + I + "][0..−1] (vacío)") + " no hay negativos." };
        }
        var n = 0;
        for (var r = 0; r < I; r++) if (t[r].some(function (v) { return v < 0; })) n++;
        return { ok: n === s.V.cont, t: "(externo) entre las filas 0.." + (I - 1) + " hay " + n + " con algún negativo = cont." };
      },
      run: function (c) {
        var t = c.T, V = c.V, nf = V.nf, nc = V.nc;
        V.cont = 0;
        c.step(0, "cont = 0.");
        for (var i = 0; i < nf; i++) {
          V.i = i;
          c.step(1, (i === 0 ? "Empieza el for: i = 0. " : "i = i + 1 = " + i + ". ") + i + " < nf (" + nf + ") es verdadero: ¿tiene la fila " + i + " algún negativo?", { inv: { i: i }, sinAct: true });
          V.j = 0;
          c.step(2, "j = 0: empieza la búsqueda dentro de la fila " + i + ".");
          for (;;) {
            var j = V.j, e = t[i][j];
            if (j === nc - 1) {
              c.step(3, "j = " + j + " = nc − 1: último de la fila. j != nc - 1 es falso y se sale; si es negativo se mira después.", { cmp: [cel(i, j)], inv: { i: i, j: j } });
              break;
            }
            if (e < 0) {
              c.step(3, "t[" + i + "][" + j + "] = " + f(e) + " < 0: !(t[i][j] < 0) es falso y se sale. Encontrado un negativo: el resto de la fila no se mira.", { cmp: [cel(i, j)], inv: { i: i, j: j } });
              break;
            }
            c.step(3, "t[" + i + "][" + j + "] = " + f(e) + " ≥ 0 y no es el último: la condición es verdadera, se sigue buscando.", { cmp: [cel(i, j)], inv: { i: i, j: j } });
            V.j++;
            c.step(4, "j = j + 1 = " + V.j + ".");
          }
          var ej = t[i][V.j];
          if (ej < 0) {
            V.cont++;
            c.step(6, "t[" + i + "][" + V.j + "] = " + f(ej) + " < 0 es verdadero: la fila " + i + " tiene un negativo. cont = " + V.cont + ".", { cmp: [cel(i, V.j)], fase: "enc" });
          } else c.step(6, "t[" + i + "][" + V.j + "] = " + f(ej) + " < 0 es falso y era el último: la fila " + i + " no tiene ninguno, cont no cambia.", { cmp: [cel(i, V.j)] });
        }
        V.i = nf;
        c.step(1, "i = i + 1 = " + nf + ". " + nf + " < nf es falso: termina el for. Se han mirado las " + nf + " filas.", { inv: { i: nf }, fase: "fin" });
        c.out.push(String(V.cont));
        c.step(8, "Se escribe cont = " + V.cont + ".", { fase: "fin" });
      }
    },
    {
      id: "buscar2d", grupo: "Matrices", nombre: "¿Hay algún negativo? · búsqueda en toda la matriz",
      tipo: "matriz", tn: "t", datos: "4 7 2 / 9 1 5 / 3 -6 8",
      etiqueta: "Matriz (filas separadas por /, números por espacios)",
      info: "<p><b>Qué hace:</b> busca un negativo en toda la matriz, fila a fila, y escribe dónde está (como la función PosEnTabla de 5.4).</p>" +
            "<p><b>Cómo:</b> un único <code>while</code>. Avanzar es pasar a la columna siguiente o, al final de la fila, al principio de la siguiente. La última casilla es <code>(nf − 1, nc − 1)</code>: ahí se para sin pasarse.</p>" +
            "<p><b>Prueba:</b> una matriz sin negativos, o con el negativo en la última casilla.</p>",
      decl: "int t[NF][NC];\nint nf, nc, i, j;",
      lineas: [
        "i = 0; j = 0;",
        "while (!((i == nf - 1) && (j == nc - 1)) && !(t[i][j] < 0)) {",
        "    if (j < nc - 1) { j = j + 1; }",
        "    else { i = i + 1; j = 0; }",
        "}",
        "if (t[i][j] < 0) { cout << \"Negativo en \" << i << \", \" << j; }",
        "else { cout << \"No hay negativos\"; }"
      ],
      vars: ["nf", "nc", "i", "j"],
      vinfo: { nf: "dato: número de filas", nc: "dato: número de columnas", i: "fila actual", j: "columna actual" },
      invTxt: "ninguna de las casillas anteriores a t[i][j], leyendo por filas, es negativa.",
      inv: function (s) {
        var t = s.T, I = s.inv.i, J = s.inv.j, n = 0, neg = 0;
        for (var r = 0; r < s.V.nf; r++) for (var q = 0; q < s.V.nc; q++) {
          if (r < I || (r === I && q < J)) { n++; if (t[r][q] < 0) neg++; }
        }
        return { ok: neg === 0, t: "las " + n + " casillas anteriores a t[" + I + "][" + J + "] no tienen ningún negativo." };
      },
      run: function (c) {
        var t = c.T, V = c.V, nf = V.nf, nc = V.nc;
        V.i = 0; V.j = 0;
        c.step(0, "i = 0; j = 0: se empieza por la esquina de arriba a la izquierda.");
        for (;;) {
          var i = V.i, j = V.j, e = t[i][j];
          if (i === nf - 1 && j === nc - 1) {
            c.step(1, "t[" + i + "][" + j + "] es la última casilla: (i == nf - 1) && (j == nc - 1) es verdadero, su ! es falso y se sale. Si es negativa se mira después.", { cmp: [cel(i, j)], inv: { i: i, j: j } });
            break;
          }
          if (e < 0) {
            c.step(1, "t[" + i + "][" + j + "] = " + f(e) + " < 0: !(t[i][j] < 0) es falso y se sale: encontrado.", { cmp: [cel(i, j)], inv: { i: i, j: j } });
            break;
          }
          c.step(1, "t[" + i + "][" + j + "] = " + f(e) + " ≥ 0 y no es la última casilla: la condición es verdadera, se sigue.", { cmp: [cel(i, j)], inv: { i: i, j: j } });
          if (j < nc - 1) { V.j++; c.step(2, "j = " + j + " < nc − 1: se avanza dentro de la fila, j = " + V.j + "."); }
          else { V.i++; V.j = 0; c.step(3, "j = nc − 1: era el final de la fila " + i + ". Se salta a la siguiente: i = " + V.i + ", j = 0."); }
        }
        if (t[V.i][V.j] < 0) {
          c.out.push("Negativo en " + V.i + ", " + V.j);
          c.step(5, "Se mira por qué se ha salido: t[" + V.i + "][" + V.j + "] = " + f(t[V.i][V.j]) + " < 0 es verdadero. Hay un negativo, en la fila " + V.i + " y la columna " + V.j + ".", { cmp: [cel(V.i, V.j)], fase: "enc" });
        } else {
          c.out.push("No hay negativos");
          c.step(6, "Se mira por qué se ha salido: t[" + V.i + "][" + V.j + "] = " + f(t[V.i][V.j]) + " < 0 es falso y era la última casilla: no hay ningún negativo.", { cmp: [cel(V.i, V.j)], fase: "fin" });
        }
      }
    },

    /* ===== Ordenación ===== */
    {
      id: "insercion", grupo: "Ordenación", nombre: "Inserción directa",
      tipo: "orden", tn: "a", datos: "21, 15, 32, 8, 6, 30, 12, 25", contadores: true,
      etiqueta: "Datos (separados por comas)",
      info: "<p><b>Qué hace:</b> ordena de menor a mayor (5.5). En la vuelta q, <code>a[0..q−1]</code> ya está ordenado: se copia <code>a[q]</code> en <code>x</code> y se <b>inserta en su sitio</b>, desplazando una casilla a la derecha los que son mayores que él.</p>" +
            "<p><b>Fíjate en:</b> <code>j &gt;= 0</code> va primero en el <code>&amp;&amp;</code>: cuando j llega a −1 ya no se evalúa <code>x &lt; a[j]</code>, que leería <code>a[-1]</code>, fuera de la tabla. La parte ordenada <b>no es definitiva</b>: todavía puede llegar uno menor.</p>" +
            "<p><b>Prueba:</b> con la tabla ya ordenada (n − 1 comparaciones y ningún desplazamiento) o al revés (el peor caso).</p>",
      decl: "int a[N];\nint n, q, j, x;",
      lineas: [
        "for (q = 1; q < n; q = q + 1) {",
        "    x = a[q];",
        "    j = q - 1;",
        "    while ((j >= 0) && (x < a[j])) {",
        "        a[j+1] = a[j];",
        "        j = j - 1;",
        "    }",
        "    a[j+1] = x;",
        "}"
      ],
      vars: ["n", "q", "x", "j"],
      vinfo: { n: "dato: número de elementos", q: "vuelta: se inserta a[q]", x: "copia del que se inserta", j: "se compara x con a[j]" },
      ptrs: ["q", "j"],
      invTxt: "a[0..q−1] está ordenado y tiene los mismos elementos que al principio, en otro orden.",
      inv: function (s) {
        var q = s.inv.q, p = trozo(s.T, 0, q - 1);
        return { ok: ordenado(p), t: seg("a", 0, q - 1) + " = " + lista(p) + " está ordenado." };
      },
      zona: function (s, k) {
        if (s.fase === "fin") return "orden";
        var q = s.V.q;
        if (q === undefined) return "";
        if (k < q || (k === q && s.fase === "hecho")) return "orden";
        return k === q && !s.sinAct ? "act" : "";
      },
      run: function (c) {
        var a = c.T, V = c.V, n = V.n, K = c.cnt;
        V.q = 1;
        if (n < 2) c.step(0, "Empieza el for: q = 1. 1 < n (1) es falso: con un solo elemento la tabla ya está ordenada.", { inv: { q: 1 }, fase: "fin" });
        for (var q = 1; q < n; q++) {
          V.q = q;
          c.step(0, (q === 1 ? "Empieza el for: q = 1. " : "q = q + 1 = " + q + ". ") + q + " < n (" + n + ") es verdadero: hay que insertar a[" + q + "] = " + f(a[q]) + " en la parte ordenada " + seg("a", 0, q - 1) + ".", { inv: { q: q } });
          V.x = a[q];
          c.step(1, "x = a[" + q + "] = " + f(a[q]) + ": se guarda en x porque a[" + q + "] se puede machacar al desplazar.", { cmp: [q] });
          V.j = q - 1;
          c.step(2, "j = q − 1 = " + V.j + ": se compara empezando por el último de la parte ordenada.");
          for (;;) {
            var j = V.j;
            if (j < 0) {
              c.step(3, "j = −1: j >= 0 es falso y se sale. El && ya no evalúa x < a[j] (a[−1] no existe): x es el menor de todos y va en a[0].");
              break;
            }
            K.comp++;
            if (V.x < a[j]) {
              c.step(3, "j >= 0 y x = " + f(V.x) + " < a[" + j + "] = " + f(a[j]) + ": la condición es verdadera. a[" + j + "] es mayor que x, hay que moverlo a la derecha.", { cmp: [j] });
              a[j + 1] = a[j]; K.mov++;
              c.step(4, "a[" + (j + 1) + "] = a[" + j + "] = " + f(a[j]) + ": se desplaza una casilla a la derecha. Ahora " + f(a[j]) + " está repetido; el de a[" + j + "] se machacará después.", { mod: [j + 1] });
              V.j--;
              c.step(5, "j = j − 1 = " + f(V.j) + ".");
            } else {
              c.step(3, "x = " + f(V.x) + " < a[" + j + "] = " + f(a[j]) + " es falso: ya se ha encontrado el sitio de x, justo detrás de a[" + j + "].", { cmp: [j] });
              break;
            }
          }
          a[V.j + 1] = V.x; K.mov++;
          c.step(7, "a[j+1] = x: " + f(V.x) + " se coloca en a[" + (V.j + 1) + "]. Ahora a[0.." + q + "] está ordenado.", { mod: [V.j + 1], fase: "hecho" });
        }
        if (n >= 2) { V.q = n; c.step(0, "q = q + 1 = " + n + ". " + n + " < n es falso: termina el for. La tabla está ordenada.", { inv: { q: n }, fase: "fin" }); }
      }
    },
    {
      id: "binaria", grupo: "Ordenación", nombre: "Inserción binaria",
      tipo: "orden", tn: "a", datos: "21, 15, 32, 8, 6, 30, 12, 25", contadores: true,
      etiqueta: "Datos (separados por comas)",
      info: "<p><b>Qué hace:</b> como la inserción directa, pero el sitio de x se busca con una <b>búsqueda binaria</b> en la parte ordenada <code>a[0..i−1]</code>: se mira el del centro (med) y se descarta la mitad en la que no puede estar.</p>" +
            "<p><b>Fíjate en:</b> ahorra <b>comparaciones</b> pero no <b>desplazamientos</b>, así que sigue siendo del orden de n². El desplazamiento va <b>de derecha a izquierda</b> (<code>j = j - 1</code>): hacia delante, <code>a[inf+1] = a[inf]</code> machacaría el siguiente antes de moverlo. Con iguales se va a la derecha (el <code>else</code>), así que el método es estable.</p>",
      decl: "int a[N];\nint n, i, j, x, inf, sup, med;",
      lineas: [
        "for (i = 1; i < n; i = i + 1) {",
        "    x = a[i]; inf = 0; sup = i - 1;",
        "    while (inf <= sup) {",
        "        med = (inf + sup) / 2;",
        "        if (x < a[med]) { sup = med - 1; }",
        "        else { inf = med + 1; }",
        "    }",
        "    for (j = i - 1; j >= inf; j = j - 1) {",
        "        a[j+1] = a[j];",
        "    }",
        "    a[inf] = x;",
        "}"
      ],
      vars: ["n", "i", "x", "inf", "sup", "med", "j"],
      vinfo: { n: "dato: número de elementos", i: "vuelta: se inserta a[i]", x: "copia del que se inserta", inf: "límite izquierdo de la búsqueda", sup: "límite derecho de la búsqueda", med: "el del centro", j: "desplazamiento" },
      ptrs: ["i", "inf", "sup", "med", "j"],
      invTxt: "fuera: a[0..i−1] está ordenado. En la búsqueda: los de a[0..inf−1] son <= x y los de a[sup+1..i−1] son > x.",
      inv: function (s) {
        var a = s.T;
        if (s.inv.bin) {
          var I = s.V.i, iz = trozo(a, 0, s.V.inf - 1), dr = trozo(a, s.V.sup + 1, I - 1), x = s.V.x;
          var ok = iz.every(function (v) { return v <= x; }) && dr.every(function (v) { return v > x; });
          return { ok: ok, t: "los de " + seg("a", 0, s.V.inf - 1) + " son <= x = " + f(x) + " y los de " + seg("a", s.V.sup + 1, I - 1) + " son > x: el sitio de x está entre inf y sup + 1." };
        }
        var q = s.inv.q, p = trozo(a, 0, q - 1);
        return { ok: ordenado(p), t: seg("a", 0, q - 1) + " = " + lista(p) + " está ordenado." };
      },
      zona: function (s, k) {
        if (s.fase === "fin") return "orden";
        var i = s.V.i;
        if (i === undefined) return "";
        var z = (k < i || (k === i && s.fase === "hecho")) ? "orden" : (k === i && !s.sinAct) ? "act" : "";
        if (s.fase === "bus" && k >= s.V.inf && k <= s.V.sup) z += " rango";
        return z;
      },
      run: function (c) {
        var a = c.T, V = c.V, n = V.n, K = c.cnt;
        V.i = 1;
        if (n < 2) c.step(0, "Empieza el for: i = 1. 1 < n (1) es falso: con un solo elemento la tabla ya está ordenada.", { inv: { q: 1 }, fase: "fin" });
        for (var i = 1; i < n; i++) {
          V.i = i;
          c.step(0, (i === 1 ? "Empieza el for: i = 1. " : "i = i + 1 = " + i + ". ") + i + " < n (" + n + ") es verdadero: hay que insertar a[" + i + "] = " + f(a[i]) + " en la parte ordenada " + seg("a", 0, i - 1) + ".", { inv: { q: i } });
          V.x = a[i]; V.inf = 0; V.sup = i - 1;
          c.step(1, "x = a[" + i + "] = " + f(a[i]) + " (se guarda porque a[" + i + "] se va a machacar al desplazar). inf = 0 y sup = " + (i - 1) + ": el sitio de x se busca en a[0.." + (i - 1) + "].", { cmp: [i], fase: "bus" });
          for (;;) {
            if (V.inf > V.sup) {
              c.step(2, "inf <= sup es falso (inf = " + V.inf + ", sup = " + V.sup + "): ya no quedan candidatos y se sale. x va en la posición inf = " + V.inf + ".", { fase: "bus", inv: { bin: true } });
              break;
            }
            c.step(2, "inf <= sup es verdadero (" + V.inf + " <= " + V.sup + "): aún quedan candidatos en a[" + V.inf + ".." + V.sup + "].", { fase: "bus", inv: { bin: true } });
            V.med = Math.floor((V.inf + V.sup) / 2);
            c.step(3, "med = (" + V.inf + " + " + V.sup + ") / 2 = " + V.med + " (división entera): el del centro del intervalo.", { fase: "bus" });
            K.comp++;
            if (V.x < a[V.med]) {
              V.sup = V.med - 1;
              c.step(4, "x = " + f(V.x) + " < a[" + V.med + "] = " + f(a[V.med]) + " es verdadero: x va a la izquierda de med, se descarta la mitad derecha. sup = med − 1 = " + V.sup + ".", { cmp: [V.med], fase: "bus" });
            } else {
              V.inf = V.med + 1;
              c.step(5, "x = " + f(V.x) + " < a[" + V.med + "] = " + f(a[V.med]) + " es falso: x va a la derecha de med, se descarta la mitad izquierda. inf = med + 1 = " + V.inf + ".", { cmp: [V.med], fase: "bus" });
            }
          }
          V.j = i - 1;
          if (V.j < V.inf) c.step(7, "Empieza el for: j = i − 1 = " + V.j + ". " + V.j + " >= inf (" + V.inf + ") es falso: x ya está en su sitio y no hay que desplazar nada.");
          for (var j = i - 1; j >= V.inf; j--) {
            V.j = j;
            c.step(7, (j === i - 1 ? "Empieza el for: j = i − 1 = " + j + ". " : "j = j − 1 = " + j + ". ") + j + " >= inf (" + V.inf + ") es verdadero: hay que desplazar a[" + j + "].");
            a[j + 1] = a[j]; K.mov++;
            c.step(8, "a[" + (j + 1) + "] = a[" + j + "] = " + f(a[j]) + ": se desplaza una casilla a la derecha.", { mod: [j + 1] });
          }
          if (i - 1 >= V.inf) { V.j = V.inf - 1; c.step(7, "j = j − 1 = " + f(V.j) + ". " + V.j + " >= inf es falso: termina el desplazamiento; la casilla inf = " + V.inf + " queda libre para x."); }
          a[V.inf] = V.x; K.mov++;
          c.step(10, "a[inf] = x: " + f(V.x) + " se coloca en a[" + V.inf + "]. a[0.." + i + "] queda ordenado.", { mod: [V.inf], fase: "hecho" });
        }
        if (n >= 2) { V.i = n; c.step(0, "i = i + 1 = " + n + ". " + n + " < n es falso: termina el for. La tabla está ordenada.", { inv: { q: n }, fase: "fin" }); }
      }
    },
    {
      id: "seleccion", grupo: "Ordenación", nombre: "Selección directa",
      tipo: "orden", tn: "a", datos: "21, 15, 32, 8, 6, 30, 12, 25", contadores: true,
      etiqueta: "Datos (separados por comas)",
      info: "<p><b>Qué hace:</b> en la vuelta q <b>busca el menor</b> de la parte desordenada <code>a[q..n−1]</code> y lo intercambia con <code>a[q]</code> (5.5).</p>" +
            "<p><b>Fíjate en:</b> la parte izquierda es <b>definitiva</b>: son los q menores de toda la tabla, y por eso el último ya está en su sitio al acabar y el <code>for</code> llega sólo hasta <code>n − 1</code>. Hace siempre n(n − 1)/2 comparaciones, esté la tabla como esté, pero sólo un intercambio por vuelta.</p>",
      decl: "int a[N];\nint n, q, j, pos, min;",
      lineas: [
        "for (q = 0; q < n - 1; q = q + 1) {",
        "    pos = q; min = a[q];",
        "    for (j = q + 1; j < n; j = j + 1) {",
        "        if (a[j] < min) { pos = j; min = a[j]; }",
        "    }",
        "    a[pos] = a[q];",
        "    a[q] = min;",
        "}"
      ],
      vars: ["n", "q", "j", "pos", "min"],
      vinfo: { n: "dato: número de elementos", q: "vuelta: la casilla que se llena", j: "recorre a[q+1..n−1]", pos: "posición del menor visto", min: "el menor visto" },
      ptrs: ["q", "j", "pos"],
      invTxt: "fuera: a[0..q−1] está ordenado y ninguno de a[q..n−1] es menor que ellos. Dentro: min = menor de a[q..j−1], en la posición pos.",
      inv: function (s) {
        var a = s.T, q = s.inv.q, n = s.V.n;
        if (s.inv.j !== undefined) {
          var J = s.inv.j, p = trozo(a, q, J - 1), m = Math.min.apply(null, p);
          return { ok: m === s.V.min && a[s.V.pos] === s.V.min, t: "(interno) el menor de a[" + q + ".." + (J - 1) + "] = " + lista(p) + " es " + f(m) + " = min, en la posición pos = " + s.V.pos + "." };
        }
        var iz = trozo(a, 0, q - 1), dr = trozo(a, q, n - 1), mx = iz.length ? iz[iz.length - 1] : null;
        var ok = ordenado(iz) && (mx === null || dr.every(function (v) { return v >= mx; }));
        return { ok: ok, t: "(externo) " + seg("a", 0, q - 1) + " = " + lista(iz) + " está ordenado" + (iz.length && dr.length ? " y ninguno de a[" + q + ".." + (n - 1) + "] es menor que " + f(mx) : "") + "." };
      },
      zona: function (s, k) {
        if (s.fase === "fin") return "def";
        var q = s.V.q;
        if (q === undefined) return "";
        return (k < q || (k === q && s.fase === "hecho")) ? "def" : "";
      },
      run: function (c) {
        var a = c.T, V = c.V, n = V.n, K = c.cnt;
        V.q = 0;
        if (n < 2) c.step(0, "Empieza el for: q = 0. 0 < n − 1 (0) es falso: con un solo elemento la tabla ya está ordenada.", { fase: "fin" });
        for (var q = 0; q < n - 1; q++) {
          V.q = q;
          c.step(0, (q === 0 ? "Empieza el for: q = 0. " : "q = q + 1 = " + q + ". ") + q + " < n − 1 (" + (n - 1) + ") es verdadero: se busca el menor de a[" + q + ".." + (n - 1) + "] para llevarlo a la posición " + q + ".", { inv: { q: q } });
          V.pos = q; V.min = a[q];
          c.step(1, "pos = " + q + " y min = a[" + q + "] = " + f(a[q]) + ": de momento el menor es el primero de la parte desordenada.", { cmp: [q] });
          for (var j = q + 1; j < n; j++) {
            V.j = j;
            K.comp++;
            if (a[j] < V.min) {
              var old = V.min; V.pos = j; V.min = a[j];
              c.step(3, (j === q + 1 ? "j = q + 1 = " : "j = j + 1 = ") + j + " (< n). a[" + j + "] = " + f(a[j]) + " < min = " + f(old) + " es verdadero: es el menor visto hasta ahora. pos = " + j + " y min = " + f(a[j]) + ".", { cmp: [j], inv: { q: q, j: j + 1 } });
            } else c.step(3, (j === q + 1 ? "j = q + 1 = " : "j = j + 1 = ") + j + " (< n). a[" + j + "] = " + f(a[j]) + " < min = " + f(V.min) + " es falso: el menor sigue siendo " + f(V.min) + ", en la posición " + V.pos + ".", { cmp: [j], inv: { q: q, j: j + 1 } });
          }
          V.j = n;
          c.step(2, "j = j + 1 = " + n + ". " + n + " < n es falso: termina el for interno. El menor de a[" + q + ".." + (n - 1) + "] es " + f(V.min) + ", en la posición " + V.pos + ".", { inv: { q: q, j: n } });
          var vq = a[q];
          a[V.pos] = a[q]; K.mov++;
          c.step(5, V.pos === q
            ? "Intercambio (1/2): pos = q, el menor ya estaba en su sitio; a[" + q + "] = a[" + q + "] no cambia nada."
            : "Intercambio (1/2): a[" + V.pos + "] = a[" + q + "] = " + f(vq) + ": el que estaba en la casilla " + q + " va a donde estaba el menor.", { mod: [V.pos] });
          a[q] = V.min; K.mov++;
          c.step(6, "Intercambio (2/2): a[" + q + "] = min = " + f(V.min) + ". a[0.." + q + "] son ya los " + (q + 1) + " menores de la tabla, ordenados: esa parte es definitiva.", { mod: [q], fase: "hecho" });
        }
        if (n >= 2) { V.q = n - 1; c.step(0, "q = q + 1 = " + (n - 1) + ". " + (n - 1) + " < n − 1 es falso: termina el for. a[" + (n - 1) + "] = " + f(a[n - 1]) + " ya está en su sitio: es el mayor, porque todos los menores están a su izquierda.", { inv: { q: n - 1 }, fase: "fin" }); }
      }
    }
  ];
  var POR_ID = {};
  ALGS.forEach(function (a) { POR_ID[a.id] = a; });

  /* ---------- leyenda de cada tipo ---------- */
  function leyenda(alg) {
    var k;
    if (alg.tipo === "marcada") k = ["hecho", "act", "mf", "basura", "cmp"];
    else if (alg.tipo === "nomarcada") k = ["hecho", "act", "basura", "cmp"];
    else if (alg.tipo === "fija") k = ["hecho", "act", "enc", "cmp"];
    else if (alg.tipo === "matriz") k = ["hecho", "act", "cmp"];
    else if (alg.id === "insercion") k = ["orden", "act", "cmp", "mod", "fuera"];
    else if (alg.id === "binaria") k = ["orden", "act", "rango", "cmp", "mod"];
    else k = ["def", "cmp", "mod"];
    if (alg.grupo === "Búsqueda" || alg.id === "filasneg" || alg.id === "buscar2d") { if (k.indexOf("enc") < 0) k.splice(2, 0, "enc"); }
    var txt = { act: alg.tipo === "orden" ? "a[" + (alg.id === "binaria" ? "i" : "q") + "]: el que se inserta" : alg.tipo === "matriz" ? "casilla actual t[i][j]" : alg.tipo === "fija" ? "casilla actual tp[i]" : LEY.act,
                hecho: alg.tipo === "matriz" ? "ya mirada" : "ya mirado (parte izquierda)",
                enc: alg.id === "fecha" ? "el mes de la fecha" : LEY.enc,
                fuera: "j = −1: fuera de la tabla" };
    return k.map(function (z) {
      return '<span class="tb-lg"><span class="tb-cell tb-sw ' + z + '"></span>' + esc(txt[z] || LEY[z]) + "</span>";
    }).join("");
  }

  /* ---------- lectura de los datos ---------- */
  function numeros(s) {
    s = s.replace(/−/g, "-").trim();
    if (s === "") return [];
    return s.split(/[\s,;]+/).filter(Boolean).map(function (p) {
      var v = Number(p);
      if (!isFinite(v)) throw "«" + p + "» no es un número.";
      return v;
    });
  }
  function preparar(alg, txt, ptxt) {
    var V0 = {}, T, meta = { desde: 0 }, v;
    if (alg.param) {
      v = numeros(ptxt);
      if (v.length !== 1) throw "Escribe un único número en «" + alg.param.etiqueta + "».";
      V0[alg.param.n] = v[0];
    }
    if (alg.tipo === "fija") {
      if (!Number.isInteger(V0.p) || V0.p < 1 || V0.p > 365) throw "p tiene que ser un entero entre 1 y 365.";
      T = TP.slice(); meta.ultimo = 11;
      meta.cab = "int tp[12]: tp[k] es el día del año en que empieza el mes número k + 1 (tp[0] → enero, tp[11] → diciembre).";
    } else if (alg.tipo === "matriz") {
      var filas = txt.replace(/−/g, "-").split(/[\/|\n]+/).map(function (r) { return r.trim(); }).filter(Boolean).map(numeros);
      if (!filas.length) throw "Escribe al menos una fila.";
      var nc = filas[0].length;
      if (!nc) throw "Cada fila necesita al menos un número.";
      if (filas.some(function (r) { return r.length !== nc; })) throw "Todas las filas tienen que tener los mismos números (" + nc + " la primera).";
      if (filas.length > 6 || nc > 8) throw "Como mucho 6 filas y 8 columnas.";
      T = filas;
      V0.nf = filas.length; V0.nc = nc;
      meta.cab = "int t[NF][NC] con nf = " + V0.nf + " filas (0 a " + (V0.nf - 1) + ") y nc = " + V0.nc + " columnas (0 a " + (V0.nc - 1) + "). t[i][j] es la fila i, columna j.";
    } else {
      v = numeros(txt);
      if (v.length > 14) throw "Como mucho 14 datos.";
      if (alg.tipo === "marcada") {
        var corte = v.indexOf(MF);
        if (corte >= 0) v = v.slice(0, corte);
        T = v.concat([MF, null, null]);
        meta.marca = v.length; meta.ultimo = v.length;
        meta.cab = "float t[LMAX] con LMAX = " + T.length + ": " + (v.length ? "los datos están en t[0.." + (v.length - 1) + "], " : "no hay datos, ") + "la marca en t[" + meta.marca + "] y detrás hay basura." + (corte >= 0 ? " (El −1 que has escrito es la marca: lo de detrás se ha quitado.)" : "");
      } else if (alg.tipo === "nomarcada") {
        T = v.concat([null, null]);
        V0.lon = v.length; meta.ultimo = v.length - 1;
        meta.cab = "lon = " + v.length + " y LMAX = " + T.length + ": " + (v.length ? "sólo t[0.." + (v.length - 1) + "] es de la secuencia" : "la secuencia está vacía") + "; de t[" + v.length + "] en adelante hay basura.";
      } else {
        if (v.length < 1) throw "Escribe al menos un dato.";
        T = v.slice();
        V0.n = v.length; meta.ultimo = v.length - 1;
        meta.cab = "int a[N] con n = " + v.length + " datos, en a[0.." + (v.length - 1) + "].";
      }
    }
    return { T: T, V0: V0, meta: meta };
  }

  /* ---------- ejecución: una foto por paso ---------- */
  function ejecutar(alg, prep) {
    var c = { T: prep.T, V: Object.assign({}, prep.V0), out: [], cnt: alg.contadores ? { comp: 0, mov: 0 } : null, snaps: [], visto: {} };
    c.step = function (line, msg, o) {
      o = o || {};
      if (c.snaps.length >= LIMITE) throw "El algoritmo da demasiados pasos con estos datos.";
      (o.cmp || []).forEach(function (k) { c.visto[k] = true; });
      c.snaps.push({ line: line, msg: msg, T: copia(c.T), V: Object.assign({}, c.V), out: c.out.slice(),
                     cnt: c.cnt ? Object.assign({}, c.cnt) : null, cmp: o.cmp || [], mod: o.mod || [],
                     inv: o.inv || null, fase: o.fase || "", sinAct: !!o.sinAct, visto: Object.assign({}, c.visto) });
    };
    c.step(-1, "Todavía no se ha ejecutado ninguna línea. Pulsa «Paso ▸» (o la flecha → del teclado) para ejecutar la primera.");
    alg.run(c);
    return c.snaps;
  }

  /* ---------- interfaz ---------- */
  var sel = $("tab-alg"), dIn = $("tab-datos"), dWrap = $("tab-datos-wrap"), dTxt = $("tab-datos-t");
  var xIn = $("tab-x"), xWrap = $("tab-x-wrap"), xTxt = $("tab-x-t");
  var bAtras = $("tab-atras"), bPaso = $("tab-paso"), bPlay = $("tab-play"), bFin = $("tab-fin"), bReset = $("tab-reset"), bEj = $("tab-ej");
  var rango = $("tab-rango"), vel = $("tab-vel"), err = $("tab-err");
  var st = null, timer = null;

  function parar() { if (timer) { clearInterval(timer); timer = null; } }
  function cargar() {
    parar();
    var alg = POR_ID[sel.value];
    try {
      var prep = preparar(alg, dIn.value, xIn.value);
      st = { alg: alg, meta: prep.meta, snaps: ejecutar(alg, prep), k: 0 };
      err.hidden = true;
    } catch (e) {
      err.textContent = typeof e === "string" ? e : "No se ha podido ejecutar con estos datos.";
      err.hidden = false;
      if (st && st.alg !== alg) st = null;
      if (!st) { $("tab-vista").innerHTML = ""; return; }
    }
    rango.max = st.snaps.length - 1;
    draw();
  }
  function elegir() {
    var alg = POR_ID[sel.value];
    $("tab-info").innerHTML = alg.info;
    dWrap.hidden = alg.tipo === "fija";
    dTxt.textContent = alg.etiqueta || "Datos";
    dIn.value = alg.datos || "";
    xWrap.hidden = !alg.param;
    if (alg.param) { xTxt.textContent = alg.param.etiqueta; xIn.value = alg.param.def; }
    $("tab-ley").innerHTML = leyenda(alg);
    $("tab-decl").textContent = alg.decl;
    st = null;
    cargar();
  }
  function ir(k) {
    if (!st) return;
    st.k = Math.max(0, Math.min(st.snaps.length - 1, k));
    draw();
  }

  function celda1D(s, k, alg, m) {
    var fuera = k < m.desde || k >= s.T.length;
    var cls = fuera ? "fuera" : (alg.zona(s, k, m) || "");
    if (!fuera && s.cmp.indexOf(k) >= 0) cls += " cmp";
    if (!fuera && s.mod.indexOf(k) >= 0) cls += " mod";
    var val = fuera ? "" : f(s.T[k]);
    var ptr = (alg.ptrs || []).filter(function (p) { return s.V[p] === k; });
    var ix = fuera ? f(k) : (alg.etiq ? alg.etiq(k) : String(k));
    return '<div class="tb-col"><span class="tb-ix">' + ix + '</span><span class="tb-cell ' + cls + '">' + esc(val) + "</span>" +
           '<span class="tb-ptr">' + ptr.map(function (p) { return "<span>↑ " + esc(p) + "</span>"; }).join("") + "</span></div>";
  }
  function vista(s) {
    var alg = st.alg, m = st.meta, h = '<p class="tb-cab">' + esc(m.cab) + "</p>";
    if (alg.tipo === "matriz") {
      var nf = s.V.nf, nc = s.V.nc, I = s.V.i, J = s.sinAct ? undefined : s.V.j;
      h += '<table class="tb-mat fit"><thead><tr><th></th>';
      for (var j = 0; j < nc; j++) h += '<th scope="col"' + (j === J ? ' class="cur"' : "") + ">" + (j === J ? '<span class="tb-p">j ↓</span>' : "") + j + "</th>";
      h += "</tr></thead><tbody>";
      for (var i = 0; i < nf; i++) {
        h += "<tr><th scope=\"row\"" + (i === I && s.fase !== "fin" ? ' class="cur"' : "") + ">" + (i === I && s.fase !== "fin" ? '<span class="tb-p">i →</span>' : "") + i + "</th>";
        for (j = 0; j < nc; j++) {
          var key = cel(i, j), cls = zonaMat(s, i, j);
          if (s.cmp.indexOf(key) >= 0) cls += " cmp";
          h += '<td><span class="tb-cell ' + cls + '">' + esc(f(s.T[i][j])) + "</span></td>";
        }
        h += "</tr>";
      }
      return h + "</tbody></table>";
    }
    var ini = m.desde, fin = s.T.length - 1, lo = ini, hi = fin;
    (alg.ptrs || []).forEach(function (p) {
      var v = s.V[p];
      if (typeof v === "number") { if (v === ini - 1) lo = v; if (v === fin + 1) hi = v; }
    });
    h += '<div class="tb-fila">';
    for (var k = lo; k <= hi; k++) h += celda1D(s, k, alg, m);
    return h + "</div>";
  }
  function valor(v) { return v === undefined ? '<span class="tb-ind">sin valor aún</span>' : esc(f(v)); }
  function draw() {
    var s = st.snaps[st.k], prev = st.k ? st.snaps[st.k - 1] : null, alg = st.alg, N = st.snaps.length - 1, fin = st.k === N;
    $("tab-vista").innerHTML = vista(s);
    $("tab-code").innerHTML = alg.lineas.map(function (l, i) { return "<li" + (i === s.line ? ' class="cur"' : "") + ">" + esc(l) + "</li>"; }).join("");
    $("tab-vars").innerHTML = '<thead><tr><th scope="col">Variable</th><th scope="col">Valor</th><th scope="col">Qué guarda</th></tr></thead><tbody>' + alg.vars.map(function (n) {
      var chg = prev && prev.V[n] !== s.V[n];
      return "<tr" + (chg ? ' class="chg"' : "") + '><th scope="row">' + esc(n) + "</th><td>" + valor(s.V[n]) + '</td><td class="tb-vi">' + esc(alg.vinfo[n] || "") + "</td></tr>";
    }).join("") + "</tbody>";
    var cnt = $("tab-cnt");
    cnt.hidden = !s.cnt;
    if (s.cnt) cnt.innerHTML = "Comparaciones entre elementos: <b>" + s.cnt.comp + "</b> · Escrituras en la tabla: <b>" + s.cnt.mov + "</b>";
    var r = s.inv && alg.inv ? alg.inv(s) : null;
    var inv = $("tab-inv");
    inv.className = "maq-inv" + (r ? (r.ok ? " ok" : " bad") : "");
    inv.innerHTML = r
      ? "<b>Invariante " + (r.ok ? "✓ se cumple" : "✗ no se cumple") + ":</b> " + esc(r.t)
      : "<b>Invariante:</b> " + esc(alg.invTxt) + ' <span class="tb-ind">Se comprueba con los valores reales cada vez que se evalúa la condición del bucle.</span>';
    $("tab-out").textContent = s.out.length ? s.out.join(" · ") : alg.tipo === "orden" ? "No escribe nada: el resultado es la propia tabla, ordenada." : "—";
    var cab = st.k === 0 ? "Inicio" : "Paso " + st.k + " de " + N + (s.line >= 0 ? " · línea " + (s.line + 1) : "") + (fin ? " · fin" : "");
    $("tab-msg").innerHTML = '<span class="tb-n">' + esc(cab) + "</span>" + esc(s.msg);
    $("tab-npaso").textContent = st.k + " / " + N;
    rango.value = st.k;
    bAtras.disabled = st.k === 0;
    bPaso.disabled = bFin.disabled = fin;
    if (!timer) bPlay.textContent = fin ? "▶ Repetir" : "▶ Reproducir";
  }

  sel.innerHTML = ["Recorrido", "Búsqueda", "Matrices", "Ordenación"].map(function (g) {
    return '<optgroup label="' + esc(g) + '">' + ALGS.filter(function (a) { return a.grupo === g; }).map(function (a) {
      return '<option value="' + a.id + '">' + esc(a.nombre) + "</option>";
    }).join("") + "</optgroup>";
  }).join("");
  sel.addEventListener("change", elegir);
  dIn.addEventListener("input", cargar);
  xIn.addEventListener("input", cargar);
  bEj.addEventListener("click", function () { var a = POR_ID[sel.value]; dIn.value = a.datos || ""; if (a.param) xIn.value = a.param.def; cargar(); });
  bPaso.addEventListener("click", function () { parar(); if (st) ir(st.k + 1); });
  bAtras.addEventListener("click", function () { parar(); if (st) ir(st.k - 1); });
  bFin.addEventListener("click", function () { parar(); if (st) ir(st.snaps.length - 1); });
  bReset.addEventListener("click", function () { parar(); if (st) ir(0); });
  rango.addEventListener("input", function () { parar(); ir(Number(rango.value)); });
  bPlay.addEventListener("click", function () {
    if (timer) { parar(); draw(); return; }
    if (!st) return;
    if (st.k === st.snaps.length - 1) ir(0);
    bPlay.textContent = "❚❚ Pausa";
    timer = setInterval(function () {
      if (!st || st.k >= st.snaps.length - 1) { parar(); if (st) draw(); return; }
      ir(st.k + 1);
    }, Number(vel.value) || 900);
    draw();
  });
  vel.addEventListener("change", function () { if (timer) { parar(); bPlay.click(); } });
  root.addEventListener("keydown", function (e) {
    var tag = e.target.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || !st) return;
    if (e.key === "ArrowRight") { e.preventDefault(); parar(); ir(st.k + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); parar(); ir(st.k - 1); }
  });
  elegir();
})();
