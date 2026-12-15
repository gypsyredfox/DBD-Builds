#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{Emitter, Manager};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};

/// Build mostrada na mini janela (JSON preparado pela janela principal).
struct MiniState(Mutex<String>);

/* ───────────── IA local de texto (opcional): llama.cpp ao lado do programa ─────────────
   Nada vem dentro do EXE. Se o usuário ligar a opção, baixa o llama-server (GitHub, ggml-org/llama.cpp)
   e um modelo pequeno (Qwen2.5 1.5B, ~1,1 GB) para a pasta de dados do programa, e roda em 127.0.0.1.
   Ele só reescreve em texto corrido o que o motor da IA já calculou. */
struct LlmState(Mutex<Option<std::process::Child>>);
const LLM_PORT: u16 = 8765;
const LLM_MODEL_URL: &str = "https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf";

fn llm_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let d = app.path().app_data_dir().map_err(|e| e.to_string())?.join("ia-local");
    fs::create_dir_all(&d).map_err(|e| e.to_string())?;
    Ok(d)
}
fn llm_server_exe(dir: &PathBuf) -> Option<PathBuf> {
    fn walk(p: &PathBuf, depth: u32) -> Option<PathBuf> {
        let rd = fs::read_dir(p).ok()?;
        for e in rd.flatten() {
            let q = e.path();
            if q.is_file() && q.file_name().map(|n| n.eq_ignore_ascii_case("llama-server.exe")).unwrap_or(false) { return Some(q); }
            if q.is_dir() && depth < 3 { if let Some(f) = walk(&q, depth + 1) { return Some(f); } }
        }
        None
    }
    walk(&dir.join("bin"), 0)
}
fn download_to(app: &tauri::AppHandle, url: &str, dst: &PathBuf, stage: &str) -> Result<(), String> {
    use std::io::{Read, Write};
    let agent = ureq::AgentBuilder::new().timeout_connect(std::time::Duration::from_secs(30)).build();
    let resp = agent.get(url).set("User-Agent", "DBDBuilds").call().map_err(|e| format!("download falhou: {e}"))?;
    let total: u64 = resp.header("Content-Length").and_then(|v| v.parse().ok()).unwrap_or(0);
    let tmp = dst.with_extension("part");
    let mut out = fs::File::create(&tmp).map_err(|e| e.to_string())?;
    let mut rd = resp.into_reader();
    let mut buf = vec![0u8; 1 << 16];
    let (mut done, mut last) = (0u64, 0u64);
    loop {
        let n = rd.read(&mut buf).map_err(|e| e.to_string())?;
        if n == 0 { break; }
        out.write_all(&buf[..n]).map_err(|e| e.to_string())?;
        done += n as u64;
        if done - last > 4 << 20 { last = done; let _ = app.emit("llm-progress", serde_json::json!({ "stage": stage, "done": done, "total": total })); }
    }
    drop(out);
    if total > 0 && done < total { return Err("download incompleto".into()); }
    fs::rename(&tmp, dst).map_err(|e| e.to_string())
}

#[tauri::command]
fn llm_status(app: tauri::AppHandle, state: tauri::State<LlmState>) -> Result<serde_json::Value, String> {
    let d = llm_dir(&app)?;
    let running = state.0.lock().map(|mut c| match c.as_mut() { Some(ch) => ch.try_wait().ok().flatten().is_none(), None => false }).unwrap_or(false);
    Ok(serde_json::json!({ "server": llm_server_exe(&d).is_some(), "model": d.join("model.gguf").exists(), "running": running, "dir": d.to_string_lossy() }))
}

#[tauri::command]
async fn llm_install(app: tauri::AppHandle) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || -> Result<(), String> {
        let d = llm_dir(&app)?;
        if llm_server_exe(&d).is_none() {
            let agent = ureq::AgentBuilder::new().timeout(std::time::Duration::from_secs(60)).build();
            let rel: serde_json::Value = agent.get("https://api.github.com/repos/ggml-org/llama.cpp/releases?per_page=10").set("User-Agent", "DBDBuilds")
                .call().map_err(|e| format!("não achei o llama.cpp: {e}"))?.into_string().map_err(|e| e.to_string()).and_then(|t| serde_json::from_str(&t).map_err(|e| e.to_string()))?;
            let mut url: Option<String> = None;
            for r in rel.as_array().cloned().unwrap_or_default() {
                for a in r["assets"].as_array().cloned().unwrap_or_default() {
                    let n = a["name"].as_str().unwrap_or("");
                    if n.starts_with("llama-b") && n.ends_with("-bin-win-cpu-x64.zip") { url = a["browser_download_url"].as_str().map(String::from); break; }
                }
                if url.is_some() { break; }
            }
            let url: String = url.ok_or_else(|| "não achei a versão do llama.cpp para Windows".to_string())?;
            let zip = d.join("llama.zip");
            download_to(&app, &url, &zip, "programa")?;
            let bin = d.join("bin");
            let _ = fs::create_dir_all(&bin);
            let mut cmd = std::process::Command::new("tar");
            cmd.args(["-xf", &zip.to_string_lossy(), "-C", &bin.to_string_lossy()]);
            #[cfg(windows)]
            { use std::os::windows::process::CommandExt; cmd.creation_flags(0x08000000); }
            let st = cmd.status().map_err(|e| format!("não consegui extrair: {e}"))?;
            if !st.success() { return Err("não consegui extrair o llama.cpp".into()); }
            let _ = fs::remove_file(&zip);
        }
        let model = d.join("model.gguf");
        if !model.exists() { download_to(&app, LLM_MODEL_URL, &model, "modelo")?; }
        let _ = app.emit("llm-progress", serde_json::json!({ "stage": "pronto", "done": 1, "total": 1 }));
        Ok(())
    }).await.map_err(|e| e.to_string())?
}

