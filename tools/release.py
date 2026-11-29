"""Publishes a new DBD Builds version as a GitHub release (the in-app updater picks it up).

  python tools/release.py 1.2.0 "what changed"
  python tools/release.py 1.2.0 --notes-file notes.txt
  add --dry-run to build and check only (nothing is pushed)

The notes are shown in the app's mandatory update window ("What's new"). Format:
Portuguese first, then an optional line "---en---" and the English part; lines
starting with "- " become list items, "**text**" is bold, "# title" a subheading.

Reads .env (git-ignored, see .env.example): GH_PUBLISH_ACCOUNT, GH_DEFAULT_ACCOUNT,
GIT_AUTHOR_NAME, GIT_AUTHOR_EMAIL, BUILD_DIR, PERSONAL_WORDS and optionally COPY_EXE_TO.

Steps: version in Cargo.toml and tauri.conf.json -> mirror the sources to BUILD_DIR
(Tauri embeds the project path in the EXE) -> cargo build --release there with
--remap-path-prefix -> scan the EXE for PERSONAL_WORDS (stops if any) -> EXE and
.sha256 in target/dist -> commit (hooks scan it again), tag, push, gh release.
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
        sys.exit(f"failed ({r.returncode}): {cmd[0]} {cmd[1] if len(cmd) > 1 else ''}")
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
        sys.exit("write what changed: the notes are shown to every user in the update window")
    env_file = load_env()
    need = ["GH_PUBLISH_ACCOUNT", "GH_DEFAULT_ACCOUNT", "GIT_AUTHOR_NAME", "GIT_AUTHOR_EMAIL", "BUILD_DIR", "PERSONAL_WORDS"]
    miss = [k for k in need if not env_file.get(k)]
    if miss:
        sys.exit("missing in .env: " + ", ".join(miss))
    ws = words(env_file)
    if scan(notes.encode("utf-8"), ws):
        sys.exit("the release notes contain personal data")

    set_version(ver)
    build = Path(env_file["BUILD_DIR"])
    home = str(Path.home())
    # rustc uses the last prefix that matches: general first, specific last
    flags = [f"--remap-path-prefix={home}=C:\\home", f"--remap-path-prefix={home}\\.cargo=C:\\cargo",
             f"--remap-path-prefix={home}\\.rustup=C:\\rustup", f"--remap-path-prefix={build}=C:\\src"]
    sync_build_dir(build)
    env = dict(os.environ, CARGO_ENCODED_RUSTFLAGS="\x1f".join(flags))
    env.pop("CARGO_TARGET_DIR", None)
    run(["cargo", "build", "--release"], cwd=build, env=env)
    exe = build / "target" / "release" / "dbd-builds.exe"
    data = exe.read_bytes()
    if scan(data, ws):
        sys.exit("the EXE contains personal data; nothing was published")
    print("EXE clean:", len(data), "bytes")

    dist = ROOT / "target" / "dist"
    dist.mkdir(parents=True, exist_ok=True)
    shutil.copy2(exe, dist / ASSET)
    sha = hashlib.sha256(data).hexdigest()
    (dist / f"{ASSET}.sha256").write_text(f"{sha}  {ASSET}\n", encoding="ascii")
    print("sha256", sha)
    if env_file.get("COPY_EXE_TO"):
        try:
            shutil.copy2(exe, env_file["COPY_EXE_TO"])
            print("copied to COPY_EXE_TO")
        except OSError as e:
            print("WARNING: could not copy to COPY_EXE_TO (program open?):", e)
    if dry:
        print("--dry-run: stopped before GitHub")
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
    print(f"published: https://github.com/{pub}/DBD-Builds/releases/tag/v{ver}")


if __name__ == "__main__":
    main()
