//! IA de verdade, dentro do próprio EXE: o llama.cpp é ligado no programa e o modelo (o "cérebro") fica colado no
//! fim do arquivo. Nada é extraído nem baixado para usar: o modelo é lido direto do EXE, por mmap.
//!
//! Quem roda o modelo é uma segunda cópia do programa, sem janela (`--ia-motor`), que só existe enquanto a IA é
//! usada: abre na primeira pergunta, roda em prioridade baixa e sai sozinha depois de um tempo parada.
//!
//! Fim do EXE completo: [programa][zeros até múltiplo de 4096][modelo GGUF][rodapé de 64 bytes]

use std::fs::File;
use std::io::{BufRead, BufReader, Read, Seek, SeekFrom, Write};
use std::path::Path;
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::Emitter;

const MARCA: &[u8; 8] = b"DBDBIA01";
pub const RODAPE: u64 = 64;
const PAGINA: u64 = 4096;
/// Tempo parada até sair da memória.
const OCIOSA: Duration = Duration::from_secs(180);
const CONTEXTO: i32 = 3072;

pub struct Cerebro {
    pub inicio: u64,
    pub tamanho: u64,
    pub sha: String,
}

/// Acha o modelo no fim de um EXE.
pub fn cerebro(exe: &Path) -> Option<Cerebro> {
    let mut f = File::open(exe).ok()?;
    let total = f.metadata().ok()?.len();
    if total < RODAPE {
        return None;
    }
    f.seek(SeekFrom::End(-(RODAPE as i64))).ok()?;
    let mut r = [0u8; RODAPE as usize];
    f.read_exact(&mut r).ok()?;
    if &r[..8] != MARCA {
        return None;
    }
    let tamanho = u64::from_le_bytes(r[8..16].try_into().ok()?);
    let inicio = total.checked_sub(RODAPE)?.checked_sub(tamanho)?;
    Some(Cerebro { inicio, tamanho, sha: r[16..48].iter().map(|b| format!("{b:02x}")).collect() })
}

/// Zeros entre o programa e o modelo, para o modelo começar numa página inteira (exigência do mmap).
pub fn enchimento(programa: u64) -> u64 {
    (PAGINA - programa % PAGINA) % PAGINA
}

/// O processador tem as instruções que o motor usa?
pub fn processador_serve() -> bool {
    #[cfg(target_arch = "x86_64")]
    {
        return is_x86_feature_detected!("avx2") && is_x86_feature_detected!("fma") && is_x86_feature_detected!("f16c") && is_x86_feature_detected!("bmi2");
    }
    #[allow(unreachable_code)]
    false
}

/* ───────────── processo do motor ───────────── */

#[cfg(motor)]
mod ffi {
    #[repr(C)]
    #[derive(Default)]
    pub struct Medidas {
        pub lidos: i32,
        pub reusados: i32,
        pub escritos: i32,
        pub ms_leitura: f64,
        pub ms_escrita: f64,
    }
    pub type Cb = extern "C" fn(*const u8, i32, *mut std::ffi::c_void) -> i32;
    extern "C" {
        pub fn motor_carregar(caminho: *const u16, inicio: i64, fios: i32, contexto: i32) -> i32;
        pub fn motor_gerar(fixo: *const i8, resto: *const i8, max: i32, temperatura: f32, semente: u32, cb: Cb, ud: *mut std::ffi::c_void, med: *mut Medidas) -> i32;
        pub fn motor_parar();
        pub fn motor_retomar();
        pub fn motor_erro(buf: *mut u8, tam: i32) -> i32;
    }
}