#[tauri::command]
fn llm_start(app: tauri::AppHandle, state: tauri::State<LlmState>) -> Result<(), String> {
    let d = llm_dir(&app)?;
    let exe = llm_server_exe(&d).ok_or("a IA local não está instalada")?;
    let mut g = state.0.lock().map_err(|e| e.to_string())?;
    if let Some(ch) = g.as_mut() { if ch.try_wait().ok().flatten().is_none() { return Ok(()); } }
    let threads = std::thread::available_parallelism().map(|n| (n.get() / 2).max(2)).unwrap_or(4);
    let mut cmd = std::process::Command::new(exe);
    cmd.args(["-m", &d.join("model.gguf").to_string_lossy(), "--host", "127.0.0.1", "--port", &LLM_PORT.to_string(), "-c", "4096", "-t", &threads.to_string()]);
    #[cfg(windows)]
    { use std::os::windows::process::CommandExt; cmd.creation_flags(0x08000000); }
    *g = Some(cmd.spawn().map_err(|e| format!("não consegui iniciar a IA local: {e}"))?);
    Ok(())
}

#[tauri::command]
fn llm_stop(state: tauri::State<LlmState>) -> Result<(), String> {
    if let Some(mut ch) = state.0.lock().map_err(|e| e.to_string())?.take() { let _ = ch.kill(); }
    Ok(())
}

#[tauri::command]
async fn llm_chat(body: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || -> Result<String, String> {
        let agent = ureq::AgentBuilder::new().timeout(std::time::Duration::from_secs(180)).build();
        let r = agent.post(&format!("http://127.0.0.1:{LLM_PORT}/v1/chat/completions")).set("Content-Type", "application/json")
            .send_string(&body).map_err(|e| format!("a IA local não respondeu: {e}"))?;
        r.into_string().map_err(|e| e.to_string())
    }).await.map_err(|e| e.to_string())?
}

/// Onde ficam os perfis salvos. DBDB_DATA_DIR troca o local (testes isolados).
fn data_file(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = match std::env::var("DBDB_DATA_DIR") {
        Ok(d) => PathBuf::from(d),
        Err(_) => app.path().app_data_dir().map_err(|e| e.to_string())?,
    };
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("perfis.json"))
}

