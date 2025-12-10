// ====================================================================
// CONFIGURACIÓN DE LA API DE GOOGLE SHEETS
// ====================================================================

// ** 1. ID de la Hoja de Cálculo **
// Reemplaza con el ID de tu Google Sheet (la parte entre /d/ y /edit en la URL)
const SPREADSHEET_ID = "1P_XVwvAi2JNJaH5Wsmnud6zM841jUZ38QHhSh6hQMGQ";

// ** 2. ID de Cliente OAuth 2.0 **
// Reemplaza con el ID de Cliente que generaste en Google Cloud Console para la aplicación web
// (Termina en .apps.googleusercontent.com)
const CLIENT_ID =
  "869704779006-3r8cobt0pjm3gg8geqb2tlrdih1o7k47.apps.googleusercontent.com";

// ** 3. Alcance (Scope) **
// Necesario para leer y escribir en la hoja de cálculo.
const SCOPE = "https://www.googleapis.com/auth/spreadsheets";

// ====================================================================
// INICIALIZACIÓN DE LA API Y AUTENTICACIÓN
// ====================================================================

/**
 * Inicializa la librería de Google y Autenticación OAuth 2.0.
 */
function initClient() {
  gapi.client
    .init({
      // La API Key ya no es estrictamente necesaria si se usa CLIENT_ID para autenticación
      // apiKey: 'TU_API_KEY_SOLO_LECTURA_OPCIONAL',
      clientId: CLIENT_ID,
      discoveryDocs: [
        "https://sheets.googleapis.com/$discovery/rest?version=v4",
      ],
      scope: SCOPE,
    })
    .then(
      () => {
        console.log(
          "API de Google Sheets y Módulo Auth cargados exitosamente."
        );
        // Llama a la función principal de la aplicación (en main.js)
        onGoogleApiLoaded();
      },
      (error) => {
        console.error("Error al cargar la API de Google Sheets:", error);
        document.getElementById("content").innerHTML = `
            <h2>⚠️ Error de Conexión (Código 400)</h2>
            <p>No se pudo conectar a la base de datos (Google Sheets). Causa común:</p>
            <ul>
                <li>El CLIENT_ID o SPREADSHEET_ID es incorrecto.</li>
                <li>Faltan permisos de CORS (Revisa los 'Orígenes de JavaScript autorizados' en Google Cloud Console).</li>
            </ul>
        `;
      }
    );
}

// Carga las librerías necesarias: 'client' (para Sheets) y 'auth2' (para OAuth)
gapi.load("client:auth2", initClient);

// ====================================================================
// FUNCIONES DE LECTURA (GET)
// ====================================================================

/**
 * Función para obtener todos los datos de la hoja 'Estudiantes'.
 * @returns {Promise<Array<Object>>} Una promesa que resuelve con un array de estudiantes.
 */
async function obtenerEstudiantes() {
  // Rango 'A2:C' para omitir la fila de cabecera (DNI, Nombre, CodigoQR)
  const range = "Estudiantes!A2:C";
  try {
    const response = await gapi.client.sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: range,
    });

    const rows = response.result.values;
    if (!rows || rows.length === 0) {
      return [];
    }

    // Mapear los datos de las filas a objetos
    return rows.map((row) => ({
      DNI: row[0],
      Nombre: row[1],
      CodigoQR: row[2],
    }));
  } catch (err) {
    console.error("Error al obtener datos de estudiantes:", err);
    return [];
  }
}

// ====================================================================
// FUNCIONES DE ESCRITURA (APPEND)
// ====================================================================

/**
 * Función para añadir un nuevo registro de asistencia a la hoja 'Asistencia'.
 * @param {Array<string>} registroArray Los datos del registro: [Fecha, HoraRegistro, Curso, CodigoQR, DNI, Estado]
 * @returns {Promise<boolean>} True si se escribió correctamente.
 */
async function registrarAsistencia(registroArray) {
  // 1. Verificar Autenticación (El docente debe haber iniciado sesión con Google)
  if (!gapi.auth2.getAuthInstance().isSignedIn.get()) {
    alert(
      "¡Error de Autenticación! El docente debe iniciar sesión con su cuenta de Google para registrar la asistencia."
    );
    return false;
  }

  // Escribe desde la columna A de la hoja Asistencia
  const range = "Asistencia!A:F";
  const values = [registroArray];

  try {
    const response = await gapi.client.sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: range,
      // USER_ENTERED para que GoogleSheets respete el formato de fecha/hora que enviamos
      valueInputOption: "USER_ENTERED",
      resource: {
        values: values,
      },
    });

    console.log(
      `Registro exitoso. Filas actualizadas: ${response.result.updates.updatedRows}`
    );
    return true;
  } catch (err) {
    console.error("Error al registrar asistencia en Google Sheets:", err);
    return false;
  }
}