/// `--ia-motor`: lê pedidos (uma linha JSON cada) e devolve o texto conforme é escrito. Nunca volta.
#[cfg(not(motor))]
pub fn rodar_motor() -> ! {
    println!("{}", serde_json::json!({ "erro": "este programa foi compilado sem a IA" }));
    std::process::exit(1)
}
#[cfg(motor)]
pub fn rodar_motor() -> ! {
    use std::os::windows::ffi::OsStrExt;
    fn diz(v: serde_json::Value) {
        let mut s = std::io::stdout().lock();
        if writeln!(s, "{v}").and_then(|_| s.flush()).is_err() {
            std::process::exit(0); // o programa fechou
        }
    }
    fn erro() -> String {
        let mut b = [0u8; 600];
        let n = unsafe { ffi::motor_erro(b.as_mut_ptr(), b.len() as i32) }.max(0) as usize;
        String::from_utf8_lossy(&b[..n]).trim().to_string()
    }
    if !processador_serve() {
        diz(serde_json::json!({ "erro": "este processador não tem as instruções que a IA usa (AVX2)" }));
        std::process::exit(1);
    }
    let exe = std::env::var_os("DBDB_IA_ARQUIVO").map(std::path::PathBuf::from).or_else(|| std::env::current_exe().ok()).unwrap_or_default();
    let Some(c) = cerebro(&exe) else {
        diz(serde_json::json!({ "erro": "sem-cerebro" }));
        std::process::exit(1);
    };
    // leitor: "parar" vale no meio de uma resposta; fim da entrada = o programa fechou
    let (tx, rx) = std::sync::mpsc::channel::<serde_json::Value>();
    std::thread::spawn(move || {
        for l in std::io::stdin().lock().lines() {
            let Ok(l) = l else { break };
            if l.trim() == "parar" {
                unsafe { ffi::motor_parar() };
                continue;
            }
            if let Ok(v) = serde_json::from_str(&l) {
                unsafe { ffi::motor_retomar() };
                let _ = tx.send(v);
            }
        }
        std::process::exit(0);
    });
    let caminho: Vec<u16> = exe.as_os_str().encode_wide().chain([0]).collect();
    // 4 núcleos bastam (medido: mais que isso quase não acelera) e deixam o resto para o jogo
    let fios = std::thread::available_parallelism().map(|n| (n.get() / 2).clamp(1, 4)).unwrap_or(2) as i32;
    if unsafe { ffi::motor_carregar(caminho.as_ptr(), c.inicio as i64, fios, CONTEXTO) } != 0 {
        diz(serde_json::json!({ "erro": erro() }));
        std::process::exit(1);
    }
    diz(serde_json::json!({ "pronto": true }));

    struct Saida {
        id: u64,
        sobra: Vec<u8>,
    }
    extern "C" fn pedaco(p: *const u8, n: i32, ud: *mut std::ffi::c_void) -> i32 {
        let s = unsafe { &mut *(ud as *mut Saida) };
        s.sobra.extend_from_slice(unsafe { std::slice::from_raw_parts(p, n as usize) });
        // letra acentuada pode vir partida em dois pedaços: só manda o que já está completo
        let ok = match std::str::from_utf8(&s.sobra) {
            Ok(t) => t.len(),
            Err(e) => e.valid_up_to(),
        };
        if ok > 0 {
            let t = String::from_utf8_lossy(&s.sobra[..ok]).into_owned();
            s.sobra.drain(..ok);
            diz(serde_json::json!({ "id": s.id, "t": t }));
        }
        1
    }
    for v in rx {
        let id = v["id"].as_u64().unwrap_or(0);
        let c = |k: &str| std::ffi::CString::new(v[k].as_str().unwrap_or("").replace('\0', " ")).unwrap_or_default();
        let (fixo, resto) = (c("fixo"), c("resto"));
        let mut s = Saida { id, sobra: Vec::new() };
        let mut m = ffi::Medidas::default();
        let r = unsafe {
            ffi::motor_gerar(fixo.as_ptr(), resto.as_ptr(), v["max"].as_i64().unwrap_or(380) as i32, v["temperatura"].as_f64().unwrap_or(0.2) as f32,
                v["semente"].as_u64().unwrap_or(7) as u32, pedaco, &mut s as *mut Saida as *mut _, &mut m)
        };
        if r < 0 {
            diz(serde_json::json!({ "id": id, "erro": erro() }));
        } else {
            diz(serde_json::json!({ "id": id, "fim": r, "lidos": m.lidos, "reusados": m.reusados, "escritos": m.escritos, "ms_leitura": m.ms_leitura.round(), "ms_escrita": m.ms_escrita.round() }));
        }
    }
    std::process::exit(0)
}

/* ───────────── lado do programa ───────────── */

struct Motor {
    filho: Child,
    entrada: ChildStdin,
    uso: Instant,
    ocupada: bool,
}
#[derive(Default)]
pub struct Ia(Arc<Mutex<Option<Motor>>>);

impl Ia {
    pub fn desligar(&self) {
        if let Ok(mut g) = self.0.lock() {
            if let Some(mut m) = g.take() {
                let _ = m.filho.kill();
                let _ = m.filho.wait();
            }
        }
    }
}

#[tauri::command]
pub fn ia_estado(ia: tauri::State<Ia>) -> serde_json::Value {
    let c = std::env::current_exe().ok().and_then(|e| cerebro(&e));
    let ligada = ia.0.lock().map(|g| g.is_some()).unwrap_or(false);
    serde_json::json!({ "motor": cfg!(motor), "processador": processador_serve(), "cerebro": c.is_some(), "mb": c.map(|c| c.tamanho / 1_000_000), "ligada": ligada })
}

