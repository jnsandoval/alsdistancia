// Lista de nodos (solo adición, nunca se eliminan)
// y matriz de adyacencia cuadrada dist[i][j] (grafo no dirigido)
const nodos = [];
const matriz = [];

// Referencias al DOM
const selInicio = document.getElementById("punto-inicial");
const selFinal = document.getElementById("punto-final");
const selNuevoEnlace = document.getElementById("nuevo-enlace");
const selConOrigen = document.getElementById("con-origen");
const selConDestino = document.getElementById("con-destino");

const btnConsultar = document.getElementById("btn-consultar");
const mensajeConsulta = document.getElementById("mensaje-consulta");
const resDirecto = document.getElementById("resultado-directo");
const resIntermedio = document.getElementById("resultado-intermedio");

const listaNodos = document.getElementById("lista-nodos");
const listaConexiones = document.getElementById("lista-conexiones");

const btnToggleAgregar = document.getElementById("btn-toggle-agregar");
const panelAgregar = document.getElementById("panel-agregar");

const inputNuevoNodo = document.getElementById("nuevo-nodo");
const inputNuevaDistancia = document.getElementById("nueva-distancia");
const btnGuardarNodo = document.getElementById("btn-guardar-nodo");

const inputConDistancia = document.getElementById("con-distancia");
const btnGuardarConexion = document.getElementById("btn-guardar-conexion");
const mensajeEstado = document.getElementById("mensaje-estado");

// Valida que la distancia sea un número finito mayor a 0
function parsearDistancia(valorTexto) {
  if (typeof valorTexto !== "string" || valorTexto.trim() === "") {
    return NaN;
  }
  const numero = Number(valorTexto);
  return Number.isFinite(numero) ? numero : NaN;
}

// Expande la matriz de adyacencia al agregar un nodo
function agregarNodo(nombre) {
  const limpio = nombre.trim();
  const nuevoIndice = nodos.length;
  nodos.push(limpio);

  const nuevoTam = nodos.length;
  for (let i = 0; i < matriz.length; i++) {
    matriz[i].push(Infinity);
  }

  const nuevaFila = new Array(nuevoTam).fill(Infinity);
  nuevaFila[nuevoTam - 1] = 0;
  matriz.push(nuevaFila);

  actualizarSelectores();
  renderizarNodos();
  return nuevoIndice;
}

// Registra o actualiza una conexión bidireccional en la matriz
function guardarConexionEnMatriz(idxOrigen, idxDestino, distancia) {
  const yaExistia = matriz[idxOrigen][idxDestino] !== Infinity;
  matriz[idxOrigen][idxDestino] = distancia;
  matriz[idxDestino][idxOrigen] = distancia;
  renderizarConexiones();
  return yaExistia;
}

// 1. Agrega un nodo nuevo y lo enlaza con un nodo existente
function agregarNodoYEnlazar(nombre, idxEnlace, distanciaRaw) {
  const limpio = nombre.trim();
  if (!limpio) {
    return { ok: false, msg: "Error: ingresa el nombre del nuevo nodo." };
  }

  const duplicado = nodos.some((n) => n.toLowerCase() === limpio.toLowerCase());
  if (duplicado) {
    return { ok: false, msg: `Error: el nodo "${limpio}" ya está registrado.` };
  }

  if (nodos.length > 0) {
    if (!Number.isInteger(idxEnlace) || idxEnlace < 0 || idxEnlace >= nodos.length) {
      return { ok: false, msg: "Error: selecciona un nodo válido para enlazar." };
    }
    const distancia = parsearDistancia(distanciaRaw);
    if (Number.isNaN(distancia) || distancia <= 0) {
      return { ok: false, msg: "Error: la distancia debe ser un número mayor que 0." };
    }

    const idxNuevo = agregarNodo(limpio);
    guardarConexionEnMatriz(idxNuevo, idxEnlace, distancia);
    return {
      ok: true,
      msg: `Nodo "${limpio}" agregado y enlazado con ${nodos[idxEnlace]} (${distancia} km).`,
    };
  }

  agregarNodo(limpio);
  return { ok: true, msg: `Nodo "${limpio}" agregado.` };
}

