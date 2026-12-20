import json, hashlib, re, sys, requests
from urllib.parse import urljoin
from bs4 import BeautifulSoup

SOURCES = [
  {"name": "Malibaara", "url": "https://www.malibaara.com/", "sel": "a[href*='emploi']"},
]
SECT = {"Mines": ["mine", "minier", "or "], "BTP": ["btp", "chantier", "génie civil", "construction"],
        "Ingénierie": ["ingénieur", "électri", "mécani", "solaire", "télécom", "technicien"],
        "ONG": ["ong", "projet", "humanitaire", "unicef"], "Administration": ["comptab", "administratif", "financ", "assistant"],
        "Logistique": ["logisti", "transport", "stock"]}

def sector(t):
    t = t.lower()
    for s, ks in SECT.items():
        if any(k in t for k in ks): return s
    return "Autres"

jobs = []
for src in SOURCES:
    try:
        r = requests.get(src["url"], timeout=30, headers={"User-Agent": "Mozilla/5.0 BAARA-AI"})
        soup = BeautifulSoup(r.text, "html.parser")
        for a in soup.select(src["sel"]):
            t = re.sub(r"\s+", " ", a.get_text()).strip()
            href = urljoin(src["url"], a.get("href", ""))
            if len(t) < 8: continue
            jobs.append({"id": hashlib.md5(href.encode()).hexdigest()[:12], "t": t, "c": "Voir annonce", "l": "Mali",
                         "s": sector(t), "x": 0, "k": [], "r": "", "d": "", "src": src["name"], "url": href})
    except Exception as e:
        print("Erreur", src["name"], e, file=sys.stderr)

seen, out = set(), []
for j in jobs:
    key = re.sub(r"\W", "", j["t"].lower())
    if key in seen: continue
    seen.add(key); out.append(j)
if out:
    json.dump(out[:200], open("jobs.json", "w"), ensure_ascii=False, indent=1)
print(len(out), "offres")
