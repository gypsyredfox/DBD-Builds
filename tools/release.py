"""Publica uma versão nova do DBD Builds como release do GitHub (o atualizador do programa a encontra).

  python tools/release.py 1.2.0 "o que mudou"
  python tools/release.py 1.2.0 --notes-file notas.md
  acrescente --dry-run para só compilar e conferir (nada é enviado)

As notas aparecem na janela obrigatória de atualização ("O que mudou"). Formato:
português primeiro, depois uma linha opcional "---en---" e a parte em inglês;
linhas começando com "- " viram itens de lista, "**texto**" fica em negrito e
"# título" vira subtítulo.

Lê o .env (ignorado pelo Git, veja .env.example): GH_PUBLISH_ACCOUNT, GH_DEFAULT_ACCOUNT,
GIT_AUTHOR_NAME, GIT_AUTHOR_EMAIL, BUILD_DIR, PERSONAL_WORDS e, opcional, COPY_EXE_TO.

Passos: versão no Cargo.toml e no tauri.conf.json -> copia o código para BUILD_DIR
(o Tauri grava o caminho do projeto no EXE) -> cargo build --release lá, com
--remap-path-prefix -> procura PERSONAL_WORDS no EXE (para se achar) -> EXE e
.sha256 em target/dist -> commit (os hooks conferem de novo), tag, push e release.
"""
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from check_personal import load_env, scan, words  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
ASSET = "DBD-Builds.exe"
SYNC_FILES = ["build.rs", "Cargo.toml", "Cargo.lock", "tauri.conf.json"]
SYNC_DIRS = ["src", "ui", "icons", "capabilities"]


def run(cmd, cwd=ROOT, env=None, check=True):
    print("$", " ".join(cmd))
    r = subprocess.run(cmd, cwd=cwd, env=env)
    if check and r.returncode:
        sys.exit(f"falhou ({r.returncode}): {cmd[0]} {cmd[1] if len(cmd) > 1 else ''}")
    return r.returncode


