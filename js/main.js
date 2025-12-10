// js/main.js (Completo)
let listaEstudiantes = [];
const DOCENTE_CLAVE = "DOCENTE2024"; // Clave simple de acceso

function onGoogleApiLoaded() {
  cargarDatosIniciales();
}

async function cargarDatosIniciales() {
  const contentDiv = document.getElementById("content");
  contentDiv.innerHTML = "<p>Obteniendo lista de estudiantes...</p>";

  // Obtener los datos (función de googleSheetsApi.js)
  listaEstudiantes = await obtenerEstudiantes();

  if (listaEstudiantes.length > 0) {
    mostrarPantallaAcceso();
  } else {
    contentDiv.innerHTML =
      "<h2>Error de Datos</h2><p>No se encontraron estudiantes o la conexión falló.</p>";
  }
}

// ----------------------------------------------------
// Lógica de Vistas
// ----------------------------------------------------

function mostrarPantallaAcceso() {
  const contentDiv = document.getElementById("content");
  contentDiv.innerHTML = `
        <h2>Selecciona tu Perfil</h2>
        <div class="button-group">
            <button onclick="mostrarAccesoDocente()">Soy Docente</button>
            <button onclick="mostrarAccesoEstudiante()">Soy Estudiante</button>
        </div>
    `;
}

function mostrarAccesoDocente() {
  const contentDiv = document.getElementById("content");
  contentDiv.innerHTML = `
        <h2>Acceso Docente</h2>
        <input type="password" id="docenteClave" placeholder="Ingresa la Clave">
        <div class="button-group">
            <button onclick="intentarLoginDocente()">Acceder</button>
            <button style="background-color: #6c757d;" onclick="mostrarPantallaAcceso()">Volver</button>
        </div>
        <p id="mensajeDocente" style="color: red;"></p>
    `;
}

function mostrarAccesoEstudiante() {
  const contentDiv = document.getElementById("content");
  contentDiv.innerHTML = `
        <h2>Acceso Estudiante</h2>
        <input type="text" id="estudianteDNI" placeholder="Ingresa tu DNI (Sin guiones)">
        <div class="button-group">
            <button onclick="intentarLoginEstudiante()">Acceder</button>
            <button style="background-color: #6c757d;" onclick="mostrarPantallaAcceso()">Volver</button>
        </div>
        <p id="mensajeEstudiante" style="color: red;"></p>
    `;
}

// ----------------------------------------------------
// Lógica de Login
// ----------------------------------------------------

async function intentarLoginDocente() {
  const claveIngresada = document.getElementById("docenteClave").value;
  const mensajeDiv = document.getElementById("mensajeDocente");

  if (claveIngresada === DOCENTE_CLAVE) {
    mensajeDiv.style.color = "blue";
    mensajeDiv.textContent = "Clave correcta. Iniciando sesión con Google...";

    // ** Iniciar Sesión de Google para Escribir **
    try {
      // Se le pedirá al Docente que elija su cuenta y dé permisos
      await gapi.auth2.getAuthInstance().signIn();

      mensajeDiv.style.color = "green";
      mensajeDiv.textContent =
        "Autenticación con Google exitosa. Cargando vista Docente...";
      mostrarVistaDocente();
    } catch (error) {
      mensajeDiv.style.color = "red";
      mensajeDiv.textContent =
        "Error: Debes iniciar sesión con una cuenta de Google para tomar asistencia.";
      console.error("Error de autenticación Google:", error);
    }
  } else {
    mensajeDiv.textContent = "Clave incorrecta. Intenta de nuevo.";
  }
}

function intentarLoginEstudiante() {
  const dniIngresado = document.getElementById("estudianteDNI").value.trim();
  const mensajeDiv = document.getElementById("mensajeEstudiante");

  // Buscar estudiante por DNI en la lista cargada
  const estudiante = listaEstudiantes.find((e) => e.DNI === dniIngresado);

  if (estudiante) {
    mensajeDiv.style.color = "green";
    mensajeDiv.textContent = `Bienvenido ${estudiante.Nombre}. Cargando tu QR...`;
    mostrarVistaEstudiante(estudiante);
  } else {
    mensajeDiv.textContent = "DNI no encontrado. Verifica que esté registrado.";
  }
}

