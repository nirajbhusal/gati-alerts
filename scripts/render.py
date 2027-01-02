#!/usr/bin/env python3
"""Build-time renderer (run after scripts/build.py). Reads data/alerts.json and writes:
  alerts/<identifier>/index.html   static permalink with OG meta and share buttons
  alerts/<identifier>/share.png    1200x630 share image
  lite/index.html                  text-only page, no JS, no fonts, under 30 KB
  stories/img/<identifier>.png     1080x1920 story card with QR to the permalink
  stories/qr/<identifier>.svg      QR code to the permalink, used by /stories/
  patro/gati.ics                   iCalendar of the cited holidays in data/calendar.json
  share/today.png, today-square.png  the daily "Nepal today" infographic card
Everything shown comes from the CAP message: headline, agency, source link, source time.
Nothing is invented. Usage: python scripts/render.py
"""
import json, pathlib, datetime as dt, html, urllib.parse, textwrap, re
from PIL import Image, ImageDraw, ImageFont
import io, segno
import road_status

ROOT = pathlib.Path(__file__).resolve().parent.parent
from country import SITE
FONT = ROOT / "scripts/fonts"
NPT = dt.timezone(dt.timedelta(hours=5, minutes=45))
DEV = str.maketrans("0123456789", "०१२३४५६७८९")
MON_NE = ["जनवरी","फेब्रुअरी","मार्च","अप्रिल","मे","जुन","जुलाई","अगस्ट","सेप्टेम्बर","अक्टोबर","नोभेम्बर","डिसेम्बर"]
MON_EN = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
SEV = {"Extreme": ("अत्यन्त गम्भीर", "Extreme", "⬢", "#8E1B14"), "Severe": ("गम्भीर", "Severe", "▲", "#D93025"),
       "Moderate": ("मध्यम", "Moderate", "◆", "#F28C1E"), "Minor": ("सामान्य", "Minor", "●", "#F2C94C"),
       "Unknown": ("सूचना", "Info", "ℹ", "#8F9BB3")}
TRUST = {"Official": ("आधिकारिक", "Official", "🛡"), "Verified": ("प्रमाणित", "Verified", "✓"), "Reported": ("रिपोर्ट गरिएको", "Reported", "❝"),
         "Unverified": ("पुष्टि नभएको", "Unverified", "◌"), "Corrected": ("सच्याइएको", "Corrected", "✎"), "Retracted": ("फिर्ता लिइएको", "Retracted", "✕")}
MT = {"Alert": ("मूल सूचना", "Original"), "Update": ("अद्यावधिक", "Update"), "Cancel": ("रद्द", "Cancel")}
e = html.escape


def npt(iso, lang):
    d = dt.datetime.fromisoformat(iso).astimezone(NPT)
    if lang == "ne":
        return f"{MON_NE[d.month-1]} {d.day}, {d.year} · {d.hour}:{d.minute:02d}".translate(DEV) + " NPT"
    h = d.hour % 12 or 12
    return f"{d.day} {MON_EN[d.month-1]} {d.year} · {h}:{d.minute:02d} {'PM' if d.hour >= 12 else 'AM'} NPT"


def b(ne, en):
    return f'<span class="ne-only">{ne}</span><span class="en-only">{en}</span>'


def agency(i):
    return i["senderName"].split(" — ")[0].split(" · ")[0]


def src_time(a, i):
    return i["params"].get("gati:sourceTime") or a["sent"]


def is_active(a, now):
    return dt.datetime.fromisoformat(a["expires"]) > now and not a.get("supersededBy") and a["msgType"] != "Cancel"


# ---------- images ----------
def font(w, size):
    return ImageFont.truetype(str(FONT / f"Mukta-{w}.ttf"), size, layout_engine=ImageFont.Layout.RAQM)


def wrap(draw, text, f, width, max_lines):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=f) <= width:
            cur = t
        else:
            if cur: lines.append(cur)
            cur = w
    if cur: lines.append(cur)
    if len(lines) > max_lines:
        lines = lines[:max_lines]
        while draw.textlength(lines[-1] + " …", font=f) > width and " " in lines[-1]:
            lines[-1] = lines[-1].rsplit(" ", 1)[0]
        lines[-1] += " …"
    return lines


def pill(draw, xy, text, f, fill, color="#fff", pad=14):
    x, y = xy
    w = draw.textlength(text, font=f)
    h = f.size + 14
    draw.rounded_rectangle([x, y, x + w + 2 * pad, y + h], radius=h // 2, fill=fill)
    draw.text((x + pad, y + 3), text, font=f, fill=color)
    return x + w + 2 * pad + 12


def logo(im, xy, h, white=True):
    """Paste the official horizontal Gati logo (white wordmark on dark, dark wordmark on light)."""
    lg = Image.open(ROOT / "assets/img/brand" / ("logo-h-white.png" if white else "logo-h.png")).convert("RGBA")
    lg = lg.resize((round(lg.width * h / lg.height), h), Image.LANCZOS)
    im.paste(lg, xy, lg)


def share_png(a, out, now):
    W, H = 1200, 630
    ne, en = a["info"]["ne"], a["info"]["en"]
    s = SEV.get(a["severity"], SEV["Unknown"])
    im = Image.new("RGB", (W, H), "#0B1424")
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 22, H], fill=s[3])
    logo(im, (60, 30), 64)
    d.text((230, 52), "सही सूचना, सही समयमा । · The right alert, right on time.", font=font("Regular", 24), fill="#7FD1D8")
    x = 60
    sevc = "#14202B" if a["severity"] == "Minor" else "#fff"
    x = pill(d, (x, 140), f"{s[0]} · {s[1]}", font("Bold", 26), s[3], sevc)
    t = TRUST.get(a["trust"])
    if t: x = pill(d, (x, 140), f"{t[0]} · {t[1]}", font("SemiBold", 26), "#0F7C86")
    if a.get("state") in TRUST:
        x = pill(d, (x, 140), f"{TRUST[a['state']][0]} · {TRUST[a['state']][1]}", font("SemiBold", 26), "#6b3fa0")
    if not is_active(a, now):
        pill(d, (x, 140), "म्याद सकियो · Expired" if dt.datetime.fromisoformat(a["expires"]) <= now else "पछि अद्यावधिक · Superseded",
             font("SemiBold", 26), "#4A5A6A")
    y = 205
    for ln in wrap(d, ne["headline"], font("Bold", 50), W - 120, 3):
        d.text((60, y), ln, font=font("Bold", 50), fill="#FFFFFF"); y += 66
    y += 6
    for ln in wrap(d, en["headline"], font("Regular", 30), W - 120, 2):
        d.text((60, y), ln, font=font("Regular", 30), fill="#D5DEE7"); y += 40
    d.line([60, H - 112, W - 60, H - 112], fill="#2C4A6B", width=2)
    d.text((60, H - 100), f"स्रोत: {agency(ne)} · {npt(src_time(a, ne), 'ne')}", font=font("SemiBold", 26), fill="#FFFFFF")
    d.text((W - 60, H - 100), "gatialerts.com", font=font("SemiBold", 24), fill="#7FD1D8", anchor="ra")
    d.text((60, H - 60), "गतिले आधिकारिक स्रोत मात्र प्रसारण गर्छ · Gati relays official sources",
           font=font("Regular", 22), fill="#7FD1D8")
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, optimize=True)


