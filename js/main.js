// ====================================================================
// VARIABLES GLOBALES Y CONFIGURACIÓN
// ====================================================================

let listaEstudiantes = [];
const DOCENTE_CLAVE = "DOCENTE2024"; // Clave simple de acceso
let horaInicioClase = null;
let cursoSeleccionado = null;
let html5QrCode = null; // Instancia del escáner QR

// Cursos fijos definidos para el sistema
const CURSOS_FIJOS = [
  "Innovación Tecnológica",
  "Desarrollo de Proyectos Informáticos",
  "Lógica de Programación",
];

// ====================================================================
// INICIALIZACIÓN DE LA APLICACIÓN
// ====================================================================

/**
 * Función que se ejecuta una vez que la API de Google Sheets está lista (llamada desde googleSheetsApi.js).
 */
function onGoogleApiLoaded() {
  console.log("Iniciando la aplicación principal...");
  cargarDatosIniciales();
}

/**
 * Carga la lista inicial de estudiantes desde Google Sheets.
 */
async function cargarDatosIniciales() {
  const contentDiv = document.getElementById("content");
  contentDiv.innerHTML = "<p>Obteniendo lista de estudiantes...</p>";

  listaEstudiantes = await obtenerEstudiantes(); // Función de googleSheetsApi.js

  if (listaEstudiantes.length > 0) {
    console.log(`Se cargaron ${listaEstudiantes.length} estudiantes.`);
    mostrarPantallaAcceso();
  } else {
    contentDiv.innerHTML =
      '<h2>Error de Datos</h2><p>No se encontraron estudiantes. Revise la hoja "Estudiantes".</p>';
  }
}

// ====================================================================
// GESTIÓN DE VISTAS Y ACCESO
// ====================================================================

function mostrarPantallaAcceso() {
  // Asegurarse de detener cualquier escaneo activo al volver al inicio
  detenerEscaneoQR(true);

  const contentDiv = document.getElementById("content");
  contentDiv.innerHTML = `
        <h2>Selecciona tu Perfil</h2>
        <div class="button-group">
            <button onclick="mostrarAccesoDocente()">Soy Docente</button>
            <button onclick="mostrarAccesoEstudiante()">Soy Estudiante</button>
        </div>
    `;
}

// --- Vista Estudiante ---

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

function intentarLoginEstudiante() {
  const dniIngresado = document.getElementById("estudianteDNI").value.trim();
  const mensajeDiv = document.getElementById("mensajeEstudiante");

  const estudiante = listaEstudiantes.find((e) => e.DNI === dniIngresado);

  if (estudiante) {
    mensajeDiv.style.color = "green";
    mensajeDiv.textContent = `Bienvenido ${estudiante.Nombre}. Cargando tu QR...`;
    mostrarVistaEstudiante(estudiante);
  } else {
    mensajeDiv.textContent = "DNI no encontrado.";
  }
}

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

  // Generar el código QR (librería qrcode.js)
  new QRCode(document.getElementById("qr-code-display"), {
    text: estudiante.CodigoQR,
    width: 200,
    height: 200,
    colorDark: "#000000",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H,
  });
}

// --- Vista Docente y Flujo de Asistencia ---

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