#[tauri::command]
fn load_data(app: tauri::AppHandle) -> Result<String, String> {
    let f = data_file(&app)?;
    if !f.exists() {
        return Ok(String::new());
    }
    fs::read_to_string(f).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_data(app: tauri::AppHandle, json: String) -> Result<(), String> {
    // recusa o que não for JSON válido, para uma gravação ruim nunca substituir dados bons
    serde_json::from_str::<serde_json::Value>(&json).map_err(|e| e.to_string())?;
    let f = data_file(&app)?;
    let tmp = f.with_extension("json.tmp");
    fs::write(&tmp, json.as_bytes()).map_err(|e| e.to_string())?;
    if f.exists() {
        let _ = fs::copy(&f, f.with_extension("json.bak"));
    }
    fs::rename(&tmp, &f).map_err(|e| e.to_string())
}

#[tauri::command]
fn data_location(app: tauri::AppHandle) -> Result<String, String> {
    Ok(data_file(&app)?.to_string_lossy().to_string())
}

/// Atualização dos dados do jogo (no programa): só a API do texto oficial e as imagens da wiki são acessíveis.
fn allowed(url: &str) -> Result<(), String> {
    if url.starts_with("https://dbd.tricky.lol/api/") || url.starts_with("https://deadbydaylight.wiki.gg/") {
        Ok(())
    } else {
        Err("endereço não permitido".into())
    }
}

fn agent() -> ureq::Agent {
    ureq::AgentBuilder::new()
        .timeout(std::time::Duration::from_secs(60))
        .user_agent("Mozilla/5.0 (DBDBuilds personal build planner)")
        .build()
}

#[tauri::command]
async fn fetch_text(url: String) -> Result<String, String> {
    allowed(&url)?;
    tauri::async_runtime::spawn_blocking(move || {
        agent().get(&url).call().map_err(|e| e.to_string())?.into_string().map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Imagem como URL data: (ícones novos ficam guardados em dados-extra.json).
#[tauri::command]
async fn fetch_image(url: String) -> Result<String, String> {
    allowed(&url)?;
    tauri::async_runtime::spawn_blocking(move || {
        use base64::Engine;
        use std::io::Read;
        let r = agent().get(&url).call().map_err(|e| e.to_string())?;
        let ct = r.content_type().to_string();
        if !ct.starts_with("image/") {
            return Err(format!("não é imagem: {ct}"));
        }
        let mut buf = Vec::new();
        r.into_reader().take(4 * 1024 * 1024).read_to_end(&mut buf).map_err(|e| e.to_string())?;
        Ok(format!("data:{ct};base64,{}", base64::engine::general_purpose::STANDARD.encode(buf)))
    })
    .await
    .map_err(|e| e.to_string())?
}

fn extra_file(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    Ok(data_file(app)?.with_file_name("dados-extra.json"))
}

#[tauri::command]
fn load_extra(app: tauri::AppHandle) -> Result<String, String> {
    let f = extra_file(&app)?;
    if !f.exists() {
        return Ok(String::new());
    }
    fs::read_to_string(f).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_extra(app: tauri::AppHandle, json: String) -> Result<(), String> {
    serde_json::from_str::<serde_json::Value>(&json).map_err(|e| e.to_string())?;
    let f = extra_file(&app)?;
    let tmp = f.with_extension("json.tmp");
    fs::write(&tmp, json.as_bytes()).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &f).map_err(|e| e.to_string())
}

fn backup_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let d = match std::env::var("DBDB_DATA_DIR") {
        Ok(d) => PathBuf::from(d).join("backups"),
        Err(_) => app.path().document_dir().map_err(|e| e.to_string())?.join("DBD Builds"),
    };
    fs::create_dir_all(&d).map_err(|e| e.to_string())?;
    Ok(d)
}

/// Grava um backup de todos os perfis em Documentos\DBD Builds e devolve o caminho.
#[tauri::command]
fn save_backup(app: tauri::AppHandle, json: String, name: String) -> Result<String, String> {
    serde_json::from_str::<serde_json::Value>(&json).map_err(|e| e.to_string())?;
    if name.is_empty() || name.contains(['/', '\\', ':', '*', '?', '"', '<', '>', '|']) || name.contains("..") {
        return Err("nome de arquivo inválido".into());
    }
    let f = backup_dir(&app)?.join(name);
    fs::write(&f, json.as_bytes()).map_err(|e| e.to_string())?;
    Ok(f.to_string_lossy().to_string())
}

/// A pasta que a pessoa escolheu para as imagens (lembrada em pasta-imagens.txt ao lado de
/// perfis.json). Só uma pasta escolhida no diálogo do Windows é guardada ali.
fn image_dir_file(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    Ok(data_file(app)?.with_file_name("pasta-imagens.txt"))
}
fn chosen_image_dir(app: &tauri::AppHandle) -> Option<PathBuf> {
    let f = image_dir_file(app).ok()?;
    let d = PathBuf::from(fs::read_to_string(f).ok()?.trim());
    if d.is_absolute() && d.is_dir() { Some(d) } else { None }
}
fn image_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    match chosen_image_dir(app) {
        Some(d) => Ok(d),
        None => backup_dir(app),
    }
}
fn png_bytes(b64: &str) -> Result<Vec<u8>, String> {
    use base64::Engine;
    let bytes = base64::engine::general_purpose::STANDARD.decode(b64.as_bytes()).map_err(|e| e.to_string())?;
    if !bytes.starts_with(&[0x89, b'P', b'N', b'G']) {
        return Err("não é PNG".into());
    }
    Ok(bytes)
}

/// Pasta atual das imagens (a escolhida, ou Documentos\DBD Builds).
#[tauri::command]
fn image_folder(app: tauri::AppHandle) -> Result<String, String> {
    Ok(image_dir(&app)?.to_string_lossy().to_string())
}

/// Salva a imagem exportada de uma build (PNG, base64) na pasta de imagens.
#[tauri::command]
fn save_png(app: tauri::AppHandle, b64: String, name: String) -> Result<String, String> {
    if !name.ends_with(".png") || name.contains(['/', '\\', ':', '*', '?', '"', '<', '>', '|']) || name.contains("..") {
        return Err("nome de arquivo inválido".into());
    }
    let bytes = png_bytes(&b64)?;
    let f = image_dir(&app)?.join(name);
    fs::write(&f, bytes).map_err(|e| e.to_string())?;
    Ok(f.to_string_lossy().to_string())
}

/// "Salvar em…": diálogo Salvar como do Windows; a pasta escolhida vira a pasta das imagens.
/// Devolve texto vazio quando a pessoa cancela.
#[tauri::command]
async fn save_png_as(app: tauri::AppHandle, b64: String, name: String) -> Result<String, String> {
    let bytes = png_bytes(&b64)?;
    let start = image_dir(&app)?;
    let win = app.get_webview_window("main");
    let picked = tauri::async_runtime::spawn_blocking(move || {
        let mut d = rfd::FileDialog::new()
            .set_title("Salvar imagem da build")
            .set_directory(&start)
            .set_file_name(&name)
            .add_filter("Imagem PNG", &["png"]);
        if let Some(w) = win.as_ref() {
            d = d.set_parent(w);
        }
        d.save_file()
    })
    .await
    .map_err(|e| e.to_string())?;
    let Some(mut f) = picked else { return Ok(String::new()) };
    if f.extension().map(|e| !e.eq_ignore_ascii_case("png")).unwrap_or(true) {
        f.set_extension("png");
    }
    fs::write(&f, bytes).map_err(|e| e.to_string())?;
    if let Some(dir) = f.parent() {
        let _ = fs::write(image_dir_file(&app)?, dir.to_string_lossy().as_bytes());
    }
    Ok(f.to_string_lossy().to_string())
}

/// "Salvar em arquivo": um perfil como arquivo de backup (mesmo formato, então o Restaurar lê).
/// O diálogo Salvar como abre com o nome do perfil; a pasta escolhida fica lembrada.
#[tauri::command]
async fn save_profile_as(app: tauri::AppHandle, json: String, name: String) -> Result<String, String> {
    serde_json::from_str::<serde_json::Value>(&json).map_err(|e| e.to_string())?;
    let mem = data_file(&app)?.with_file_name("pasta-perfis.txt");
    let start = fs::read_to_string(&mem)
        .ok()
        .map(|t| PathBuf::from(t.trim()))
        .filter(|d| d.is_absolute() && d.is_dir())
        .map(Ok)
        .unwrap_or_else(|| backup_dir(&app))?;
    let win = app.get_webview_window("main");
    let picked = tauri::async_runtime::spawn_blocking(move || {
        let mut d = rfd::FileDialog::new()
            .set_title("Salvar perfil")
            .set_directory(&start)
            .set_file_name(&name)
            .add_filter("Perfil do DBD Builds", &["json"]);
        if let Some(w) = win.as_ref() {
            d = d.set_parent(w);
        }
        d.save_file()
    })
    .await
    .map_err(|e| e.to_string())?;
    let Some(mut f) = picked else { return Ok(String::new()) };
    if f.extension().map(|e| !e.eq_ignore_ascii_case("json")).unwrap_or(true) {
        let n = format!("{}.json", f.file_name().map(|x| x.to_string_lossy().to_string()).unwrap_or_default());
        f.set_file_name(n);
    }
    fs::write(&f, json.as_bytes()).map_err(|e| e.to_string())?;
    if let Some(dir) = f.parent() {
        let _ = fs::write(&mem, dir.to_string_lossy().as_bytes());
    }
    Ok(f.to_string_lossy().to_string())
}

/// Mostra um arquivo que a pessoa acabou de salvar pelo Salvar como (só arquivos de uma pasta lembrada).
fn remembered_dirs(app: &tauri::AppHandle) -> Vec<PathBuf> {
    let mut v = Vec::new();
    if let Ok(f) = data_file(app) {
        for n in ["pasta-imagens.txt", "pasta-perfis.txt"] {
            if let Ok(t) = fs::read_to_string(f.with_file_name(n)) {
                v.push(PathBuf::from(t.trim()));
            }
        }
    }
    v
}

/// Backup automático diário: um arquivo por dia em <backups>\Automático, mantendo os 10 mais novos.
/// `day` vem da página como AAAA-MM-DD; devolve o caminho do arquivo, ou "" quando o de hoje já existe.
#[tauri::command]
fn auto_backup(app: tauri::AppHandle, json: String, day: String) -> Result<String, String> {
    serde_json::from_str::<serde_json::Value>(&json).map_err(|e| e.to_string())?;
    let ok = day.len() == 10 && day.chars().enumerate().all(|(i, c)| if i == 4 || i == 7 { c == '-' } else { c.is_ascii_digit() });
    if !ok {
        return Err("data inválida".into());
    }
    let dir = backup_dir(&app)?.join("Automático");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let f = dir.join(format!("perfis-{day}.json"));
    if f.exists() {
        return Ok(String::new());
    }
    fs::write(&f, json.as_bytes()).map_err(|e| e.to_string())?;
    // mantém só os 10 backups automáticos mais novos (os nomes ordenam por data)
    let mut all: Vec<PathBuf> = fs::read_dir(&dir)
        .map_err(|e| e.to_string())?
        .filter_map(|e| e.ok().map(|e| e.path()))
        .filter(|p| p.file_name().map(|n| { let n = n.to_string_lossy(); n.starts_with("perfis-") && n.ends_with(".json") }).unwrap_or(false))
        .collect();
    all.sort();
    while all.len() > 10 {
        let _ = fs::remove_file(all.remove(0));
    }
    Ok(f.to_string_lossy().to_string())
}

/// Abre (ou atualiza) a janelinha sempre por cima com a build atual.
// async: no Windows, criar uma janela dentro de um comando síncrono trava a thread principal
#[tauri::command]
async fn open_mini(app: tauri::AppHandle, state: tauri::State<'_, MiniState>, json: String) -> Result<(), String> {
    serde_json::from_str::<serde_json::Value>(&json).map_err(|e| e.to_string())?;
    *state.0.lock().map_err(|e| e.to_string())? = json.clone();
    if let Some(w) = app.get_webview_window("mini") {
        app.emit_to("mini", "mini-update", json).map_err(|e| e.to_string())?;
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
        return Ok(());
    }
    tauri::WebviewWindowBuilder::new(&app, "mini", tauri::WebviewUrl::App("mini.html".into()))
        .title("DBD Builds - build atual")
        .inner_size(340.0, 470.0)
        .min_inner_size(250.0, 180.0)
        .always_on_top(true)
        .decorations(false)
        .resizable(true)
        .build()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

/// Manda a build editada para a mini janela quando ela está aberta.
#[tauri::command]
fn update_mini(app: tauri::AppHandle, state: tauri::State<MiniState>, json: String) -> Result<(), String> {
    serde_json::from_str::<serde_json::Value>(&json).map_err(|e| e.to_string())?;
    *state.0.lock().map_err(|e| e.to_string())? = json.clone();
    if app.get_webview_window("mini").is_some() {
        app.emit_to("mini", "mini-update", json).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn mini_data(state: tauri::State<MiniState>) -> Result<String, String> {
    Ok(state.0.lock().map_err(|e| e.to_string())?.clone())
}

#[tauri::command]
fn mini_open(app: tauri::AppHandle) -> bool {
    app.get_webview_window("mini").is_some()
}

/// Zoom da interface (zoom nativo do webview). O layout precisa de 1100x680 px de CSS, então o tamanho
/// mínimo da janela cresce com o zoom; o zoom é limitado para esse mínimo caber na tela.
/// Devolve o zoom realmente aplicado.
#[tauri::command]
fn set_zoom(app: tauri::AppHandle, scale: f64) -> Result<f64, String> {
    let w = app.get_webview_window("main").ok_or("janela principal não encontrada")?;
    let sf = w.scale_factor().map_err(|e| e.to_string())?;
    let mut z = scale.clamp(0.8, 1.3);
    if let Ok(Some(m)) = w.current_monitor() {
        let ms = m.size().to_logical::<f64>(sf);
        let cap = (ms.width / 1100.0).min((ms.height - 48.0) / 680.0);
        if cap >= 0.8 {
            z = z.min(cap);
        }
    }
    z = (z * 100.0).round() / 100.0;
    w.set_zoom(z).map_err(|e| e.to_string())?;
    let (mw, mh) = (1100.0 * z, 680.0 * z);
    w.set_min_size(Some(tauri::LogicalSize::new(mw, mh))).map_err(|e| e.to_string())?;
    if !w.is_maximized().unwrap_or(false) {
        let cur = w.inner_size().map_err(|e| e.to_string())?.to_logical::<f64>(sf);
        if cur.width < mw || cur.height < mh {
            w.set_size(tauri::LogicalSize::new(cur.width.max(mw), cur.height.max(mh))).map_err(|e| e.to_string())?;
        }
    }
    Ok(z)
}

/// Tecla global (funciona com o jogo em foco): mostra/esconde a mini janela; se ela
/// nunca foi aberta, pede para a janela principal abrir.
fn toggle_mini(app: &tauri::AppHandle) {
    if let Some(w) = app.get_webview_window("mini") {
        if w.is_visible().unwrap_or(false) {
            let _ = w.hide();
        } else {
            let _ = w.show(); // sem foco: o jogo continua com o teclado
        }
    } else {
        let _ = app.emit_to("main", "mini-hotkey", ());
    }
}

/// Registra a tecla global da mini janela ("" desliga). Só F6..F12.
#[tauri::command]
fn set_hotkey(app: tauri::AppHandle, key: String) -> Result<(), String> {
    let gs = app.global_shortcut();
    gs.unregister_all().map_err(|e| e.to_string())?;
    if key.is_empty() {
        return Ok(());
    }
    if !matches!(key.as_str(), "F6" | "F7" | "F8" | "F9" | "F10" | "F11" | "F12") {
        return Err("tecla inválida".into());
    }
    let sc: Shortcut = key.parse().map_err(|e| format!("{e:?}"))?;
    gs.register(sc).map_err(|e| e.to_string())
}

/// Volta para a pasta padrão de imagens (Documentos\DBD Builds).
#[tauri::command]
fn reset_image_folder(app: tauri::AppHandle) -> Result<String, String> {
    let f = image_dir_file(&app)?;
    if f.exists() {
        fs::remove_file(f).map_err(|e| e.to_string())?;
    }
    Ok(backup_dir(&app)?.to_string_lossy().to_string())
}

/// Mostra um backup no Explorer (só arquivos dentro da pasta de backups).
#[tauri::command]
fn reveal_backup(app: tauri::AppHandle, path: String) -> Result<(), String> {
    let dir = backup_dir(&app)?;
    let img = image_dir(&app)?;
    let p = PathBuf::from(&path);
    let ok = p.parent().map(|d| d == dir.as_path() || d == img.as_path() || remembered_dirs(&app).iter().any(|r| r == d)).unwrap_or(false);
    if !ok || !p.is_file() {
        return Err("caminho não permitido".into());
    }
    std::process::Command::new("explorer.exe")
        .arg(format!("/select,{}", p.to_string_lossy()))
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

/* ───────────── atualização do programa (GitHub Releases) ───────────── */
const REPO: &str = "gypsyredfox/DBD-Builds";
const ASSET: &str = "DBD-Builds.exe";

fn ver_parts(s: &str) -> Vec<u64> {
    s.trim().trim_start_matches('v').split('.').map(|p| p.chars().take_while(|c| c.is_ascii_digit()).collect::<String>().parse().unwrap_or(0)).collect()
}
fn ver_newer(latest: &str, current: &str) -> bool {
    let (a, b) = (ver_parts(latest), ver_parts(current));
    for i in 0..a.len().max(b.len()) {
        let (x, y) = (a.get(i).copied().unwrap_or(0), b.get(i).copied().unwrap_or(0));
        if x != y {
            return x > y;
        }
    }
    false
}
/// Versão em uso. DBDB_FAKE_VERSION só serve para testar a atualização.
fn current_version() -> String {
    std::env::var("DBDB_FAKE_VERSION").unwrap_or_else(|_| env!("CARGO_PKG_VERSION").to_string())
}

struct Release {
    tag: String,
    notes: String,
    exe_url: String,
    sha_url: String,
    size: u64,
}

fn latest_release() -> Result<Release, String> {
    let r = agent()
        .get(&format!("https://api.github.com/repos/{REPO}/releases/latest"))
        .set("Accept", "application/vnd.github+json")
        .call()
        .map_err(|e| e.to_string())?;
    let v: serde_json::Value = serde_json::from_str(&r.into_string().map_err(|e| e.to_string())?).map_err(|e| e.to_string())?;
    let tag = v["tag_name"].as_str().ok_or("versão sem nome")?.to_string();
    let assets = v["assets"].as_array().cloned().unwrap_or_default();
    let find = |name: &str| assets.iter().find(|a| a["name"].as_str() == Some(name)).cloned();
    let exe = find(ASSET).ok_or("a versão nova não tem o EXE")?;
    let sha = find(&format!("{ASSET}.sha256")).ok_or("a versão nova não tem o arquivo de conferência")?;
    let prefix = format!("https://github.com/{REPO}/releases/download/");
    let exe_url = exe["browser_download_url"].as_str().unwrap_or("").to_string();
    let sha_url = sha["browser_download_url"].as_str().unwrap_or("").to_string();
    if !exe_url.starts_with(&prefix) || !sha_url.starts_with(&prefix) {
        return Err("endereço de download inesperado".into());
    }
    Ok(Release { tag, notes: v["body"].as_str().unwrap_or("").to_string(), exe_url, sha_url, size: exe["size"].as_u64().unwrap_or(0) })
}

#[tauri::command]
async fn app_update_check() -> Result<serde_json::Value, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let cur = current_version();
        let r = latest_release()?;
        Ok(serde_json::json!({
            "current": cur,
            "latest": r.tag.trim_start_matches('v'),
            "newer": ver_newer(&r.tag, &cur),
            "notes": r.notes,
            "size": r.size,
        }))
    })
    .await
    .map_err(|e| e.to_string())?
}

fn hidden(cmd: &mut std::process::Command) -> &mut std::process::Command {
    use std::os::windows::process::CommandExt;
    cmd.creation_flags(0x0800_0000) // CREATE_NO_WINDOW
}

/// Baixa o EXE novo, confere o SHA-256, troca o arquivo e reinicia.
#[tauri::command]
async fn app_update_install(app: tauri::AppHandle) -> Result<(), String> {
    let app2 = app.clone();
    tauri::async_runtime::spawn_blocking(move || -> Result<(), String> {
        use sha2::{Digest, Sha256};
        use std::io::{Read, Write};
        let rel = latest_release()?;
        if !ver_newer(&rel.tag, &current_version()) {
            return Err("já está na versão mais nova".into());
        }
        let want = agent().get(&rel.sha_url).call().map_err(|e| e.to_string())?.into_string().map_err(|e| e.to_string())?;
        let want: String = want.trim().chars().take(64).collect::<String>().to_ascii_lowercase();
        if want.len() != 64 || !want.chars().all(|c| c.is_ascii_hexdigit()) {
            return Err("arquivo de conferência inválido".into());
        }
        let exe = std::env::current_exe().map_err(|e| e.to_string())?;
        let newf = exe.with_extension("exe.new");
        let oldf = exe.with_extension("exe.old");
        // sem limite de tempo total (conexão lenta), só por conexão e por leitura
        let dl = ureq::AgentBuilder::new()
            .timeout_connect(std::time::Duration::from_secs(20))
            .timeout_read(std::time::Duration::from_secs(60))
            .user_agent("Mozilla/5.0 (DBDBuilds personal build planner)")
            .build();
        let resp = dl.get(&rel.exe_url).call().map_err(|e| e.to_string())?;
        let total: u64 = resp.header("Content-Length").and_then(|s| s.parse().ok()).unwrap_or(rel.size);
        let mut rd = resp.into_reader().take(200 * 1024 * 1024);
        let mut out = fs::File::create(&newf).map_err(|e| format!("não consegui gravar na pasta do programa: {e}"))?;
        let mut hasher = Sha256::new();
        let (mut got, mut last, mut buf) = (0u64, 0u64, vec![0u8; 64 * 1024]);
        let mut head = Vec::new();
        loop {
            let n = rd.read(&mut buf).map_err(|e| e.to_string())?;
            if n == 0 {
                break;
            }
            if head.len() < 2 {
                head.extend_from_slice(&buf[..n.min(2)]);
            }
            hasher.update(&buf[..n]);
            out.write_all(&buf[..n]).map_err(|e| e.to_string())?;
            got += n as u64;
            if got - last > 256 * 1024 || got == total {
                last = got;
                let _ = app2.emit("app-update-progress", serde_json::json!({ "got": got, "total": total }));
            }
        }
        out.flush().map_err(|e| e.to_string())?;
        drop(out);
        let hash: String = hasher.finalize().iter().map(|b| format!("{b:02x}")).collect();
        if hash != want || !head.starts_with(b"MZ") || got < 1024 * 1024 {
            let _ = fs::remove_file(&newf);
            return Err("o arquivo baixado não confere (download corrompido). Tente de novo.".into());
        }
        let _ = fs::remove_file(&oldf);
        fs::rename(&exe, &oldf).map_err(|e| { let _ = fs::remove_file(&newf); format!("não consegui trocar o programa: {e}") })?;
        if let Err(e) = fs::rename(&newf, &exe) {
            let _ = fs::rename(&oldf, &exe);
            return Err(format!("não consegui trocar o programa: {e}"));
        }
        let pid = std::process::id().to_string();
        if let Err(e) = std::process::Command::new(&exe).args(["--updated", &pid]).spawn() {
            let _ = fs::remove_file(&exe);
            let _ = fs::rename(&oldf, &exe);
            return Err(format!("não consegui reiniciar: {e}"));
        }
        Ok(())
    })
    .await
    .map_err(|e| e.to_string())??;
    app.exit(0);
    Ok(())
}

#[tauri::command]
fn app_version() -> String {
    current_version()
}

/// Depois de uma atualização: espera o processo antigo fechar e apaga o EXE antigo.
fn after_update() {
    let args: Vec<String> = std::env::args().collect();
    if let Some(i) = args.iter().position(|a| a == "--updated") {
        if let Some(pid) = args.get(i + 1).filter(|p| p.chars().all(|c| c.is_ascii_digit())) {
            for _ in 0..60 {
                let out = hidden(std::process::Command::new("tasklist").args(["/FI", &format!("PID eq {pid}"), "/NH", "/FO", "CSV"])).output();
                match out {
                    Ok(o) if String::from_utf8_lossy(&o.stdout).contains(&format!("\"{pid}\"")) => std::thread::sleep(std::time::Duration::from_millis(250)),
                    _ => break,
                }
            }
        }
    }
    if let Ok(exe) = std::env::current_exe() {
        let _ = fs::remove_file(exe.with_extension("exe.old"));
        let _ = fs::remove_file(exe.with_extension("exe.new"));
        let _ = tirar_modelo(&exe);
    }
}

/// Onde começa o modelo de IA que a 1.9.0 colava no fim do EXE: [programa][zeros][modelo][rodapé de 64 bytes].
fn inicio_do_modelo(f: &mut fs::File) -> Option<u64> {
    use std::io::{Read, Seek, SeekFrom};
    let total = f.metadata().ok()?.len();
    f.seek(SeekFrom::Start(total.checked_sub(64)?)).ok()?;
    let mut r = [0u8; 64];
    f.read_exact(&mut r).ok()?;
    if &r[..8] != b"DBDBIA01" {
        return None;
    }
    let inicio = (total - 64).checked_sub(u64::from_le_bytes(r[8..16].try_into().ok()?))?;
    (inicio > 1024 * 1024 && inicio < total - 64).then_some(inicio)
}

/// Quem atualiza da 1.9.0 traz o modelo junto no arquivo. Ele não é mais usado: o programa fica só com a parte dele.
/// O EXE em uso vira ".exe.old" e é apagado na próxima vez que o programa abrir.
fn tirar_modelo(exe: &std::path::Path) -> std::io::Result<bool> {
    use std::io::{Read, Seek, SeekFrom};
    let mut f = fs::File::open(exe)?;
    let Some(inicio) = inicio_do_modelo(&mut f) else { return Ok(false) };
    let (newf, oldf) = (exe.with_extension("exe.new"), exe.with_extension("exe.old"));
    f.seek(SeekFrom::Start(0))?;
    let copia = fs::File::create(&newf).and_then(|mut out| {
        let n = std::io::copy(&mut (&mut f).take(inicio), &mut out)?;
        out.sync_all()?;
        Ok(n)
    });
    drop(f);
    if !matches!(copia, Ok(n) if n == inicio) {
        let _ = fs::remove_file(&newf);
        return Ok(false);
    }
    if let Err(e) = fs::rename(exe, &oldf) {
        let _ = fs::remove_file(&newf);
        return Err(e);
    }
    if let Err(e) = fs::rename(&newf, exe) {
        let _ = fs::rename(&oldf, exe);
        return Err(e);
    }
    Ok(true)
}

#[tauri::command]
fn open_url(url: String) -> Result<(), String> {
    if !url.starts_with("https://deadbydaylight.wiki.gg/") {
        return Err("endereço não permitido".into());
    }
    std::process::Command::new("rundll32.exe")
        .args(["url.dll,FileProtocolHandler", &url])
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

fn main() {
    after_update();
    let mut builder = tauri::Builder::default();
    if std::env::var("DBDB_ALLOW_SECOND_INSTANCE").as_deref() != Ok("1") {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.show();
                let _ = w.set_focus();
            }
        }));
    }
    builder
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _sc, ev| {
                    if ev.state() == ShortcutState::Pressed {
                        toggle_mini(app);
                    }
                })
                .build(),
        )
        .manage(MiniState(Mutex::new(String::new())))
        .manage(LlmState(Mutex::new(None)))
        .on_window_event(|w, e| {
            // fechar a janela principal também fecha a mini janela (para o programa sair de verdade)
            if w.label() == "main" {
                if let tauri::WindowEvent::Destroyed = e {
                    if let Some(m) = w.app_handle().get_webview_window("mini") {
                        let _ = m.destroy();
                    }
                    if let Some(st) = w.app_handle().try_state::<LlmState>() {
                        if let Ok(mut g) = st.0.lock() { if let Some(mut ch) = g.take() { let _ = ch.kill(); } }
                    }
                }
            }
        })
        .setup(|app| {
            if let Some(main) = app.get_webview_window("main") {
                let _ = main.show();
                let _ = main.set_focus();
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![load_data, save_data, data_location, open_url, fetch_text, fetch_image, load_extra, save_extra, save_backup, reveal_backup, save_png, save_png_as, image_folder, reset_image_folder, save_profile_as, auto_backup, open_mini, update_mini, mini_data, mini_open, set_zoom, set_hotkey, app_update_check, app_update_install, app_version, llm_status, llm_install, llm_start, llm_stop, llm_chat])
        .run(tauri::generate_context!())
        .expect("erro ao iniciar o DBD Builds");
}