/// Pede uma resposta. O texto chega em eventos "ia-texto" ({id, t}) e termina com "ia-fim" ({id, fim} ou {id, erro}).
#[tauri::command]
pub fn ia_gerar(app: tauri::AppHandle, ia: tauri::State<Ia>, pedido: serde_json::Value) -> Result<(), String> {
    let mut g = ia.0.lock().map_err(|e| e.to_string())?;
    if let Some(m) = g.as_mut() {
        if !matches!(m.filho.try_wait(), Ok(None)) {
            *g = None;
        }
    }
    if g.is_none() {
        let exe = std::env::current_exe().map_err(|e| e.to_string())?;
        let mut cmd = Command::new(&exe);
        cmd.arg("--ia-motor").stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null());
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x0800_0000 | 0x0000_4000); // sem janela, prioridade abaixo do normal
        }
        let mut filho = cmd.spawn().map_err(|e| format!("não consegui ligar a IA: {e}"))?;
        let entrada = filho.stdin.take().ok_or("sem entrada")?;
        let saida = filho.stdout.take().ok_or("sem saída")?;
        let pid = filho.id();
        *g = Some(Motor { filho, entrada, uso: Instant::now(), ocupada: false });
        let estado = ia.0.clone();
        std::thread::spawn(move || {
            let mut atual = serde_json::Value::Null;
            let mut erro = String::from("a IA parou de repente");
            for l in BufReader::new(saida).lines().map_while(Result::ok) {
                let Ok(v) = serde_json::from_str::<serde_json::Value>(&l) else { continue };
                if v.get("t").is_some() {
                    atual = v["id"].clone();
                    let _ = app.emit("ia-texto", v);
                } else if v.get("id").is_some() {
                    if let Ok(mut g) = estado.lock() {
                        if let Some(m) = g.as_mut() {
                            m.ocupada = false;
                            m.uso = Instant::now();
                        }
                    }
                    let _ = app.emit("ia-fim", v);
                } else if let Some(e) = v["erro"].as_str() {
                    erro = e.to_string();
                }
            }
            // o motor saiu: se estava respondendo, avisa a tela
            if let Ok(mut g) = estado.lock() {
                if g.as_ref().map(|m| m.filho.id()) == Some(pid) {
                    let ocupada = g.as_ref().map(|m| m.ocupada).unwrap_or(false);
                    if let Some(mut m) = g.take() {
                        let _ = m.filho.wait();
                    }
                    if ocupada {
                        let _ = app.emit("ia-fim", serde_json::json!({ "id": atual, "erro": erro, "caiu": true }));
                    }
                }
            }
        });
        // vigia: parada por um tempo, sai da memória
        let estado = ia.0.clone();
        std::thread::spawn(move || loop {
            std::thread::sleep(Duration::from_secs(10));
            let Ok(mut g) = estado.lock() else { return };
            match g.as_mut() {
                Some(m) if m.filho.id() == pid => {
                    if !m.ocupada && m.uso.elapsed() > OCIOSA {
                        if let Some(mut m) = g.take() {
                            let _ = m.filho.kill();
                            let _ = m.filho.wait();
                        }
                        return;
                    }
                }
                _ => return,
            }
        });
    }
    let m = g.as_mut().ok_or("a IA não ligou")?;
    m.ocupada = true;
    m.uso = Instant::now();
    writeln!(m.entrada, "{pedido}").and_then(|_| m.entrada.flush()).map_err(|e| format!("a IA não respondeu: {e}"))
}

#[tauri::command]
pub fn ia_parar(ia: tauri::State<Ia>) {
    if let Ok(mut g) = ia.0.lock() {
        if let Some(m) = g.as_mut() {
            let _ = writeln!(m.entrada, "parar").and_then(|_| m.entrada.flush());
        }
    }
}

/* ───────────── cola do cérebro no EXE (atualização) ───────────── */

/// Copia o cérebro que já está neste EXE para o fim de um EXE novo, sem baixar de novo.
pub fn transplantar(de: &Path, para: &Path) -> Result<(), String> {
    let c = cerebro(de).ok_or("sem cérebro")?;
    let e = |x: std::io::Error| x.to_string();
    let mut orig = File::open(de).map_err(e)?;
    orig.seek(SeekFrom::Start(c.inicio)).map_err(e)?;
    let mut dest = std::fs::OpenOptions::new().append(true).open(para).map_err(e)?;
    let n = dest.metadata().map_err(e)?.len();
    dest.write_all(&vec![0u8; enchimento(n) as usize]).map_err(e)?;
    std::io::copy(&mut orig.take(c.tamanho + RODAPE), &mut dest).map_err(e)?;
    dest.flush().map_err(e)
}