async function intentarLoginDocente() {
  const claveIngresada = document.getElementById("docenteClave").value;
  const mensajeDiv = document.getElementById("mensajeDocente");

  if (claveIngresada === DOCENTE_CLAVE) {
    mensajeDiv.style.color = "blue";
    mensajeDiv.textContent = "Clave correcta. Iniciando sesión con Google...";

    // ** OAuth 2.0: Pedir al Docente que inicie sesión para obtener permisos de escritura **
    try {
      await gapi.auth2.getAuthInstance().signIn();

      mensajeDiv.style.color = "green";
      mensajeDiv.textContent =
        "Autenticación exitosa. Cargando vista Docente...";
      mostrarVistaDocente();
    } catch (error) {
      mensajeDiv.style.color = "red";
      mensajeDiv.textContent =
        "Error: Debes iniciar sesión con tu cuenta de Google para tomar asistencia.";
      console.error("Error de autenticación Google:", error);
    }
  } else {
    mensajeDiv.textContent = "Clave incorrecta. Intenta de nuevo.";
  }
}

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
            <button onclick="detenerEscaneoQR(false)">Detener Escáner</button>
            <button onclick="mostrarPantallaAcceso()" style="background-color: #dc3545;">Cerrar Sesión</button>
        </div>
    `;
  // Reiniciar variables
  horaInicioClase = null;
  cursoSeleccionado = null;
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

// ====================================================================
// ESCANEO QR Y LÓGICA P/T
// ====================================================================

function iniciarEscaneoQR() {
  document.getElementById("reader").style.display = "block";
  const config = { fps: 10, qrbox: { width: 250, height: 250 } };
  const scannerMessage = document.getElementById("scannerMessage");
  scannerMessage.textContent = "Activando cámara...";

  // Inicializa el escáner (librería html5-qrcode)
  html5QrCode = new Html5Qrcode("reader");
  html5QrCode
    .start(
      { facingMode: "environment" }, // Prioriza la cámara trasera (móviles)
      config,
      qrCodeSuccessCallback,
      qrCodeErrorCallback
    )
    .catch((err) => {
      scannerMessage.textContent = `Error al iniciar cámara. Asegúrate de dar permisos.`;
      scannerMessage.style.color = "red";
      console.error("Error al iniciar cámara:", err);
    });
}

function detenerEscaneoQR(volverAlInicio = true) {
  if (html5QrCode) {
    html5QrCode
      .stop()
      .then((ignore) => {
        if (!volverAlInicio) {
          document.getElementById("scannerMessage").textContent =
            "Escáner detenido.";
          document.getElementById("reader").style.display = "none";
        }
      })
      .catch((err) => {
        console.error("Error al detener escáner:", err);
      });
    html5QrCode = null;
  }
}

async function qrCodeSuccessCallback(decodedText, decodedResult) {
  // Detener el escaneo inmediatamente para procesar el registro y evitar duplicados.
  detenerEscaneoQR(false);

  const scannedCodigoQR = decodedText;
  const scannerMessage = document.getElementById("scannerMessage");

  if (!horaInicioClase || !cursoSeleccionado) {
    scannerMessage.textContent = "Error interno: La sesión no está activa.";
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
    setTimeout(iniciarEscaneoQR, 3000); // Reiniciar
    return;
  }

  const ahora = new Date();
  const diffMs = ahora.getTime() - horaInicioClase.getTime();
  const UMBRAL_MS = 5 * 60 * 1000; // 5 minutos en milisegundos

  let estado = "P"; // Presente
  let mensaje = `✅ Registro de ${estudiante.Nombre}: `;

  if (diffMs > UMBRAL_MS) {
    estado = "T"; // Tarde
    mensaje += `¡TARDE! (${Math.ceil(diffMs / 60000)} minutos tarde)`;
    scannerMessage.style.color = "orange";
  } else {
    mensaje += `Presente a tiempo.`;
    scannerMessage.style.color = "green";
  }

  // 2. Preparar los datos para Google Sheets
  const registro = [
    ahora.toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }),
    ahora.toLocaleTimeString("es-PE"),
    cursoSeleccionado,
    scannedCodigoQR,
    estudiante.DNI,
    estado,
  ];

  // 3. Registrar en Google Sheets (función de googleSheetsApi.js)
  const registroExitoso = await registrarAsistencia(registro);

  if (registroExitoso) {
    scannerMessage.textContent = mensaje;
  } else {
    // Esto indica que el token OAuth del docente pudo haber expirado o hay un problema de escritura
    scannerMessage.textContent =
      "¡ERROR CRÍTICO! No se pudo guardar. Revise la sesión de Google.";
    scannerMessage.style.color = "red";
  }

  // 4. Reiniciar el escáner
  setTimeout(iniciarEscaneoQR, 4000);
}

function qrCodeErrorCallback(errorMessage) {
  // Ignorar la mayoría de los errores temporales del escáner para no saturar la consola.
  // console.log(`QR Error: ${errorMessage}`);
}

// ====================================================================
// FASE 4 (MARCADORES DE POSICIÓN)
// ====================================================================

function mostrarReporteEstudiante(codigoQR) {
  // Implementación en la Fase 4
  const contentDiv = document.getElementById("content");
  contentDiv.innerHTML = `<h2>Reporte de Asistencia</h2><p>Cargando reportes para el código: ${codigoQR}. (Función a desarrollar en Fase 4)</p><button style="background-color: #6c757d;" onclick="mostrarPantallaAcceso()">Cerrar Sesión</button>`;
}

// Pendiente: Implementar la función de Reporte Docente y Exportación.
