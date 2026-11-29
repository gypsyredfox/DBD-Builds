"""Tiny reader for the literal tables in the wiki's Module:Datatable/Loadout.

Only handles what those tables use: strings, numbers, booleans, nested {...}
lists/maps, and skips anything else (function calls, identifiers) as None.
"""
import re

TOKEN = re.compile(
    r"""\s*(?:
    (?P<comment>--\[\[.*?\]\]|--[^\n]*)
    |(?P<str>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')
    |(?P<num>-?\d+(?:\.\d+)?)
    |(?P<punct>[{}\[\]=,;])
    |(?P<ident>[A-Za-z_][A-Za-z0-9_.:]*(?:\([^()]*\))?)
    |(?P<other>.)
    )""",
    re.S | re.X,
)


def tokenize(src):
    for m in TOKEN.finditer(src):
        kind = m.lastgroup
        if kind == "comment" or kind is None:
            continue
        yield kind, m.group(kind)


class Parser:
    def __init__(self, src):
        self.toks = list(tokenize(src))
        self.i = 0

    def peek(self, k=0):
        j = self.i + k
        return self.toks[j] if j < len(self.toks) else (None, None)

    def next(self):
        t = self.peek()
        self.i += 1
        return t

    def value(self):
        kind, v = self.next()
        if kind == "str":
            return bytes(v[1:-1], "utf-8").decode("unicode_escape").encode("latin-1").decode("utf-8")
        if kind == "num":
            return float(v) if "." in v else int(v)
        if kind == "ident":
            if v == "true":
                return True
            if v == "false":
                return False
            # identifiers / calls possibly followed by .. concatenations: skip expression
            while self.peek()[1] not in (",", ";", "}", None):
                self.next()
            return None
        if v == "{":
            return self.table()
        # unknown: skip to separator
        while self.peek()[1] not in (",", ";", "}", None):
            self.next()
        return None

    def table(self):
        arr, obj = [], {}
        while True:
            kind, v = self.peek()
            if v is None:
                break
            if v == "}":
                self.next()
                break
            if v in (",", ";"):
                self.next()
                continue
            if v == "[":
                self.next()
                key = self.value()
                self.next()  # ]
                self.next()  # =
                obj[key] = self.value()
            elif kind == "ident" and self.peek(1)[1] == "=":
                self.next()
                self.next()
                obj[v] = self.value()
            else:
                val = self.value()
                # swallow string concatenation leftovers
                while self.peek()[1] not in (",", ";", "}", None):
                    self.next()
                arr.append(val)
        if obj and arr:
            for n, a in enumerate(arr, 1):
                obj.setdefault(n, a)
            return obj
        return obj if obj else arr


def read_table(src, name):
    """Return the table assigned to `p.<name> = {` (or `local <name> = {`)."""
    m = re.search(r"(?:^|\n)(?:p\.|local\s+)?" + re.escape(name) + r"\s*=\s*\{", src)
    if not m:
        raise KeyError(name)
    p = Parser(src[m.end():])
    return p.table()
