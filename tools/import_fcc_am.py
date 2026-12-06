#!/usr/bin/env python3
"""Convert an FCC AM Query pipe-delimited export (list=4) into data/am_stations.json.

Usage: python3 tools/import_fcc_am.py <fcc_amq_export.txt> [YYYY-MM-DD]
Source URL: https://transition.fcc.gov/fcc-bin/amq?freq=530&fre2=1700&type=0&list=4&size=9
Keeps licensed (LIC) US stations only; one row per facility with day and night power.
"""
import json, sys, os, re, datetime

def dms(h, d, m, s):
    v = float(d) + float(m) / 60 + float(s) / 3600
    return round(-v if h in ("S", "W") else v, 4)

def kw(s):
    m = re.match(r"([\d.]+)", s or "")
    return float(m.group(1)) if m else 0.0

def title(c):
    out = []
    for w in c.lower().split():
        out.append(w.upper() if w in ("ii", "iii") else (w[:1].upper() + w[1:]))
    s = " ".join(out)
    s = re.sub(r"\bMc([a-z])", lambda m: "Mc" + m.group(1).upper(), s)
    return re.sub(r"-([a-z])", lambda m: "-" + m.group(1).upper(), s)

def main():
    src, day = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else datetime.date.today().isoformat())
    fac = {}
    for line in open(src, encoding="latin-1"):
        if not line.startswith("|"):
            continue
        r = [x.strip() for x in line.split("|")[1:-1]]
        if len(r) < 26 or r[11] != "US" or r[8] != "LIC":
            continue
        hrs = r[4]
        if hrs not in ("DAY", "NIG", "UNL"):
            continue
        try:
            freq = int(r[1].split()[0]); lat = dms(r[18], r[19], r[20], r[21]); lon = dms(r[22], r[23], r[24], r[25])
        except (ValueError, IndexError):
            continue
        key = (r[17], freq)
        f = fac.setdefault(key, {"fac": r[17], "call": r[0], "freq": freq, "city": title(r[9]), "st": r[10],
                                 "lat": lat, "lon": lon, "day": 0.0, "night": 0.0, "cls": r[6], "nce": r[3] == "NCE"})
        p = kw(r[13])
        if hrs in ("DAY", "UNL"):
            f["day"] = max(f["day"], p)
        if hrs in ("NIG", "UNL"):
            f["night"] = max(f["night"], p)
        if r[6] == "A":
            f["cls"] = "A"
    rows = sorted(fac.values(), key=lambda x: (x["freq"], x["st"], x["call"]))
    out = {
        "_note": "Licensed US AM stations from the FCC AM Query (pipe-delimited export). One row per facility: day/night power in kW (0 = not on the air at that time), FCC station class, NCE = noncommercial educational.",
        "source": "https://transition.fcc.gov/fcc-bin/amq?freq=530&fre2=1700&type=0&list=4&size=9",
        "retrieved": day,
        "fields": ["fac", "call", "freq", "city", "st", "lat", "lon", "day", "night", "cls", "nce"],
        "stations": [[x["fac"], x["call"], x["freq"], x["city"], x["st"], x["lat"], x["lon"], x["day"], x["night"], x["cls"], 1 if x["nce"] else 0] for x in rows],
    }
    if len(rows) < 3000:
        sys.exit("Refusing to write: only %d stations parsed (expected 4000+)" % len(rows))
    p = os.path.join(os.path.dirname(__file__), "..", "data", "am_stations.json")
    with open(p, "w") as fh:
        json.dump(out, fh, separators=(",", ":"))
    print("Wrote %d stations to %s" % (len(rows), p))

if __name__ == "__main__":
    main()
