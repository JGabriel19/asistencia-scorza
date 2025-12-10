// ** CONFIGURACIÓN DE LA API **
// IMPORTANTE: Reemplaza estos valores
const SPREADSHEET_ID = "1P_XVwvAi2JNJaH5Wsmnud6zM841jUZ38QHhSh6hQMGQ"; // Tu ID de la hoja de Google
const CLIENT_ID =
  "869704779006-3r8cobt0pjm3gg8geqb2tlrdih1o7k47.apps.googleusercontent.com"; // Tu Clave API generada en la Consola de Google Cloud

// Alcance de la API (solo lectura y escritura para Sheets)
const SCOPE = "https://www.googleapis.com/auth/spreadsheets";

/**
 * Inicializa la librería de Google e intenta autenticarse (para escribir) o cargar (para leer).
 */
function initClient() {
  gapi.client
    .init({
      apiKey: "TU_API_KEY_SOLO_LECTURA_OPCIONAL", // Mantener si quieres usarla solo para lectura pública, o dejar en blanco
      clientId: CLIENT_ID, // Usamos CLIENT_ID para la autenticación
      discoveryDocs: [
        "https://sheets.googleapis.com/$discovery/rest?version=v4",
      ],
      scope: SCOPE,
    })
    .then(
      () => {
        console.log("API de Google Sheets cargada exitosamente.");
        onGoogleApiLoaded();
      },
      (error) => {
        console.error("Error al cargar la API de Google Sheets:", error);
        document.getElementById("content").innerHTML =
          "<p>Error: No se pudo conectar a la API de Google.</p>";
      }
    );
}

// Carga la librería de Google Sheets al cargar el script
gapi.load("client:auth2", initClient);

/**
 * Función para añadir un nuevo registro de asistencia a la hoja 'Asistencia'.
 * @param {Array<string>} registroArray Los datos del registro: [Fecha, HoraRegistro, Curso, CodigoQR, DNI, Estado]
 * @returns {Promise<boolean>} True si se escribió correctamente.
 */
async function registrarAsistencia(registroArray) {
  // 1. Verificar Autenticación (se necesita que el Docente esté logueado en Google)
  if (!gapi.auth2.getAuthInstance().isSignedIn.get()) {
    alert(
      "¡Error! Debes iniciar sesión con tu cuenta de Google para registrar la asistencia."
    );
    return false;
  }

  const range = "Asistencia!A:F";
  const values = [registroArray];

  try {
    const response = await gapi.client.sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: range,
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
    console.error("Error al registrar asistencia:", err);
    return false;
  }
}
