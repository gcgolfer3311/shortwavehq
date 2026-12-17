#!/usr/bin/env python3
"""Convert ISED Canada's Broadcasting Database (baserad.zip, amstatio.dbf) into
data/am_stations_ca.json: Canadian AM stations listed as operational.

Usage: python3 tools/import_ised_am.py <path/to/amstatio.dbf> [YYYY-MM-DD]
Source: ISED Spectrum Management, Broadcasting Data (baserad.zip).
Keeps only Canadian records with STATUS2 = OP and BANNER = O (operational).
Allotments (AL), deleted/ex records (XO) and US/Mexican/Cuban notifications are dropped.
Needs: pip install dbfread
"""
import json, sys, os, datetime
from dbfread import DBF

CAN = {"AB", "BC", "MB", "NB", "NL", "NS", "NT", "NU", "ON", "PE", "QC", "SK", "YT"}

def dms(v):
    v = int(v or 0)
    d, rem = divmod(v, 10000)
    m, s = divmod(rem, 100)
    return d + m / 60 + s / 3600

def main():
    src = sys.argv[1]
    day = sys.argv[2] if len(sys.argv) > 2 else datetime.date.today().isoformat()
    rows, seen = [], set()
    for r in DBF(src, encoding="latin-1"):
        if r["PROVINCE"] not in CAN or r["STATUS2"] != "OP" or r["BANNER"] != "O":
            continue
        call, freq = (r["CALL_SIGN"] or "").strip(), int(r["FREQUENCY"] or 0)
        lat, lon = dms(r["LATITUDE"]), -dms(r["LONGITUDE"])
        if not call or not (530 <= freq <= 1700) or not (41 < lat < 84) or not (-142 < lon < -52):
            continue
        key = (call, freq)
        if key in seen:
            continue
        seen.add(key)
        cls = (r["CLASS"] or "").strip()
        rows.append([call, call, freq, (r["CITY"] or "").strip(), r["PROVINCE"], round(lat, 4), round(lon, 4),
                     round((r["POWERDAY"] or 0) / 1000, 3), round((r["POWERNIGHT"] or 0) / 1000, 3),
                     cls if cls in ("A", "B", "C", "LP") else "", 0])
    rows.sort(key=lambda x: (x[2], x[4], x[1]))
    if len(rows) < 100:
        sys.exit("Refusing to write: only %d Canadian stations parsed (expected 150+)" % len(rows))
    out = {
        "_note": "Canadian AM stations listed as operational (status OP, banner O) in ISED's Broadcasting Database. Power in kW. Class LP = low power.",
        "source": "https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/broadcasting-data",
        "licence": "Contains information licensed under the Open Government Licence - Canada.",
        "retrieved": day,
        "fields": ["id", "call", "freq", "city", "prov", "lat", "lon", "day", "night", "cls", "nce"],
        "stations": rows,
    }
    p = os.path.join(os.path.dirname(__file__), "..", "data", "am_stations_ca.json")
    with open(p, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
    print("Wrote %d Canadian AM stations to %s" % (len(rows), p))

if __name__ == "__main__":
    main()