def story_png(a, out, now):
    """1080x1920 (9:16) story card: severity colour, trust label, source and time, QR to the permalink."""
    W, H = 1080, 1920
    ne, en = a["info"]["ne"], a["info"]["en"]
    s = SEV.get(a["severity"], SEV["Unknown"])
    url = f"{SITE}alerts/{a['identifier']}/"
    im = Image.new("RGB", (W, H), "#0B1424")
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 300], fill=s[3])
    fg = "#14202B" if a["severity"] == "Minor" else "#FFFFFF"
    logo(im, (70, 40), 96, white=a["severity"] != "Minor")
    d.text((70, 150), f"{s[0]} · {s[1]}", font=font("Bold", 60), fill=fg)
    y = 350
    t = TRUST.get(a["trust"])
    x = 70
    if t: x = pill(d, (x, y), f"{t[0]} · {t[1]}", font("SemiBold", 40), "#0F7C86", pad=22)
    if a.get("state") in TRUST:
        pill(d, (x, y), f"{TRUST[a['state']][0]} · {TRUST[a['state']][1]}", font("SemiBold", 40), "#6b3fa0", pad=22)
    if not is_active(a, now):
        pill(d, (70, y + 80), "म्याद सकियो वा अद्यावधिक · Expired or superseded", font("SemiBold", 36), "#4A5A6A", pad=22)
    y = 520
    for ln in wrap(d, ne["headline"], font("Bold", 78), W - 140, 6):
        d.text((70, y), ln, font=font("Bold", 78), fill="#FFFFFF"); y += 104
    y += 24
    for ln in wrap(d, en["headline"], font("Regular", 46), W - 140, 4):
        if y > H - 640: break
        d.text((70, y), ln, font=font("Regular", 46), fill="#D5DEE7"); y += 62
    y += 30
    areas = " · ".join(x["ne"] for x in a["areas"]) or " · ".join(x["desc"] for x in ne["areas"])
    for ln in wrap(d, "स्थान: " + areas, font("Regular", 40), W - 140, 2):
        if y > H - 620: break
        d.text((70, y), ln, font=font("Regular", 40), fill="#7FD1D8"); y += 56
    # footer: source, time, QR
    qr = segno.make(url, error="m")
    buf = io.BytesIO(); qr.save(buf, kind="png", scale=10, border=2, dark="#0B1424", light="#FFFFFF")
    q = Image.open(buf).convert("RGB").resize((340, 340), Image.NEAREST)
    im.paste(q, (W - 70 - 340, H - 560))
    fy = H - 560
    d.text((70, fy), "स्रोत / Source", font=font("Regular", 34), fill="#7FD1D8")
    for ln in wrap(d, agency(ne), font("Bold", 44), 560, 2):
        fy += 56; d.text((70, fy), ln, font=font("Bold", 44), fill="#FFFFFF")
    fy += 80; d.text((70, fy), "स्रोतको समय / Source time", font=font("Regular", 34), fill="#7FD1D8")
    fy += 50; d.text((70, fy), npt(src_time(a, ne), "ne"), font=font("SemiBold", 38), fill="#FFFFFF")
    fy += 50; d.text((70, fy), npt(src_time(a, en), "en"), font=font("Regular", 34), fill="#D5DEE7")
    d.text((W - 70 - 340, H - 210), "पूरा सूचना / Full notice", font=font("Regular", 30), fill="#7FD1D8")
    d.line([70, H - 150, W - 70, H - 150], fill="#2C4A6B", width=3)
    d.text((70, H - 130), "गतिले आधिकारिक स्रोत मात्र प्रसारण गर्छ। मूल स्रोत हेर्नुहोस्।", font=font("Regular", 34), fill="#FFFFFF")
    d.text((70, H - 80), "Gati relays official sources. Emergency: 100 · 1234", font=font("Regular", 30), fill="#7FD1D8")
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, optimize=True)
    qdir = ROOT / "stories/qr"; qdir.mkdir(parents=True, exist_ok=True)
    qr.save(str(qdir / (a["identifier"] + ".svg")), scale=4, border=2, dark="#0B1424", light="#FFFFFF", xmldecl=False)