// 2. Registra o actualiza una conexión entre dos nodos existentes
function agregarConexionExistente(idxOrigen, idxDestino, distanciaRaw) {
  if (
    !Number.isInteger(idxOrigen) ||
    !Number.isInteger(idxDestino) ||
    idxOrigen < 0 ||
    idxDestino < 0 ||
    idxOrigen >= nodos.length ||
    idxDestino >= nodos.length
  ) {
    return { ok: false, msg: "Error: selecciona dos nodos válidos." };
  }
  if (idxOrigen === idxDestino) {
    return { ok: false, msg: "Error: el origen y el destino deben ser diferentes." };
  }

  const distancia = parsearDistancia(distanciaRaw);
  if (Number.isNaN(distancia) || distancia <= 0) {
    return { ok: false, msg: "Error: la distancia debe ser un número mayor que 0." };
  }

  const actualizada = guardarConexionEnMatriz(idxOrigen, idxDestino, distancia);
  const verbo = actualizada ? "actualizada" : "guardada";
  return {
    ok: true,
    msg: `Conexión ${verbo}: ${nodos[idxOrigen]} ↔ ${nodos[idxDestino]} = ${distancia} km.`,
  };
}

// Dijkstra ignorando la arista directa origen-destino para obtener la mejor ruta con nodo(s) intermedio(s)
function calcularMejorRutaConIntermedios(origen, destino) {
  const n = nodos.length;
  const dist = new Array(n).fill(Infinity);
  const visitado = new Array(n).fill(false);
  const previo = new Array(n).fill(-1);

  dist[origen] = 0;

  for (let paso = 0; paso < n; paso++) {
    let u = -1;
    let min = Infinity;

    for (let i = 0; i < n; i++) {
      if (!visitado[i] && dist[i] < min) {
        min = dist[i];
        u = i;
      }
    }

    if (u === -1 || u === destino) break;
    visitado[u] = true;

    for (let v = 0; v < n; v++) {
      // Omitir el salto directo para evaluar únicamente rutas intermedias
      if ((u === origen && v === destino) || (u === destino && v === origen)) {
        continue;
      }
      const peso = matriz[u][v];
      if (!visitado[v] && peso !== Infinity && dist[u] + peso < dist[v]) {
        dist[v] = dist[u] + peso;
        previo[v] = u;
      }
    }
  }

  if (dist[destino] === Infinity) return null;

  const camino = [];
  for (let actual = destino; actual !== -1; actual = previo[actual]) {
    camino.unshift(nodos[actual]);
  }
  return { camino, distancia: dist[destino] };
}

function pintarResultadoBox(elemento, texto, claseExtra, esMejor) {
  elemento.className = "result-box";
  if (claseExtra) elemento.classList.add(claseExtra);
  elemento.innerHTML = "";

  const spanTexto = document.createElement("span");
  spanTexto.textContent = texto;
  elemento.appendChild(spanTexto);

  if (esMejor) {
    const tag = document.createElement("span");
    tag.className = "mejor-tag";
    tag.textContent = "Mejor ruta";
    elemento.appendChild(tag);
  }
}

function actualizarSelectores() {
  const selectores = [selInicio, selFinal, selNuevoEnlace, selConOrigen, selConDestino];
  selectores.forEach((select) => {
    const valorPrevio = select.value;
    select.innerHTML = "";
    nodos.forEach((nombre, index) => {
      const option = document.createElement("option");
      option.value = index;
      option.textContent = nombre;
      select.appendChild(option);
    });
    if (valorPrevio !== "" && Number(valorPrevio) < nodos.length) {
      select.value = valorPrevio;
    }
  });
}

function renderizarNodos() {
  listaNodos.innerHTML = "";
  nodos.forEach((nombre) => {
    const chip = document.createElement("span");
    chip.className = "nodo-chip";
    chip.textContent = nombre;
    listaNodos.appendChild(chip);
  });
}

function renderizarConexiones() {
  listaConexiones.innerHTML = "";
  let hay = false;

  for (let i = 0; i < nodos.length; i++) {
    for (let j = i + 1; j < nodos.length; j++) {
      const dist = matriz[i][j];
      if (dist !== Infinity) {
        hay = true;
        const li = document.createElement("li");
        const tramo = document.createElement("span");
        tramo.textContent = `${nodos[i]} ↔ ${nodos[j]}`;
        const km = document.createElement("strong");
        km.textContent = `${dist} km`;
        li.appendChild(tramo);
        li.appendChild(km);
        listaConexiones.appendChild(li);
      }
    }
  }

  if (!hay) {
    const vacio = document.createElement("li");
    vacio.className = "vacio";
    vacio.textContent = "No hay conexiones registradas.";
    listaConexiones.appendChild(vacio);
  }
}

function mostrarMensaje(elemento, texto, esOk) {
  elemento.textContent = texto;
  elemento.className = `mensaje-estado ${esOk ? "ok" : "error"}`;
}

