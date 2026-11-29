"""Blocks personal data from reaching GitHub.

The words to look for live in .env (PERSONAL_WORDS), which is git-ignored, so
this script itself holds nothing personal.

  python tools/check_personal.py --staged        files staged for commit (pre-commit hook)
  python tools/check_personal.py --tracked       every tracked file
  python tools/check_personal.py --msg FILE      a commit message (commit-msg hook)
  python tools/check_personal.py FILE...         any file, binaries included (UTF-8 and UTF-16)

Also refuses a commit author e-mail that is not a GitHub noreply address.
Exit code 1 when anything is found.
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_env(path=ROOT / ".env"):
    env = {}
    if path.exists():
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                env[k.strip()] = v.strip()
    return env


def words(env):
    return [w.strip() for w in env.get("PERSONAL_WORDS", "").split(",") if w.strip()]


def scan(data: bytes, ws):
    low = data.lower()
    found = []
    for w in ws:
        for enc in (w.lower().encode("utf-8"), w.lower().encode("utf-16-le")):
            if enc and low.find(enc) >= 0:
                found.append(w)
                break
    return found


def git(*args):
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, check=True).stdout


def main():
    env = load_env()
    ws = words(env)
    if not ws:
        sys.exit("check_personal: .env has no PERSONAL_WORDS (copy .env.example to .env and fill it in)")
    a = sys.argv[1:]
    items = []  # (label, bytes)
    if "--staged" in a or "--tracked" in a:
        if "--staged" in a:
            names = git("diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z").decode("utf-8").split("\0")
            items += [(n, git("show", f":{n}")) for n in names if n]
            email = git("config", "user.email").decode().strip()
            if not email.endswith("@users.noreply.github.com"):
                items.append(("git config user.email (not a GitHub noreply address)", b"\x00BAD-EMAIL"))
                ws = ws + ["\x00BAD-EMAIL"]
        else:
            names = git("ls-files", "-z").decode("utf-8").split("\0")
            items += [(n, (ROOT / n).read_bytes()) for n in names if n and (ROOT / n).is_file()]
    elif "--msg" in a:
        f = Path(a[a.index("--msg") + 1])
        items.append(("commit message", f.read_bytes()))
    else:
        items += [(f, Path(f).read_bytes()) for f in a]
    bad = [(label, scan(data, ws)) for label, data in items]
    bad = [(label, hits) for label, hits in bad if hits]
    if bad:
        print("check_personal: BLOCKED - personal data found (words from .env, values not printed):")
        for label, hits in bad:
            print(f"  {label}: {len(hits)} word(s) from the list")
        sys.exit(1)
    print(f"check_personal: clean ({len(items)} item(s))")


if __name__ == "__main__":
    main()
