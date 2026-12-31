// En Windows, sin esto se abre una consola detrás de la ventana.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{Duration, Instant};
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
    let mut dialog = app.dialog().file().set_parent(&window).set_file_name(&name);
    if !ext.is_empty() {
        dialog = dialog.add_filter(if ext == "zip" { "Corkodex".to_string() } else { ext.to_uppercase() }, &[ext.as_str()]);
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

/// La clave del cliente de Google para escritorio. Se pone al compilar, desde los secretos de GitHub: no está en el repo.
/// Google la pide, pero no la trata como secreta en una app instalada: lo que protege la sesión es PKCE.
#[tauri::command]
fn google_secreto() -> Option<&'static str> {
    option_env!("GOOGLE_SECRETO").map(str::trim).filter(|s| !s.is_empty())
}

#[derive(serde::Serialize)]
struct Vuelta {
    vuelta: String,
    desde: String,
}

/// Cada intento de iniciar sesión corta el anterior, si quedó esperando.
static INTENTO: AtomicU64 = AtomicU64::new(0);

/// Inicia sesión en Google con el navegador de la persona: abre su página y espera la respuesta en una puerta de este equipo,
/// que se abre solo para eso, no se ve desde afuera y se cierra enseguida. Solo abre la página de cuentas de Google.
#[tauri::command]
async fn google_entrar(app: tauri::AppHandle, url: String, listo: String) -> Result<Vuelta, String> {
    let bien = url.starts_with("https://accounts.google.com/o/oauth2/v2/auth?")
        && url.len() <= 2000
        && url.chars().all(|c| c.is_ascii_graphic() && !matches!(c, '"' | '<' | '>' | '\\' | '^' | '`' | '|'));
    if !bien {
        return Err("Dirección no válida".into());
    }
    let yo = INTENTO.fetch_add(1, Ordering::SeqCst) + 1;
    let r = tauri::async_runtime::spawn_blocking(move || {
        let puerta = TcpListener::bind("127.0.0.1:0").map_err(|e| e.to_string())?;
        puerta.set_nonblocking(true).map_err(|e| e.to_string())?;
        let desde = format!("http://127.0.0.1:{}", puerta.local_addr().map_err(|e| e.to_string())?.port());
        abrir(&url.replace("VUELVE", &desde.replace(':', "%3A").replace('/', "%2F")))?;
        let tope = Instant::now() + Duration::from_secs(600);
        while Instant::now() < tope && INTENTO.load(Ordering::SeqCst) == yo {
            let Ok((s, _)) = puerta.accept() else {
                std::thread::sleep(Duration::from_millis(120));
                continue;
            };
            if let Some(p) = atender(s, &listo) {
                return Ok(Vuelta { vuelta: format!("{desde}{p}"), desde });
            }
        }
        Err("No se terminó de iniciar sesión".to_string())
    })
    .await
    .map_err(|e| e.to_string())?;
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
    r
}

/// Lee lo que pide el navegador y le contesta. Devuelve el camino solo si es la respuesta de Google (también hay pedidos de ícono).
fn atender(mut s: TcpStream, listo: &str) -> Option<String> {
    s.set_nonblocking(false).ok()?;
    s.set_read_timeout(Some(Duration::from_secs(3))).ok()?;
    let mut b = Vec::new();
    let mut t = [0u8; 2048];
    while b.len() < 16384 && !b.windows(4).any(|w| w == b"\r\n\r\n") {
        match s.read(&mut t) {
            Ok(n) if n > 0 => b.extend_from_slice(&t[..n]),
            _ => break,
        }
    }
    let p = camino(&String::from_utf8_lossy(&b));
    let texto = listo.replace('&', "&amp;").replace('<', "&lt;");
    let (estado, cuerpo) = if p.is_some() {
        ("200 OK", format!("<!doctype html><meta charset=utf-8><title>Corkodex</title><body style=\"margin:0;min-height:100vh;display:grid;place-items:center;background:#2b1a0e;color:#fbf0cf;font:600 22px Georgia,serif\"><p>{texto}</p>"))
    } else {
        ("404 Not Found", String::new())
    };
    let _ = write!(s, "HTTP/1.1 {estado}\r\nContent-Type: text/html; charset=utf-8\r\nReferrer-Policy: no-referrer\r\nCache-Control: no-store\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{cuerpo}", cuerpo.len());
    p
}

fn camino(pedido: &str) -> Option<String> {
    let p = pedido.lines().next()?.strip_prefix("GET ")?.split(' ').next()?;
    (p.starts_with("/?") && p.contains("state=")).then(|| p.to_string())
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
        .invoke_handler(tauri::generate_handler![save_file, full_screen, open_page, open_link, google_secreto, google_entrar, buscar_version, actualizar])
        .run(tauri::generate_context!())
        .expect("no se pudo abrir Corkodex");
}

#[cfg(test)]
mod tests {
    use super::{atender, camino, percent_decode};
    use std::io::{Read, Write};

    #[test]
    fn la_vuelta_de_google() {
        assert_eq!(camino("GET /?state=a&code=b HTTP/1.1\r\nHost: x").as_deref(), Some("/?state=a&code=b"));
        assert_eq!(camino("GET /favicon.ico HTTP/1.1"), None);
        assert_eq!(camino("POST /?state=a HTTP/1.1"), None);
        let puerta = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let a = puerta.local_addr().unwrap();
        let t = std::thread::spawn(move || {
            let mut s = std::net::TcpStream::connect(a).unwrap();
            s.write_all(b"GET /?state=q&code=w HTTP/1.1\r\n\r\n").unwrap();
            let mut r = String::new();
            s.read_to_string(&mut r).unwrap();
            r
        });
        assert_eq!(atender(puerta.accept().unwrap().0, "Listo <b>").as_deref(), Some("/?state=q&code=w"));
        let r = t.join().unwrap();
        assert!(r.starts_with("HTTP/1.1 200") && r.contains("Listo &lt;b>"));
    }

    #[test]
    fn nombres_con_acentos() {
        assert_eq!(percent_decode("Mi%20coraz%C3%B3n.zip").as_deref(), Some("Mi corazón.zip"));
        assert_eq!(percent_decode("%4"), None);
    }
}