// ----------------------------------------------------
// Vista Estudiante (Generación del QR)
// ----------------------------------------------------

function mostrarVistaEstudiante(estudiante) {
  const contentDiv = document.getElementById("content");
  contentDiv.innerHTML = `
        <h2>Hola, ${estudiante.Nombre}</h2>
        <p>Tu Código QR Personal (Estático)</p>
        <div id="qr-code-display"></div>
        <p style="font-size: 0.8em; margin-top: 10px;">Código interno: ${estudiante.CodigoQR}</p>
        <div class="button-group">
            <button onclick="mostrarReporteEstudiante('${estudiante.CodigoQR}')">Ver Reporte</button>
            <button style="background-color: #6c757d;" onclick="mostrarPantallaAcceso()">Cerrar Sesión</button>
        </div>
    `;

  // Generar el código QR
  // La librería espera el ID del div donde dibujarlo, y el texto a codificar.
  new QRCode(document.getElementById("qr-code-display"), {
    text: estudiante.CodigoQR,
    width: 200,
    height: 200,
    colorDark: "#000000",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H,
  });
}

// Las siguientes funciones se implementarán en fases posteriores
function mostrarVistaDocente() {
  document.getElementById("content").innerHTML =
    '<h2>Vista Docente</h2><p>Aquí irá la selección de curso y el escáner (Fase 3).</p><button style="background-color: #6c757d;" onclick="mostrarPantallaAcceso()">Cerrar Sesión</button>';
}

function mostrarReporteEstudiante(codigoQR) {
  document.getElementById(
    "content"
  ).innerHTML = `<h2>Reporte de Asistencia</h2><p>Reporte para el código: ${codigoQR}. (Fase 4)</p><button style="background-color: #6c757d;" onclick="mostrarPantallaAcceso()">Cerrar Sesión</button>`;
}

// js/main.js (Funciones de la Vista Docente)
let horaInicioClase = null;
let cursoSeleccionado = null;

// Obtener los cursos (simulado)
const CURSOS_FIJOS = [
  "Innovación Tecnológica",
  "Desarrollo de Proyectos Informáticos",
  "Lógica de Programación",
];

function mostrarVistaDocente() {
  const contentDiv = document.getElementById("content");
  contentDiv.innerHTML = `
        <h2>Toma de Asistencia</h2>
        <p>1. Selecciona el Curso e Inicia la Sesión.</p>
        <select id="selectCurso" style="width: 100%; padding: 10px; margin-bottom: 10px;">
            <option value="">-- Selecciona Curso --</option>
            ${CURSOS_FIJOS.map(
              (c) => `<option value="${c}">${c}</option>`
            ).join("")}
        </select>
        <button id="btnIniciarSesion" onclick="iniciarSesionAsistencia()" style="background-color: #ffc107; color: black;">
            Iniciar Sesión
        </button>
        
        <p id="sesionStatus" style="margin-top: 15px; font-weight: bold;">Sesión: Detenida</p>

        <div id="scanner-container" style="margin-top: 20px;">
            <h3>Escaneo QR</h3>
            <div id="reader" style="width: 100%;"></div>
            <p id="scannerMessage" style="color: blue;"></p>
        </div>
        
        <div class="button-group" style="margin-top: 20px;">
            <button onclick="detenerEscaneoQR()">Detener Escáner</button>
            <button onclick="mostrarPantallaAcceso()" style="background-color: #dc3545;">Cerrar Sesión</button>
        </div>
    `;
  // Reiniciar variables
  horaInicioClase = null;
  cursoSeleccionado = null;
  document.getElementById("btnIniciarSesion").disabled = false;
  document.getElementById("reader").style.display = "none";
}

function iniciarSesionAsistencia() {
  cursoSeleccionado = document.getElementById("selectCurso").value;
  const statusDiv = document.getElementById("sesionStatus");

  if (!cursoSeleccionado) {
    statusDiv.textContent = "Error: Debes seleccionar un curso.";
    statusDiv.style.color = "red";
    return;
  }

  horaInicioClase = new Date();
  document.getElementById("btnIniciarSesion").disabled = true;
  document.getElementById("selectCurso").disabled = true;
  statusDiv.style.color = "green";
  statusDiv.textContent = `Sesión Iniciada: ${cursoSeleccionado} a las ${horaInicioClase.toLocaleTimeString()}`;

  // Iniciar el escáner al iniciar la sesión
  iniciarEscaneoQR();
}

