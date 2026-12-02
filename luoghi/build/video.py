"""Video della linea del tempo per la home del sito (sito/video/linea-del-tempo.mp4).

Apre la mappa in «modalità video» (mappa/index.html?video=1), fotografa un fotogramma per ogni anno
dal 1880 al 2027 e monta il video con ffmpeg. Va rilanciato quando cambiano i luoghi o le fasi:

    python luoghi/build/build.py      # rigenera la mappa con i dati aggiornati
    python luoghi/build/video.py      # rigenera il video e l'immagine di copertina

Servono Chrome (o Chromium), il pacchetto Python «playwright» e ffmpeg. Gli sfondi della mappa sono
di OpenStreetMap: la scritta «© OpenStreetMap contributors» resta sempre visibile nel video.
"""
import asyncio, os, shutil, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MAPPA = ROOT / "mappa" / "index.html"
OUT = ROOT / "sito" / "video"
ANNI = range(1880, 2028)
SEC_ANNO = 0.2          # durata di ogni anno
SEC_INIZIO, SEC_FINE = 1.5, 3.0
W, H = 1280, 720

async def fotogrammi(cartella):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        exe = os.environ.get("CHROME") or shutil.which("google-chrome") or shutil.which("chromium")
        px = os.environ.get("HTTPS_PROXY")
        b = await p.chromium.launch(executable_path=exe, args=["--no-sandbox"],
                                    proxy={"server": px, "bypass": "localhost"} if px else None)
        pg = await b.new_page(viewport={"width": W, "height": H})
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        await pg.goto(MAPPA.as_uri() + "?video=1", wait_until="networkidle")
        await pg.wait_for_timeout(3000)  # sfondi della mappa caricati
        files = []
        for a in ANNI:
            await pg.evaluate(f"videoAnno({a})")
            await pg.wait_for_timeout(60)
            f = Path(cartella) / f"{a}.jpg"
            await pg.screenshot(path=str(f), type="jpeg", quality=92)
            files.append((a, f))
        await b.close()
        if err:
            sys.exit("Errori nella pagina: " + "; ".join(err))
        return files

def monta(files, cartella):
    lista = Path(cartella) / "lista.txt"
    righe = []
    for i, (a, f) in enumerate(files):
        d = SEC_ANNO + (SEC_INIZIO if i == 0 else 0) + (SEC_FINE if i == len(files) - 1 else 0)
        righe += [f"file '{f}'", f"duration {d:.3f}"]
    righe.append(f"file '{files[-1][1]}'")  # il concat vuole l'ultimo file ripetuto
    lista.write_text("\n".join(righe) + "\n")
    OUT.mkdir(parents=True, exist_ok=True)
    tmp = OUT / "linea-del-tempo.tmp.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lista),
                    "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-preset", "veryfast", "-crf", "26",
                    "-movflags", "+faststart", "-an", str(tmp)], check=True)
    tmp.rename(OUT / "linea-del-tempo.mp4")
    shutil.copy(files[-1][1], OUT / "linea-del-tempo.jpg")   # copertina: l'ultimo anno

if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as d:
        files = asyncio.run(fotogrammi(d))
        monta(files, d)
    for f in ("linea-del-tempo.mp4", "linea-del-tempo.jpg"):
        print(f, round((OUT / f).stat().st_size / 1024), "KB")
