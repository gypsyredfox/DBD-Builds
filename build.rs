use std::path::PathBuf;

fn main() {
    // motor da IA (llama.cpp), compilado por motor/compilar.cmd. MOTOR_LIB aponta para outra pasta, se precisar.
    // Sem ele o programa compila igual, só que sem a IA de texto.
    println!("cargo:rustc-check-cfg=cfg(motor)");
    println!("cargo:rerun-if-env-changed=MOTOR_LIB");
    let raiz = PathBuf::from(std::env::var("CARGO_MANIFEST_DIR").unwrap());
    let lib = std::env::var("MOTOR_LIB").map(PathBuf::from).unwrap_or_else(|_| raiz.join("data/llm/motor/lib"));
    println!("cargo:rerun-if-changed={}", lib.join("motor.lib").display());
    if lib.join("motor.lib").exists() && lib.join("llama.lib").exists() {
        println!("cargo:rustc-cfg=motor");
        println!("cargo:rustc-link-search=native={}", lib.display());
        for l in ["motor", "llama", "ggml", "ggml-cpu", "ggml-base"] {
            println!("cargo:rustc-link-lib=static={l}");
        }
        println!("cargo:rustc-link-lib=advapi32");
    } else {
        println!("cargo:warning=sem o motor da IA em {}: rode motor\\compilar.cmd", lib.display());
    }
    tauri_build::build()
}