let html5QrCode = null;

function iniciarEscaneoQR() {
  document.getElementById("reader").style.display = "block";
  const config = { fps: 10, qrbox: { width: 250, height: 250 } };

  html5QrCode = new Html5Qrcode("reader");
  html5QrCode
    .start(
      { facingMode: "environment" }, // Preferir cámara trasera
      config,
      qrCodeSuccessCallback,
      qrCodeErrorCallback
    )
    .catch((err) => {
      document.getElementById(
        "scannerMessage"
      ).textContent = `Error al iniciar cámara: ${err}. Asegúrate de dar permisos.`;
      console.error("Error al iniciar cámara:", err);
    });
}

function detenerEscaneoQR() {
  if (html5QrCode) {
    html5QrCode
      .stop()
      .then((ignore) => {
        document.getElementById("scannerMessage").textContent =
          "Escáner detenido.";
        document.getElementById("reader").style.display = "none";
      })
      .catch((err) => {
        console.error("Error al detener escáner:", err);
      });
  }
}

// ----------------------------------------------------
// Lógica Central de Asistencia (P/T y Registro)
// ----------------------------------------------------

async function qrCodeSuccessCallback(decodedText, decodedResult) {
  // 1. Detener escaneo brevemente para evitar registros duplicados
  detenerEscaneoQR();

  const scannedCodigoQR = decodedText;
  const scannerMessage = document.getElementById("scannerMessage");

  if (!horaInicioClase || !cursoSeleccionado) {
    scannerMessage.textContent =
      "Error: La sesión de clase no ha sido iniciada por el docente.";
    scannerMessage.style.color = "red";
    setTimeout(iniciarEscaneoQR, 2000); // Reiniciar
    return;
  }

  const estudiante = listaEstudiantes.find(
    (e) => e.CodigoQR === scannedCodigoQR
  );

  if (!estudiante) {
    scannerMessage.textContent = `Error: QR no válido (${scannedCodigoQR}).`;
    scannerMessage.style.color = "red";
    setTimeout(iniciarEscaneoQR, 2000); // Reiniciar
    return;
  }

  const ahora = new Date();
  // Diferencia en milisegundos
  const diffMs = ahora.getTime() - horaInicioClase.getTime();
  // Umbral de 5 minutos en milisegundos
  const UMBRAL_MS = 5 * 60 * 1000;

  let estado = "P"; // Presente
  let mensaje = `Registro de ${estudiante.Nombre}: `;

  if (diffMs > UMBRAL_MS) {
    estado = "T"; // Tarde
    mensaje += `¡TARDE! (Registro: ${ahora.toLocaleTimeString()})`;
  } else {
    mensaje += `Presente (Registro: ${ahora.toLocaleTimeString()})`;
  }

  // 2. Preparar los datos para Google Sheets
  const registro = [
    ahora.toLocaleDateString("es-PE"), // Formato DD/MM/AAAA
    ahora.toLocaleTimeString("es-PE"), // Formato HH:MM:SS
    cursoSeleccionado,
    scannedCodigoQR,
    estudiante.DNI,
    estado,
  ];

  // 3. Registrar en Google Sheets
  const registroExitoso = await registrarAsistencia(registro); // Función de googleSheetsApi.js

  if (registroExitoso) {
    scannerMessage.textContent = mensaje;
    scannerMessage.style.color = "green";
  } else {
    scannerMessage.textContent =
      "¡ERROR CRÍTICO! No se pudo guardar en Google Sheets. Reintente.";
    scannerMessage.style.color = "red";
  }

  // 4. Reiniciar el escáner después de un breve retraso
  setTimeout(iniciarEscaneoQR, 3000);
}

function qrCodeErrorCallback(errorMessage) {
  // Aquí puedes manejar errores de cámara/escaneo, pero lo dejaremos simple por ahora
  // console.log(`QR Error: ${errorMessage}`);
}