def set_version(v):
    ct = ROOT / "Cargo.toml"
    ct.write_text(re.sub(r'(?m)^version = "[^"]*"', f'version = "{v}"', ct.read_text(encoding="utf-8"), count=1), encoding="utf-8")
    tc = ROOT / "tauri.conf.json"
    j = json.loads(tc.read_text(encoding="utf-8"))
    j["version"] = v
    tc.write_text(json.dumps(j, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def sync_build_dir(build: Path):
    build.mkdir(parents=True, exist_ok=True)
    want = set()
    rels = SYNC_FILES + [p.relative_to(ROOT).as_posix() for d in SYNC_DIRS for p in (ROOT / d).rglob("*") if p.is_file()]
    for rel in rels:
        want.add(rel)
        s, t = ROOT / rel, build / rel
        if not t.exists() or t.stat().st_size != s.stat().st_size or t.stat().st_mtime < s.stat().st_mtime:
            t.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(s, t)
    for d in SYNC_DIRS:
        for p in (build / d).rglob("*"):
            if p.is_file() and p.relative_to(build).as_posix() not in want:
                p.unlink()


def main():
    a = sys.argv[1:]
    if not a or not re.fullmatch(r"\d+\.\d+\.\d+", a[0]):
        sys.exit(__doc__)
    ver, dry = a[0], "--dry-run" in a
    if "--notes-file" in a:
        notes = Path(a[a.index("--notes-file") + 1]).read_text(encoding="utf-8").strip()
    else:
        rest = [x for x in a[1:] if not x.startswith("--")]
        notes = rest[0] if rest else ""
    if not notes.strip():
        sys.exit("escreva o que mudou: as notas aparecem para todo mundo na janela de atualização")
    env_file = load_env()
    need = ["GH_PUBLISH_ACCOUNT", "GH_DEFAULT_ACCOUNT", "GIT_AUTHOR_NAME", "GIT_AUTHOR_EMAIL", "BUILD_DIR", "PERSONAL_WORDS"]
    miss = [k for k in need if not env_file.get(k)]
    if miss:
        sys.exit("faltando no .env: " + ", ".join(miss))
    ws = words(env_file)
    if scan(notes.encode("utf-8"), ws):
        sys.exit("as notas da versão têm dado pessoal")

    # a bateria da IA roda antes de tudo: se alguma resposta esperada quebrou, a release para
    if "--sem-bateria" not in a:
        bat = subprocess.run(["node", str(ROOT / "tools" / "ai-battery" / "battery.mjs")], cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace")
        print(bat.stdout[-3000:])
        if bat.returncode != 0:
            sys.exit("a bateria da IA falhou: corrija antes de lançar (ou use --sem-bateria, sabendo do risco)")
        # todo termo do jogo citado numa perk precisa ter explicação nos dois idiomas
        ter = subprocess.run(["node", str(ROOT / "tools" / "termos.mjs")], cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace")
        print(ter.stdout[-3000:])
        if ter.returncode != 0:
            sys.exit("há termo de perk sem explicação: complete ui/js/terms.js (ou use --sem-bateria)")

    # tabela fixa de números das peças do código curto: acrescenta as peças novas (nunca reordena)
    run(["node", str(ROOT / "tools" / "gen_ids.mjs")])

    set_version(ver)
    build = Path(env_file["BUILD_DIR"])
    home = str(Path.home())
    # o rustc usa o último prefixo que casa: do mais geral para o mais específico
    flags = [f"--remap-path-prefix={home}=C:\\home", f"--remap-path-prefix={home}\\.cargo=C:\\cargo",
             f"--remap-path-prefix={home}\\.rustup=C:\\rustup", f"--remap-path-prefix={build}=C:\\src"]
    sync_build_dir(build)
    env = dict(os.environ, CARGO_ENCODED_RUSTFLAGS="\x1f".join(flags))
    env.pop("CARGO_TARGET_DIR", None)
    run(["cargo", "build", "--release"], cwd=build, env=env)
    exe = build / "target" / "release" / "dbd-builds.exe"
    data = exe.read_bytes()
    if scan(data, ws):
        sys.exit("o EXE tem dado pessoal; nada foi publicado")
    print("EXE limpo:", len(data), "bytes")

    dist = ROOT / "target" / "dist"
    dist.mkdir(parents=True, exist_ok=True)
    shutil.copy2(exe, dist / ASSET)
    sha = hashlib.sha256(data).hexdigest()
    (dist / f"{ASSET}.sha256").write_text(f"{sha}  {ASSET}\n", encoding="ascii")
    print("sha256", sha)
    if env_file.get("COPY_EXE_TO"):
        try:
            shutil.copy2(exe, env_file["COPY_EXE_TO"])
            print("copiado para COPY_EXE_TO")
        except OSError as e:
            print("AVISO: não copiei para COPY_EXE_TO (programa aberto?):", e)
    if dry:
        print("--dry-run: parei antes do GitHub")
        return

    run(["git", "config", "user.name", env_file["GIT_AUTHOR_NAME"]])
    run(["git", "config", "user.email", env_file["GIT_AUTHOR_EMAIL"]])
    run(["git", "add", "-A"])
    run(["git", "commit", "-q", "-m", f"DBD Builds {ver}\n\n{notes}"], check=False)
    run(["git", "tag", "-f", f"v{ver}"])
    pub = env_file["GH_PUBLISH_ACCOUNT"]
    run(["gh", "auth", "switch", "-h", "github.com", "-u", pub])
    try:
        run(["git", "push", "origin", "main"])
        run(["git", "push", "-f", "origin", f"v{ver}"])
        run(["gh", "release", "create", f"v{ver}", str(dist / ASSET), str(dist / f"{ASSET}.sha256"),
             "-R", f"{pub}/DBD-Builds", "--title", f"DBD Builds {ver}", "--notes", notes, "--latest"])
    finally:
        run(["gh", "auth", "switch", "-h", "github.com", "-u", env_file["GH_DEFAULT_ACCOUNT"]], check=False)
    print(f"publicado: https://github.com/{pub}/DBD-Builds/releases/tag/v{ver}")


if __name__ == "__main__":
    main()