// Eventos
btnConsultar.addEventListener("click", () => {
  if (nodos.length < 2) {
    mostrarMensaje(mensajeConsulta, "Error: registra al menos 2 nodos para consultar.", false);
    return;
  }

  const origen = Number(selInicio.value);
  const destino = Number(selFinal.value);

  if (origen === destino) {
    mostrarMensaje(
      mensajeConsulta,
      `Aviso: seleccionaste el mismo nodo (${nodos[origen]}).`,
      false
    );
    pintarResultadoBox(resDirecto, "0 km", "", false);
    pintarResultadoBox(resIntermedio, "—", "", false);
    return;
  }

  mensajeConsulta.textContent = "";

  const distDirecta = matriz[origen][destino];
  const hayDirecta = distDirecta !== Infinity;
  const intermedia = calcularMejorRutaConIntermedios(origen, destino);

  // Determinar menor distancia para resaltar la mejor ruta
  const candidatos = [];
  if (hayDirecta) candidatos.push(distDirecta);
  if (intermedia) candidatos.push(intermedia.distancia);
  const menor = candidatos.length > 0 ? Math.min(...candidatos) : null;

  if (hayDirecta) {
    const gana = distDirecta === menor;
    pintarResultadoBox(
      resDirecto,
      `${nodos[origen]} → ${nodos[destino]} = ${distDirecta} km`,
      gana ? "es-mejor" : "",
      gana
    );
  } else {
    pintarResultadoBox(resDirecto, "No existe conexión directa", "no-existe", false);
  }

  if (intermedia) {
    const gana = intermedia.distancia === menor;
    pintarResultadoBox(
      resIntermedio,
      `${intermedia.camino.join(" → ")} = ${intermedia.distancia} km`,
      gana ? "es-mejor" : "",
      gana
    );
  } else {
    pintarResultadoBox(resIntermedio, "No existe ruta con nodos intermedios", "no-existe", false);
  }
});

btnToggleAgregar.addEventListener("click", () => {
  const oculto = panelAgregar.classList.toggle("hidden");
  btnToggleAgregar.setAttribute("aria-expanded", String(!oculto));
  mensajeEstado.textContent = "";
});

btnGuardarNodo.addEventListener("click", () => {
  const res = agregarNodoYEnlazar(
    inputNuevoNodo.value,
    Number(selNuevoEnlace.value),
    inputNuevaDistancia.value
  );
  mostrarMensaje(mensajeEstado, res.msg, res.ok);
  if (res.ok) {
    inputNuevoNodo.value = "";
    inputNuevaDistancia.value = "";
  }
});

btnGuardarConexion.addEventListener("click", () => {
  const res = agregarConexionExistente(
    Number(selConOrigen.value),
    Number(selConDestino.value),
    inputConDistancia.value
  );
  mostrarMensaje(mensajeEstado, res.msg, res.ok);
  if (res.ok) {
    inputConDistancia.value = "";
  }
});

// Carga del grafo de validación (nodos A–J y 15 conexiones)
function cargarDatosIniciales() {
  const nodosIniciales = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
  nodosIniciales.forEach((nombre) => agregarNodo(nombre));

  // Índices: A=0, B=1, C=2, D=3, E=4, F=5, G=6, H=7, I=8, J=9
  const conexionesIniciales = [
    [0, 1, 10], // A ↔ B = 10 km
    [0, 2, 15], // A ↔ C = 15 km
    [1, 3, 12], // B ↔ D = 12 km
    [1, 4, 5],  // B ↔ E = 5 km
    [2, 4, 5],  // C ↔ E = 5 km
    [2, 5, 20], // C ↔ F = 20 km
    [3, 4, 8],  // D ↔ E = 8 km
    [3, 6, 12], // D ↔ G = 12 km
    [4, 7, 10], // E ↔ H = 10 km
    [5, 7, 7],  // F ↔ H = 7 km
    [5, 8, 10], // F ↔ I = 10 km
    [6, 7, 5],  // G ↔ H = 5 km
    [6, 9, 18], // G ↔ J = 18 km
    [7, 9, 12], // H ↔ J = 12 km
    [8, 9, 8],  // I ↔ J = 8 km
  ];

  conexionesIniciales.forEach(([origen, destino, distancia]) => {
    guardarConexionEnMatriz(origen, destino, distancia);
  });

  selInicio.value = "0";      // A
  selFinal.value = "9";       // J
  selNuevoEnlace.value = "0"; // A
  selConOrigen.value = "0";   // A
  selConDestino.value = "1";  // B
}

cargarDatosIniciales();