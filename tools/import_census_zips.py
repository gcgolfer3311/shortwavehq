#!/usr/bin/env python3
"""Convert a Census Gazetteer ZCTA national file into data/us_zips.json.

Usage: python3 tools/import_census_zips.py <YYYY_Gaz_zcta_national.txt> <YEAR>
Download: https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html
(ZIP Code Tabulation Areas, national file). Uses each ZCTA's internal point.
"""
import json, os, sys

src, year = sys.argv[1], sys.argv[2]
lines = open(src, encoding="utf-8-sig").read().splitlines()
sep = "|" if "|" in lines[0] else "\t"
head = [h.strip() for h in lines[0].split(sep)]
iz, ila, ilo = head.index("GEOID"), head.index("INTPTLAT"), head.index("INTPTLONG")
z = {}
for ln in lines[1:]:
    c = [x.strip() for x in ln.split(sep)]
    if len(c) <= ilo:
        continue
    try:
        z[c[iz]] = [round(float(c[ila]), 3), round(float(c[ilo]), 3)]
    except ValueError:
        continue
if len(z) < 30000:
    sys.exit("Refusing to write: only %d ZIPs parsed" % len(z))
out = {"_note": "US ZIP code (ZCTA) internal points [lat,lon] from the US Census Bureau %s Gazetteer ZCTA national file, rounded to 3 decimals." % year,
       "source": "https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html", "zips": z}
p = os.path.join(os.path.dirname(__file__), "..", "data", "us_zips.json")
json.dump(out, open(p, "w"), separators=(",", ":"))
print("Wrote %d ZIPs to %s" % (len(z), p))
