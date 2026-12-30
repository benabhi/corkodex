// En Windows, sin esto se abre una consola detrás de la ventana.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::ipc::{Channel, InvokeBody, Request};
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_updater::UpdaterExt;
use tauri_plugin_window_state::StateFlags;

/// Deshace encodeURIComponent: los encabezados solo admiten ASCII, así que el nombre viaja codificado.
fn percent_decode(v: &str) -> Option<String> {
    let mut out = Vec::with_capacity(v.len());
    let mut it = v.bytes();
    while let Some(b) = it.next() {
        if b == b'%' {
            let hi = (it.next()? as char).to_digit(16)?;
            let lo = (it.next()? as char).to_digit(16)?;
            out.push((hi * 16 + lo) as u8);
        } else {
            out.push(b);
        }
    }
    String::from_utf8(out).ok()
}

/// Guarda un archivo (la copia del corcho, una foto) donde elija la persona.
/// La ruta sale siempre del diálogo del sistema, nunca de la interfaz. Devuelve false si se cancela.
#[tauri::command]
async fn save_file(app: tauri::AppHandle, window: tauri::Window, request: Request<'_>) -> Result<bool, String> {
    let InvokeBody::Raw(bytes) = request.body() else {
        return Err("Falta el archivo".into());
    };
    let name: String = request
        .headers()
        .get("x-name")
        .and_then(|v| v.to_str().ok())
        .and_then(percent_decode)
        .unwrap_or_default()
        .chars()
        .map(|c| if c.is_alphanumeric() || " -_.()".contains(c) { c } else { '_' })
        .take(120)
        .collect();
    let name = if name.trim().is_empty() { "corcho.zip".to_string() } else { name };
    let ext = name.rsplit_once('.').map(|(_, e)| e.to_string()).unwrap_or_default();
    let mut dialog = app.dialog().file().set_parent(&window).set_title("Guardar").set_file_name(&name);
    if !ext.is_empty() {
        dialog = dialog.add_filter(if ext == "zip" { "Corcho de Corkodex" } else { "Archivo" }, &[ext.as_str()]);
    }
    let Some(path) = dialog.blocking_save_file() else {
        return Ok(false);
    };
    let mut path = path.into_path().map_err(|e| e.to_string())?;
    if path.extension().is_none() && !ext.is_empty() {
        path.set_extension(&ext);
    }
    std::fs::write(&path, bytes).map_err(|e| e.to_string())?;
    Ok(true)
}

/// Abre en el navegador una de las páginas de GitHub que usa la app: las dos para conectar y las novedades.
/// Las direcciones son fijas: la interfaz solo elige cuál.
#[tauri::command]
fn open_page(page: &str, name: Option<String>) -> Result<(), String> {
    // el nombre del repo sale del nombre del corcho: solo letras, números y guiones
    let name: String = name.unwrap_or_default().chars().filter(|c| c.is_ascii_alphanumeric() || *c == '-').take(80).collect();
    let name = if name.is_empty() { "corkodex-datos".to_string() } else { name };
    let nuevo = format!("https://github.com/new?name={name}&visibility=private&description=Mi%20corcho%20de%20Corkodex");
    let url: &str = match page {
        "repo" => &nuevo,
        "clave" => "https://github.com/settings/personal-access-tokens/new?name=Corkodex&description=Guardar%20mi%20corcho&expires_in=365&contents=write",
        "novedades" => "https://github.com/benabhi/corkodex/releases",
        _ => return Err("Página desconocida".into()),
    };
    abrir(url)
}

/// Abre en el navegador una dirección escrita en una ficha: solo páginas web, y sin nada raro adentro.
#[tauri::command]
fn open_link(url: &str) -> Result<(), String> {
    let bien = (url.starts_with("https://") || url.starts_with("http://"))
        && url.len() <= 2000
        && url.chars().all(|c| c.is_ascii_graphic() && !matches!(c, '"' | '<' | '>' | '\\' | '^' | '`' | '|'));
    if !bien {
        return Err("Dirección no válida".into());
    }
    abrir(url)
}

fn abrir(url: &str) -> Result<(), String> {
    #[cfg(windows)]
    let mut cmd = {
        let mut c = std::process::Command::new("rundll32");
        c.arg("url.dll,FileProtocolHandler");
        c
    };
    #[cfg(target_os = "macos")]
    let mut cmd = std::process::Command::new("open");
    #[cfg(all(unix, not(target_os = "macos")))]
    let mut cmd = std::process::Command::new("xdg-open");
    cmd.arg(url).spawn().map(|_| ()).map_err(|e| e.to_string())
}

/// Pantalla completa de verdad: la ventana entera, sin barra de título.
#[tauri::command]
fn full_screen(window: tauri::Window, on: bool) -> Result<(), String> {
    window.set_fullscreen(on).map_err(|e| e.to_string())
}

#[derive(serde::Serialize)]
struct Nueva {
    version: String,
    notas: String,
}

/// Pregunta si hay una versión nueva. Solo pregunta: no baja nada.
#[tauri::command]
async fn buscar_version(app: tauri::AppHandle) -> Result<Option<Nueva>, String> {
    let hay = app.updater().map_err(|e| e.to_string())?.check().await.map_err(|e| e.to_string())?;
    Ok(hay.map(|u| Nueva { version: u.version.clone(), notas: u.body.clone().unwrap_or_default() }))
}

/// Baja la versión nueva, comprueba su firma y la instala. En Windows la app se cierra y vuelve a abrirse sola.
/// Si la firma no es la de Corkodex, no se instala nada.
#[tauri::command]
async fn actualizar(app: tauri::AppHandle, avance: Channel<u8>) -> Result<(), String> {
    let u = app
        .updater()
        .map_err(|e| e.to_string())?
        .check()
        .await
        .map_err(|e| e.to_string())?
        .ok_or("No hay una versión nueva")?;
    let (mut van, mut antes) = (0u64, 0u8);
    let bytes = u
        .download(
            |n, total| {
                van += n as u64;
                let p = total.filter(|t| *t > 0).map_or(0, |t| (van * 100 / t).min(100) as u8);
                if p != antes {
                    antes = p;
                    let _ = avance.send(p);
                }
            },
            || {},
        )
        .await
        .map_err(|e| e.to_string())?;
    u.install(bytes).map_err(|e| e.to_string())?;
    app.restart()
}

fn main() {
    tauri::Builder::default()
        // una sola ventana: si ya está abierta, la trae al frente
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
        }))
        // recuerda tamaño y lugar, pero nunca vuelve a abrir en pantalla completa
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(StateFlags::all() & !StateFlags::FULLSCREEN)
                .build(),
        )
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![save_file, full_screen, open_page, open_link, buscar_version, actualizar])
        .run(tauri::generate_context!())
        .expect("no se pudo abrir Corkodex");
}

#[cfg(test)]
mod tests {
    use super::percent_decode;

    #[test]
    fn nombres_con_acentos() {
        assert_eq!(percent_decode("Mi%20coraz%C3%B3n.zip").as_deref(), Some("Mi corazón.zip"));
        assert_eq!(percent_decode("%4"), None);
    }
}
