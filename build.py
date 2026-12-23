"""Junta src/*.js e src/page.html em um único index.html."""
from pathlib import Path
r = Path(__file__).parent
js = "\n".join((r / "src" / f).read_text("utf-8") for f in ("engine.js", "pieces.js", "models.js", "arena.js", "audio.js", "game.js"))
out = (r / "src" / "page.html").read_text("utf-8").replace("/*JS*/", js)
(r / "index.html").write_text(out, "utf-8")
print(len(out) // 1024, "KB")