# ---------- permalink pages ----------
def today_card(alerts, now):
    """The daily "Nepal today" infographic: district map, DHM warning strip, rivers, roads and measured rain.
    Written to share/today.png (1200x630) and share/today-square.png (1080x1080). Every figure names its agency;
    agencies are never added together. Skipped quietly if a data file is missing."""
    def load(name):
        try:
            return json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))
        except Exception:
            return None
    geo, wx, rv, rd = load("districts.geojson"), load("weather.json"), load("rivers.json"), load("roads.json")
    if not geo:
        return
    rank = {"Extreme": 4, "Severe": 3, "Moderate": 2, "Minor": 1}
    top = {}
    for a in alerts:
        if a["trust"] == "Official" and is_active(a, now):
            for c in a.get("districts") or []:
                if rank.get(a["severity"], 0) > rank.get(top.get(c), 0):
                    top[c] = a["severity"]
    LV = {"green": ("#2E8B57", "सतर्कता छैन", "No alert"), "yellow": ("#F5D90A", "अद्यावधिक रहनुहोस्", "Be updated"),
          "orange": ("#F28C1E", "सतर्क रहनुहोस्", "Be prepared"), "red": ("#D93025", "कारबाही गर्नुहोस्", "Take action")}
    local = now.astimezone(NPT)
    stamp = f"{local.day} {MON_EN[local.month - 1]} {local.year}, {local.strftime('%I:%M %p').lstrip('0')} NPT"

    AGENCY_SHORT = {"hydrology.gov.np": "DHM", "dhm.gov.np": "DHM", "ndrrma.gov.np": "NDRRMA", "neoc.moha.gov.np": "NEOC", "nepalpolice.gov.np": "नेपाल प्रहरी",
                    "bipadportal.gov.np": "BIPAD", "seismonepal.gov.np": "NSC", "earthquake.usgs.gov": "USGS", "nirajbhusal.github.io": "गति (प्रमाणित)"}
    short = lambda t: re.split(r"\s*\(|,", t)[0].strip()   # "10 Nov (Kartik 24), readings 8:40…" -> "10 Nov": the long form was cut off with "…"
    today = local.strftime("%Y-%m-%d")

    def draw_card(W, H, out):
        im = Image.new("RGB", (W, H), "#0B1424"); d = ImageDraw.Draw(im)
        sq = H > 800
        pad = 56
        logo(im, (pad, 44), 76)
        d.text((pad + 190, 44), "नेपाल आज", font=font("Bold", 46), fill="#FFFFFF")
        bs_today = next((dd.get("bs") for dd in ((wx or {}).get("bulletin5") or {}).get("days", []) if dd.get("ad") == today), "")
        d.text((pad + 190, 100), ("Nepal today · " + (bs_today + " · " if bs_today else "") + stamp), font=font("Regular", 24), fill="#C9D3DF")
        # map
        mw = 640 if sq else 470
        x0, y0, x1, y1 = 80.0, 26.3, 88.25, 30.48
        k = mw / (x1 - x0); mh = (y1 - y0) * k * 1.12
        mx, my = ((W - mw) // 2 if sq else pad), 160
        for f in geo["features"]:
            g = f["geometry"]; polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
            col = SEV[top[f["properties"]["code"]]][3] if f["properties"]["code"] in top else "#2B3A57"
            for poly in polys:
                pts = [(mx + (x - x0) * k, my + (y1 - y) * k * 1.12) for x, y in poly[0]]
                if len(pts) > 2:
                    d.polygon(pts, fill=col, outline="#0B1424")
        named = len(top)
        nm = {f["properties"]["code"]: f["properties"] for f in geo["features"]}
        who = sorted(top, key=lambda c: -rank.get(top[c], 0))
        names_ne = ": " + ", ".join(nm[c]["ne"] for c in who if c in nm) if 0 < named <= 4 else ""   # name the coloured districts; the map alone does not say which they are
        names_en = ": " + ", ".join(nm[c]["en"] for c in who if c in nm) if 0 < named <= 4 else ""
        cap = (f"{named} जिल्लामा सक्रिय आधिकारिक सूचना".translate(DEV) + names_ne if named else "कुनै जिल्लालाई नाम लिएर सक्रिय आधिकारिक सूचना छैन") + " · " + (f"{named} district{'s' if named != 1 else ''} named in an active official alert" + names_en if named else "No district is named in an active official alert")
        for n, ln in enumerate(wrap(d, cap, font("Regular", 18), W - 2 * pad if sq else mw, 3)):
            d.text((pad if sq else mx, my + mh + 8 + n * 24), ln, font=font("Regular", 18), fill="#9AA6BE")
        # the alerts in force, most severe first: what the coloured districts are about
        act = sorted([x for x in alerts if x["trust"] in ("Official", "Verified") and is_active(x, now) and (x.get("districts") or [])],
                     key=lambda x: (-rank.get(x["severity"], 0), x["sent"]), reverse=False)
        ay = my + mh + 8 + 24 * len(wrap(d, cap, font("Regular", 18), W - 2 * pad if sq else mw, 3)) + 8
        aw = W - 2 * pad if sq else mw
        for x in act[: (3 if sq else 2)]:
            if ay + 26 > H - 84:
                break
            col = SEV.get(x["severity"], SEV["Minor"])[3]
            d.ellipse([pad if sq else mx, ay + 8, (pad if sq else mx) + 11, ay + 19], fill=col)
            ag = AGENCY_SHORT.get(x["sender"], x["sender"])
            line = wrap(d, ag + ": " + ((x.get("info") or {}).get("ne") or {}).get("headline", ""), font("SemiBold", 18), aw - 20, 1)
            if line:
                d.text(((pad if sq else mx) + 20, ay), line[0], font=font("SemiBold", 18), fill="#E8EDF4")
            ay += 27
        map_bottom = ay
        # facts
        fx = pad if sq else mx + mw + 44
        fy = map_bottom + 22 if sq else 160
        fw = (W - 2 * pad) if sq else W - fx - pad
        y = fy
        b5 = (wx or {}).get("bulletin5")
        if b5 and b5.get("days"):
            d.text((fx, y), "DHM · मौसम सतर्कता, ५ दिन · 5-day weather alert", font=font("SemiBold", 19), fill="#7FD1D8")
            cw = min(110 if sq else 92, (fw - 4 * 8) // 5)
            for n, dayx in enumerate(b5["days"][:5]):
                c = LV.get(dayx["level"], LV["green"])
                bx = fx + n * (cw + 8)
                d.rounded_rectangle([bx, y + 34, bx + cw, y + 34 + 56], radius=10, fill="#121C30", outline="#FFFFFF" if dayx["ad"] == today else "#24314A", width=2 if dayx["ad"] == today else 1)
                d.rounded_rectangle([bx, y + 34, bx + cw, y + 34 + 12], radius=6, fill=c[0])
                lab = str(int(dayx["ad"][8:])) + " " + MON_EN[int(dayx["ad"][5:7]) - 1]
                d.text((bx + cw / 2, y + 34 + 35), lab, font=font("SemiBold", 20), fill="#FFFFFF", anchor="mm")
            worst = next((l for l in ("red", "orange", "yellow") if any(x["level"] == l for x in b5["days"])), "green")
            wd = ", ".join(str(int(x["ad"][8:])) + " " + MON_EN[int(x["ad"][5:7]) - 1] for x in b5["days"][:5] if x["level"] == worst)   # say which day carries the warning
            d.text((fx, y + 96), (wd + ": " if worst != "green" else "") + LV[worst][1] + " · " + (LV[worst][2] if worst != "green" else "No alert on all five days"), font=font("Bold", 22), fill="#FFFFFF")
            y += 138
        # four compact tiles, two by two: rivers, roads, measured rain, latest earthquake
        tiles = []
        if rv and rv.get("gauges"):
            hot = sum(1 for g in rv["gauges"] if g["level"] >= g["warning"]); n = len(rv["gauges"])
            tiles.append(("DHM · नदी · Rivers", (f"{hot}/{n} सतर्कता तहमाथि" if hot else f"{n}/{n} सतर्कता तहमुनि").translate(DEV),
                          (f"{hot} of {n} gauges above alert" if hot else f"All {n} gauges below alert") + " · " + short(rv.get("as_of_en", "")), "#D93025" if hot else "#2E8B57"))
        if rd and rd.get("routes"):
            c = lambda st: sum(1 for r in rd["routes"] if r["status"] == st)
            tiles.append(("प्रहरी, सडक विभाग · Roads", f"{c('blocked')} बन्द · {c('oneway')} एकतर्फी".translate(DEV),
                          f"{c('blocked')} closed, {c('oneway')} one-way · " + short(rd.get("as_of_en", "")), "#D93025" if c("blocked") else "#F28C1E" if c("oneway") else "#2E8B57"))
        o = (wx or {}).get("station_obs")
        if o and o.get("stations"):
            wet = sorted([s for s in o["stations"] if (s.get("rain_mm") or 0) > 0], key=lambda s: -s["rain_mm"])
            when = dt.datetime.fromisoformat(o["issued"]); wtxt = f"{when.day} {MON_EN[when.month - 1]}"
            tiles.append(("DHM · नापिएको वर्षा · Rain", (f"{wet[0]['ne']} {wet[0]['rain_mm']} मि.मि.".translate(DEV) if wet else "कुनै केन्द्रमा वर्षा छैन"),
                          (f"Rain at {len(wet)} of {len(o['stations'])} stations" if wet else f"No rain at {len(o['stations'])} stations") + f" · {wtxt}", "#1a73e8" if wet else "#2E8B57"))
        if o and o.get("stations"):
            hi = max((x for x in o["stations"] if x.get("tmax_c") is not None), key=lambda x: x["tmax_c"], default=None)
            lo = min((x for x in o["stations"] if x.get("tmin_c") is not None), key=lambda x: x["tmin_c"], default=None)
            if hi and lo:
                nm_s = lambda x: x["en"].replace(" Airport", "")
                tiles.append(("DHM · तापक्रम · Temperature", f"अधिकतम {hi['tmax_c']:g}° · न्यूनतम {lo['tmin_c']:g}°".translate(DEV),
                              f"Warmest {nm_s(hi)}, coldest {nm_s(lo)}", "#E8590C"))
        fc = ((wx or {}).get("forecast24") or {}).get("country") or {}
        if fc.get("analysis_ne"):
            big = re.sub(r"\s*रहेको छ$", "", re.sub(r"^हाल\s+नेपालमा\s+", "", fc["analysis_ne"].rstrip(" ।")))   # keep the system, drop "currently over Nepal there is"
            small = re.sub(r"^(Currently,?\s+there is|The country is currently under the|Currently,?)\s+", "", fc.get("analysis_en", "")).strip()
            tiles.append(("DHM · मौसम प्रणाली · Weather system", big, small[:1].upper() + small[1:], "#0284C7"))
        qk = sorted([x for x in alerts if x.get("hazard") == "earthquake" and x["trust"] == "Official"], key=lambda x: x["sent"], reverse=True)
        if qk:
            q = qk[0]; qi = (q.get("info") or {}); mag = ((qi.get("en") or {}).get("params") or {}).get("gati:magnitude", "")
            qt = dt.datetime.fromisoformat(q["sent"]); ag = AGENCY_SHORT.get(q["sender"], q["sender"])
            where_ne = ", ".join(nm[c]["ne"] for c in (q.get("districts") or [])[:1] if c in nm)
            where_en = ", ".join(nm[c]["en"] for c in (q.get("districts") or [])[:1] if c in nm)
            tiles.append((f"{ag} · पछिल्लो भूकम्प · Earthquake", (mag.translate(DEV) + (" · " + where_ne if where_ne else "")).strip(" ·") or "भूकम्प",
                          f"{mag}{', ' + where_en if where_en else ''} · {qt.day} {MON_EN[qt.month - 1]}, {qt.strftime('%I:%M %p').lstrip('0')}", "#5E35B1"))
        cols = 2; gap = 10; tw = (fw - gap * (cols - 1)) // cols; th = 74 if not sq else 84
        for n, (head, big, small, col) in enumerate(tiles[:6]):
            tx, ty = fx + (n % cols) * (tw + gap), y + (n // cols) * (th + 8)
            if ty + th > H - 84:
                break
            d.rounded_rectangle([tx, ty, tx + tw, ty + th], radius=12, fill="#121C30", outline="#24314A")
            d.rounded_rectangle([tx, ty, tx + 6, ty + th], radius=3, fill=col)
            d.text((tx + 16, ty + (7 if sq else 4)), wrap(d, head, font("SemiBold", 15), tw - 26, 1)[0], font=font("SemiBold", 15), fill="#7FD1D8")
            d.text((tx + 16, ty + (26 if sq else 21)), wrap(d, big, font("Bold", 23 if sq else 21), tw - 26, 1)[0], font=font("Bold", 23 if sq else 21), fill="#FFFFFF")
            d.text((tx + 16, ty + (58 if sq else 50)), wrap(d, small, font("Regular", 15), tw - 26, 1)[0], font=font("Regular", 15), fill="#C9D3DF")
        d.line([pad, H - 78, W - pad, H - 78], fill="#24314A", width=2)
        d.text((pad, H - 64), "गतिले आधिकारिक स्रोत मात्र प्रसारण गर्छ; यो सतर्कता सूचना होइन। · Gati relays official sources; this is not an alert.", font=font("Regular", 18 if not sq else 17), fill="#C9D3DF")
        d.text((pad, H - 36), SITE.replace("https://", "").rstrip("/"), font=font("SemiBold", 19), fill="#7FD1D8")
        out.parent.mkdir(parents=True, exist_ok=True)
        im.save(out, optimize=True)

    draw_card(1200, 630, ROOT / "share/today.png")
    draw_card(1080, 1080, ROOT / "share/today-square.png")
    print("today card written")


def share_buttons(url, text):
    u, tx = urllib.parse.quote(url, safe=""), urllib.parse.quote(text, safe="")
    links = [("Viber", f"viber://forward?text={tx}%20{u}"), ("Facebook", f"https://www.facebook.com/sharer/sharer.php?u={u}"),
             ("X", f"https://x.com/intent/post?text={tx}&url={u}"), ("WhatsApp", f"https://wa.me/?text={tx}%20{u}"),
             ("Telegram", f"https://t.me/share/url?url={u}&text={tx}")]
    a = "".join(f'<a class="sbtn" href="{e(h)}" target="_blank" rel="noopener">{n}</a>' for n, h in links if n != "Telegram")
    return (f'<div class="share" aria-label="Share"><button class="shbtn" type="button" data-share="{e(url)}" data-text="{e(text)}">'
            f'{b("सेयर गर्नुहोस्", "Share")}</button><noscript>{a}</noscript></div>')


def permalink(a, by, now):
    ident = a["identifier"]
    url = f"{SITE}alerts/{ident}/"
    ne, en = a["info"]["ne"], a["info"]["en"]
    s = SEV.get(a["severity"], SEV["Unknown"])
    active = is_active(a, now)
    expired = dt.datetime.fromisoformat(a["expires"]) <= now

    def L(k, i):
        return i.get(k) or ""

    chips = f'<span class="sev sev-{a["severity"] if a["severity"] in SEV else "Unknown"}"><span aria-hidden="true">{s[2]}</span>{b(s[0], s[1])}</span>'
    if a["trust"] in TRUST:
        t = TRUST[a["trust"]]; chips += f'<span class="trust t-{a["trust"]}"><span aria-hidden="true">{t[2]}</span>{b(t[0], t[1])}</span>'
    if a.get("state") in TRUST:
        t = TRUST[a["state"]]; chips += f'<span class="trust t-{a["state"]}"><span aria-hidden="true">{t[2]}</span>{b(t[0], t[1])}</span>'
    chips += f'<span class="tag{" exp" if not active else ""}">{b("चालु", "Active") if active else (b("म्याद सकियो", "Expired") if expired else b("पछि अद्यावधिक भयो", "Superseded"))}</span>'
    chain = ""
    if a.get("chain"):
        steps = []
        for k, c in enumerate(a["chain"]):
            lab = b(f"{str(k+1).translate(DEV)}. {MT[c['msgType']][0]}", f"{k+1}. {MT[c['msgType']][1]}") + \
                  f' <span class="meta">{b(npt(c["sent"], "ne"), npt(c["sent"], "en"))}</span>'
            steps.append(f'<strong aria-current="true">{lab}</strong>' if c["id"] == ident else f'<a href="../{e(c["id"])}/">{lab}</a>')
        chain = f'<div class="vchain">🔗 {b("संस्करण", "Versions")}: {" → ".join(steps)}</div>'
        if a.get("supersededBy"):
            chain += f'<p class="meta"><a href="../{e(a["supersededBy"])}/">{b("यो सूचना पछि अद्यावधिक भएको छ। पछिल्लो संस्करण हेर्नुहोस्।", "This notice was later updated. See the latest version.")}</a></p>'
    corr = ""
    if ne["params"].get("gati:correction"):
        corr = f'<div class="correction">✎ {b(e(ne["params"]["gati:correction"]), e(en["params"]["gati:correction"]))}</div>'
    instr = ""
    if ne.get("instruction"):
        lab = b("के गर्ने", "What to do") if active else b("त्यति बेलाको निर्देशन", "Instruction at the time")
        instr = f'<div class="instr"><strong>{lab}:</strong> {b(e(ne["instruction"]), e(en.get("instruction") or ""))}</div>'
    areas_ne = " · ".join(x["ne"] for x in a["areas"]) or " · ".join(x["desc"] for x in ne["areas"])
    areas_en = " · ".join(x["en"] for x in a["areas"]) or " · ".join(x["desc"] for x in en["areas"])
    src2 = ne["params"].get("gati:sourceUrl2")
    contact_img = ne["params"].get("gati:contactImage")
    contact_fig = ""
    if contact_img:
        alt_ne = ne["params"].get("gati:contactImageAlt") or "आधिकारिक सम्पर्क सूची"
        alt_en = en["params"].get("gati:contactImageAlt") or "Official contact list"
        contact_fig = (f'<figure class="contactimg"><a href="../../{e(contact_img)}"><img src="../../{e(contact_img)}" alt="{e(alt_ne)}" width="848" height="1200"></a>'
                       f'<figcaption class="meta">{b(e(alt_ne), e(alt_en))} · {b("पूरा तस्बिर खोल्नुहोस्", "Open the full image")}</figcaption></figure>')
    summ = ne["params"].get("gati:summary160") or ne["headline"]
    desc = f'{summ} · स्रोत: {agency(ne)} · {npt(src_time(a, ne), "ne")}'
    page = f'''<!doctype html><html lang="ne"><head><meta charset="utf-8"><script>/* first paint: theme before CSS applies */try{{var t=localStorage.getItem("gati-theme-pref")||localStorage.getItem("gati-theme")||"paper";if(t==="system")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";if(["paper","light","dark"].indexOf(t)<0)t="light";document.documentElement.dataset.theme=t}}catch(e){{}}try{{document.documentElement.lang=localStorage.getItem("gati-lang")==="en"?"en":"ne"}}catch(e){{document.documentElement.lang="ne"}}</script><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(ne["headline"])} · गति Gati</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Gati">
<meta property="og:title" content="{e(ne["headline"])}"><meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{url}share.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{e(en["headline"])}">
<meta property="og:locale" content="ne_NP"><meta property="og:locale:alternate" content="en_US">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{e(ne["headline"])}"><meta name="twitter:image" content="{url}share.png">
<meta name="theme-color" content="#0B1424">
<link rel="icon" href="../../assets/img/brand/favicon-32.png" sizes="32x32" type="image/png"><link rel="icon" href="../../assets/img/brand/favicon-64.png" sizes="64x64" type="image/png"><link rel="apple-touch-icon" href="../../assets/img/brand/apple-touch-icon.png">
<link rel="alternate" type="application/cap+xml" href="../../cap/{e(ident)}.xml">
<link rel="stylesheet" href="../../assets/fonts/fonts.css"><link rel="preload" href="../../assets/fonts/mukta-latin-bef5c820.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="../../assets/fonts/inter-latin-f11d729b.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="../../assets/fonts/mukta-devanagari-5591b6d0.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="../../assets/fonts/mukta-devanagari-7cefa967.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="../../assets/css/gati.css">
</head><body data-page="alert" data-root="../../"><main id="main" class="wrap" style="max-width:780px">
<p class="meta"><a href="../../">{b("← सबै सूचना", "← All alerts")}</a></p>
<article class="card alert s-{a["severity"]}{"" if active else " expired"}" id="{e(ident)}">
<div class="chips">{chips}<span class="tag">{b(e(ne["event"]), e(en["event"]))}</span></div>
<h1 style="font-size:1.45rem">{b(e(wx_head(a, ne["headline"])), e(wx_head(a, en["headline"])))}</h1>
<p class="meta">📍 {b(e(areas_ne), e(areas_en))}</p>
<p class="meta">🕒 {b("स्रोतको समय", "Source time")}: {b(npt(src_time(a, ne), "ne"), npt(src_time(a, en), "en"))} · {b("म्याद", "Expires")}: {b(npt(a["expires"], "ne"), npt(a["expires"], "en"))}</p>
{corr}{chain}{instr}
<p>{b(e(ne["description"]), e(en["description"]))}</p>
{contact_fig + chr(10) if contact_fig else ""}<p class="meta src">{b("स्रोत", "Source")}: <strong>{b(e(agency(ne)), e(agency(en)))}</strong> · <a href="{e(ne["web"])}" rel="noopener" target="_blank">{b("मूल सूचना", "Original notice")} ↗</a>{f' · <a href="{e(src2)}" rel="noopener" target="_blank">{b("दोस्रो स्रोत", "Second source")} ↗</a>' if src2 else ""}</p>
<p class="meta">{b("सम्पर्क", "Contact")}: {e(ne.get("contact") or "")} · <a href="../../cap/{e(ident)}.xml">CAP 1.2 XML</a></p>
</article>
<h2 style="font-size:1.1rem">{b("सेयर गर्नुहोस्", "Share")}</h2>
{share_buttons(url, summ)}
<p class="meta">{b("सेयर गर्दा मूल स्रोत पनि उल्लेख गर्नुहोस्।", "When sharing, mention the original source.")}</p>
</main><script src="../../assets/js/bs.js"></script><script src="../../assets/js/common.js"></script><script src="../../assets/js/share.js"></script></body></html>
'''
    out = ROOT / "alerts" / ident
    out.mkdir(parents=True, exist_ok=True)
    (out / "index.html").write_text(page, encoding="utf-8")


DISC_NE = ("गतिले जिम्मेवार सरकारी निकायका सूचना, स्रोतसहित, फैलाउने र जाँच्ने काम गर्छ। "
           "आपत्कालमा १००, १०१, १०२ वा १२३४ मा फोन गर्नुहोस्।")
DISC_EN = ("Gati relays and verifies notices from the mandated government agencies, always with the source. "
           "In an emergency call 100, 101, 102 or 1234.")
RW = {"open": ("खुला", "Open"), "oneway": ("एकतर्फी", "One-way"), "night": ("राति बन्द", "Closed at night"), "blocked": ("बन्द", "Closed"), "closed": ("बन्द", "Closed"), "none": ("स्थिति पुष्टि भएन", "Not confirmed")}


# The five-day bulletin's map colour words, said in plain words (the site's G.wxWords in assets/js/common.js; keep the
# two in step). The colour is shown by the design, so the Lite page and the alert list do not print "yellow (be updated)".
_WXW = {"ne": [
    (r"\s*\((?:अद्यावधिक रहनुहोस्|तयार रहनुहोस्|सतर्क रहनुहोस्|प्रतिकार्य गर्नुहोस्)\s*(?:;\s*([^)]*))?\)", lambda m: f" ({m.group(1)})" if m.group(1) else ""),
    (r"(हरियो)\s*\((?:चेतावनी|सतर्कता) छैन\)", r"\1"), (r"\s*\((?:सबै )?हरियो\)", ""), (r":\s*अद्यावधिक रहनुहोस्", ""),
    (r"रातो वा सुन्तल[ाे] छैन", "माथिल्लो तहको सतर्कता छैन"), (r"रातो (?:चेतावनी|सतर्कता) छैन", "सबैभन्दा माथिल्लो तहको सतर्कता छैन"),
    (r"(?:पहे[ँं]लो|सुन्तल[ाे]|रातो)\s+((?:\S+\s+)?जिल्ला)", r"सतर्कता भएका \1"),
    (r"मा\s+हरियो(?:\s+चेतावनी)?", "मा सतर्कता छैन"), (r"मा\s+पहे[ँं]लो(?:\s+चेतावनी)?", "मा मौसम खराब हुन सक्छ"),
    (r"मा\s+सुन्तल[ाे](?:\s+चेतावनी)?", "मा मौसम खराब हुने सम्भावना बढी छ (तयार रहनुहोस्)"), (r"मा\s+रातो(?:\s+चेतावनी)?", "मा मौसम खराब हुँदै छ (तुरुन्त सुरक्षित हुनुहोस्)"),
    (r"देशभर(?: सबै जिल्ला)? हरियो", "देशभर मौसम सतर्कता छैन"), (r"सबै जिल्ला हरियो(?:\s*\(कुनै (?:चेतावनी|सतर्कता) छैन\))?", "कुनै जिल्लामा मौसम सतर्कता छैन"),
    (r"सबै हरियो", "कतै मौसम सतर्कता छैन"), (r"बाँकी(?: जिल्ला)? हरियो", "बाँकी जिल्लामा सतर्कता छैन"),
    (r"पहे[ँं]लो\s+(देख)", r"मौसम खराब हुन सक्ने \1"), (r"सुन्तल[ाे]\s+(देख)", r"मौसम खराब हुने सम्भावना बढी \1"),
    (r"(\S)\s+हरियो", r"\1मा सतर्कता छैन"), (r"(\S)\s+पहे[ँं]लो", r"\1मा मौसम खराब हुन सक्छ"),
    (r"(\S)\s+सुन्तल[ाे]", r"\1मा मौसम खराब हुने सम्भावना बढी छ (तयार रहनुहोस्)"), (r"(\S)\s+रातो", r"\1मा मौसम खराब हुँदै छ (तुरुन्त सुरक्षित हुनुहोस्)"),
    (r"हरियो", "सतर्कता छैन"), (r"पहे[ँं]लो", "मौसम खराब हुन सक्छ"), (r"सुन्तल[ाे]", "तयार रहनुहोस्")],
  "en": [
    (r"\s*\((?:be updated|be prepared|take action)\s*(?:;\s*([^)]*))?\)", lambda m: f" ({m.group(1)})" if m.group(1) else ""),
    (r"(green(?: nationwide)?)\s*\(no (?:warning|alert)\)", r"\1"), (r"\s*\((?:all )?green\)", ""), (r":\s*be updated\b", ""),
    (r"\bno red or orange\b", "no higher-level alert"), (r"\bno red (?:warning|alert)\b", "no top-level alert"),
    (r"\bthe (?:yellow|orange|red) ((?:[A-Za-z]+ )?districts)\b", r"the \1 with an alert"),
    (r"\byellow warning for ([^.;]*)", r"bad weather possible in \1"), (r"\borange warning for ([^.;]*)", r"bad weather likely in \1; be prepared"), (r"\bred warning for ([^.;]*)", r"bad weather expected in \1; act now to stay safe"),
    (r"\ball districts (?:are |were )?green\b(?:\s*\(no (?:warning|alert)\))?", "no weather alert in any district"),
    (r"\b(?:every district (?:is |was )?|all )?green nationwide\b|\bevery district (?:is |was )?green\b|\ball green\b", "no weather alert anywhere"),
    (r"\bgreen elsewhere\b", "no alert elsewhere"), (r"\b(?:is|are|was|were) green\b", "have no alert"),
    (r"\bshown (.+?) yellow for\b", r"shown bad weather possible in \1 for"),
    (r"(\d+ (?:[A-Za-z]+ )?districts) yellow( \([^)]*\))?(?! for)", r"bad weather possible\2 in \1"), (r"(\d+ (?:[A-Za-z]+ )?districts) orange( \([^)]*\))?(?! for)", r"bad weather likely\2 in \1 (be prepared)"), (r"(\d+ (?:[A-Za-z]+ )?districts) red( \([^)]*\))?(?! for)", r"bad weather expected\2 in \1 (act now to stay safe)"),
    (r"\byellow( \([^)]*\))? for\b", r"bad weather possible\1 in"), (r"\borange( \([^)]*\))? for\b", r"bad weather likely\1 in"), (r"\bred( \([^)]*\))? for\b", r"bad weather expected\1 in"),
    (r"\b(?:is|are) yellow\b", "may have bad weather"), (r"\b(?:is|are) orange\b", "are likely to have bad weather; be prepared"), (r"\b(?:is|are) red\b", "have bad weather expected; act now to stay safe"),
    (r"\bgreen\b", "no alert"), (r"\byellow\b", "bad weather possible"), (r"\borange\b", "bad weather likely")]}
def wx_words(t):
    s = t or ""
    for pat, to in _WXW["ne" if re.search(r"[ऀ-ॿ]", s) else "en"]:
        s = re.sub(pat, to, s, flags=re.I)
    if s == (t or ""): return s
    s = re.sub(r"\s+([,;:.।])", r"\1", re.sub(r"\s{2,}", " ", s))
    return re.sub(r"(^|[.।]\s+)([a-z])", lambda m: m.group(1) + m.group(2).upper(), s)
def wx_head(a, h):
    """A bulletin headline with the agency's short name kept in front and the colour words taken out."""
    if not re.search(r"dhm-5day-bulletin|dhm-weather-\d", a.get("identifier", "")): return h
    m = re.match(r"^[A-Z]{2,8}:\s*", h)
    return (m.group(0) if m else "") + wx_words(h[m.end():] if m else h)

def lite(alerts, now):
    roads = json.loads((ROOT / "data/roads.json").read_text(encoding="utf-8"))
    rivers = json.loads((ROOT / "data/rivers.json").read_text(encoding="utf-8"))
    act = [a for a in alerts if is_active(a, now)]
    def item(a, lang):
        i = a["info"][lang]
        s = SEV.get(a["severity"], SEV["Unknown"]); t = TRUST.get(a["trust"], ("", "", ""))
        lab = f"{s[0] if lang == 'ne' else s[1]} · {t[0] if lang == 'ne' else t[1]}"
        return (f'<li><b>[{e(lab)}]</b> {e(wx_head(a, i["headline"]))}<br><small>{"स्रोत" if lang == "ne" else "Source"}: '
                f'<a href="{e(i["web"])}">{e(agency(i))}</a>, {npt(src_time(a, i), lang)} · '
                f'<a href="../alerts/{e(a["identifier"])}/">{"पूरा" if lang == "ne" else "More"}</a></small></li>')
    def sec(lang):
        ne = lang == "ne"
        out = [f'<h2>{"चालु सूचना" if ne else "Active alerts"} ({str(len(act)).translate(DEV) if ne else len(act)})</h2>']
        out.append("<ul>" + "".join(item(a, lang) for a in act) + "</ul>" if act else
                   f'<p>{"अहिले गतिमा कुनै चालु सूचना छैन। यसको अर्थ खतरा छैन भन्ने होइन।" if ne else "No active item in Gati now. That does not mean there is no risk."}</p>')
        out.append(f'<h2>{"मुख्य सडक" if ne else "Main roads"}</h2><p><small>{e(roads["as_of_ne"] if ne else roads["as_of_en"])}</small></p><ul>')
        out += [f'<li>{e(r["name_ne"] if ne else r["name_en"])}: <b>{RW.get(r["status"], (r["status"], r["status"]))[0 if ne else 1]}</b></li>' for r in roads["routes"]]
        out.append("</ul>")
        out.append(f'<h2>{"नदी" if ne else "Rivers"}</h2><p><small>{e(rivers["as_of_ne"] if ne else rivers["as_of_en"])} · <a href="{e(rivers["url"])}">DHM</a></small></p><ul>')
        for g in rivers["gauges"]:
            lv = f'{g["level"]:.1f}'; wn = f'{g["warning"]:.1f}'
            out.append(f'<li>{e(g["ne"] if ne else g["en"])}: {lv.translate(DEV) if ne else lv} {"मि." if ne else "m"} '
                       f'({"सतर्कता" if ne else "alert"} {wn.translate(DEV) if ne else wn})</li>')
        out.append("</ul>")
        return "".join(out)
    ban = ""
    if now < dt.datetime.fromisoformat("2027-01-09T20:00:00+05:45"):
        ban = ('<p class="ban"><a href="../alerts/np.gati.mofa-west-asia-advisory-2027-01-02/">परराष्ट्र मन्त्रालय: पश्चिम एसियामा रहेका नेपाली उच्च सतर्कतामा रहनुहोस्, आवतजावत सीमित गर्नुहोस्, यात्रा स्थगित गर्नुहोस्। थप →</a></p>'
               '<p class="ban"><a href="../alerts/np.gati.mofa-west-asia-advisory-2027-01-02/">MoFA: Nepalis in West Asia, take maximum caution, limit movement, postpone travel. More →</a></p>')
    page = f'''<!doctype html><html lang="ne"><head><meta charset="utf-8"><script>/* first paint: theme before CSS applies */try{{var t=localStorage.getItem("gati-theme-pref")||localStorage.getItem("gati-theme")||"paper";if(t==="system")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";if(["paper","light","dark"].indexOf(t)<0)t="light";document.documentElement.dataset.theme=t}}catch(e){{}}try{{document.documentElement.lang=localStorage.getItem("gati-lang")==="en"?"en":"ne"}}catch(e){{document.documentElement.lang="ne"}}</script><meta name="viewport" content="width=device-width,initial-scale=1">
<title>गति Lite: पाठ मात्र</title><link rel="icon" href="data:,"><meta name="description" content="Gati text-only page for slow connections.">
<style>body{{font:16px/1.5 system-ui,sans-serif;max-width:720px;margin:0 auto;padding:10px;color:#14202B}}a{{color:#0F7C86}}h1{{font-size:1.3em;color:#0B1424}}h2{{font-size:1.1em;color:#0B1424;margin:1.2em 0 .3em}}ul{{padding-left:1.1em}}li{{margin:.3em 0}}.d{{background:#e8f3f4;padding:8px;font-size:.9em}}hr{{border:0;border-top:1px solid #ccd}}.rl{{display:inline-block;padding:13px 0}}.ban{{background:#0B1424;margin:0 -10px;padding:10px}}.ban a{{color:#fff;display:inline-block;min-height:44px}}</style>
</head><body>
{ban}
<h1>गति Lite · सही सूचना, सही समयमा ।</h1>
<p><small><a class="rl" href="../about/">गतिले आधिकारिक स्रोत मात्र प्रसारण गर्छ</a></small></p>
<p><small>बनाइएको: {npt(now.isoformat(), "ne")} · <a href="#en">English</a> · <a href="../">पूरा साइट</a></small></p>
{sec("ne")}
<hr><h2 id="en" class="h1like">Gati Lite · The right alert, right on time.</h2>
<p><small><a class="rl" href="../about/">Gati relays official sources</a></small></p>
<p><small>Built: {npt(now.isoformat(), "en")} · <a href="../">Full site</a> · <a href="../atom.xml">Atom feed</a></small></p>
{sec("en")}
<hr><footer><p class="d">{DISC_NE}</p><p class="d">{DISC_EN}</p></footer>
<hr><p><small>प्रहरी १०० · दमकल १०१ · एम्बुलेन्स १०२ · विपद् १२३४ · <a href="../alerts/">सबै सूचना / Archive</a> · <a href="../sources/">स्रोत / Sources</a></small></p>
</body></html>'''
    (ROOT / "lite").mkdir(exist_ok=True)
    (ROOT / "lite/index.html").write_text(page, encoding="utf-8")
    size = len(page.encode("utf-8"))
    assert size < 30_000, f"lite page is {size} bytes, over 30 KB"
    print(f"lite/index.html {size} bytes")


def ics(now):
    cal = json.loads((ROOT / "data/calendar.json").read_text(encoding="utf-8"))
    def esc_ics(x):
        return x.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")
    def fold(line):
        out, cur = [], b""
        for ch in line:
            c = ch.encode("utf-8")
            if len(cur) + len(c) > 73: out.append(cur.decode("utf-8")); cur = b""
            cur += c
        out.append(cur.decode("utf-8"))
        return "\r\n ".join(out)
    stamp = now.strftime("%Y%m%dT%H%M%SZ")
    L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Gati//Patro//NE", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
         "X-WR-CALNAME:गति पात्रो · Gati Patro", "X-WR-TIMEZONE:Asia/Kathmandu",
         "X-WR-CALDESC:" + esc_ics(cal.get("note_en", ""))]
    for x in cal["entries"]:
        d0 = dt.date.fromisoformat(x["date_ad"])
        L += ["BEGIN:VEVENT", f"UID:{x['date_ad']}-{x['type']}-{x["title_en"].lower().replace(" ", "-").replace("(", "").replace(")", "")}@gati",
              f"DTSTAMP:{stamp}", f"DTSTART;VALUE=DATE:{d0:%Y%m%d}", f"DTEND;VALUE=DATE:{d0 + dt.timedelta(1):%Y%m%d}",
              "SUMMARY:" + esc_ics(f"{x['title_ne']} · {x['title_en']}"),
              "DESCRIPTION:" + esc_ics(f"वि.सं. {x['date_bs']} · {x['type']} · {x.get('trust', '')} · Source: {x['source']} {x['sourceUrl']}"),
              "URL:" + x["sourceUrl"], "TRANSP:TRANSPARENT", "END:VEVENT"]
    L.append("END:VCALENDAR")
    (ROOT / "patro").mkdir(exist_ok=True)
    (ROOT / "patro/gati.ics").write_bytes(("\r\n".join(fold(l) for l in L) + "\r\n").encode("utf-8"))
    print(f"patro/gati.ics {len(cal['entries'])} events")


def main():
    now = dt.datetime.now(dt.timezone.utc)
    for line in road_status.normalise(): print("roads.json", line)   # a closed road is "blocked"; the pages count nothing else
    alerts = json.loads((ROOT / "data/alerts.json").read_text(encoding="utf-8"))["alerts"]
    by = {a["identifier"]: a for a in alerts}
    for a in alerts:
        permalink(a, by, now)
        share_png(a, ROOT / "alerts" / a["identifier"] / "share.png", now)
        story_png(a, ROOT / "stories/img" / (a["identifier"] + ".png"), now)
    idx = "".join(f'<li><a href="{e(a["identifier"])}/">{e(wx_head(a, re.sub(r"\s*\(हरियो\)", "", a["info"]["ne"]["headline"])))}</a> <span class="meta">{npt(a["sent"], "ne")}</span></li>' for a in alerts)
    body = (ROOT / "scripts/alerts_list.html").read_text(encoding="utf-8")
    (ROOT / "alerts/index.html").write_text(f'''<!doctype html><html lang="ne"><head><meta charset="utf-8"><script>/* first paint: theme before CSS applies */try{{var t=localStorage.getItem("gati-theme-pref")||localStorage.getItem("gati-theme")||"paper";if(t==="system")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";if(["paper","light","dark"].indexOf(t)<0)t="light";document.documentElement.dataset.theme=t}}catch(e){{}}try{{document.documentElement.lang=localStorage.getItem("gati-lang")==="en"?"en":"ne"}}catch(e){{document.documentElement.lang="ne"}}</script><meta name="viewport" content="width=device-width,initial-scale=1">
<title>सबै सूचना · All alerts · गति Gati</title><meta name="description" content="Gati: every relayed alert with filters, charts and the full archive. Expired notices are never deleted.">
<meta property="og:title" content="सबै सूचना · All alerts · गति Gati"> <meta property="og:image" content="{SITE}assets/img/brand/og-cover.png?v=2"><meta property="og:url" content="{SITE}alerts/"><meta name="theme-color" content="#0B1424">
<link rel="icon" href="../assets/img/brand/favicon-32.png" sizes="32x32" type="image/png"><link rel="icon" href="../assets/img/brand/favicon-64.png" sizes="64x64" type="image/png"><link rel="apple-touch-icon" href="../assets/img/brand/apple-touch-icon.png">
<link rel="stylesheet" href="../assets/fonts/fonts.css"><link rel="preload" href="../assets/fonts/mukta-latin-bef5c820.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="../assets/fonts/inter-latin-f11d729b.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="../assets/fonts/mukta-devanagari-5591b6d0.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="../assets/fonts/mukta-devanagari-7cefa967.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="../assets/css/gati.css"></head>
<body data-page="alerts" data-root="../"><main id="main" class="wrap dash"><h1>{b("सबै सूचना", "All alerts")}</h1><p class="lead">{b("चालु र पुराना सबै सूचना, फिल्टरसहित। म्याद सकिएका सूचना पनि मेटिँदैनन्।", "Every active and past alert, with filters. Expired notices are never deleted.")}</p>
<section id="breakinglist" class="brksec" aria-live="polite"></section><section class="gdash" id="gdash" aria-label="सारांश · Summary"></section>
{body}
<section aria-labelledby="harch"><h2 id="harch">{b("पूरा अभिलेख", "Full archive")}</h2><div class="card"><ul class="archive">{idx}</ul></div></section>
</main><script src="../assets/js/bs.js"></script><script src="../assets/js/common.js"></script><script src="../assets/js/dash.js"></script><script src="../assets/js/viz.js"></script><script src="../assets/js/pageviz.js"></script><script src="../assets/js/home.js"></script></body></html>''', encoding="utf-8")
    print(f"rendered {len(alerts)} permalinks and share images")
    lite(alerts, now)
    ics(now)
    today_card(alerts, now)
    sitemap(alerts)


def sitemap(alerts):
    """sitemap.xml and robots.txt: every real page (not redirect stubs) and every alert permalink."""
    skip = {"profile", "settings", "stories", "air", "offline", "embed", "alerts"}
    pages = [""] + sorted(d.name + "/" for d in ROOT.iterdir() if d.is_dir() and d.name not in skip and not d.name.startswith(".")
                          and (d / "index.html").exists() and 'data-page="' in (d / "index.html").read_text(encoding="utf-8")[:6000]) + ["alerts/"]
    rows = [f"<url><loc>{SITE}{p}</loc></url>" for p in pages]
    rows += [f"<url><loc>{SITE}alerts/{html.escape(a['identifier'])}/</loc><lastmod>{a['sent'][:10]}</lastmod></url>"
             for a in sorted(alerts, key=lambda a: a["sent"], reverse=True)]
    (ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                                      + "\n".join(rows) + "\n</urlset>\n", encoding="utf-8")
    (ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n", encoding="utf-8")
    print(f"sitemap.xml {len(rows)} urls")


if __name__ == "__main__":
    main()
    import social_meta  # og/twitter tags on every static page
    for _p in [p for p in ROOT.rglob("*.html") if ".git" not in p.parts and "scripts" not in p.parts and "vendor" not in p.parts and "extension" not in p.parts and "node_modules" not in p.parts]: social_meta.patch(_p)
