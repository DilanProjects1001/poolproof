"""Manual snapshot for Poolproof. Python 3.10+, standard library only.

Run once with python snapshot.py. There is no timer or automatic retry.
An optional COINGECKO_DEMO_KEY is used only for CoinGecko new pools.
"""
import argparse
import json
import math
import os
from pathlib import Path
import re
import ssl
import sys
from datetime import datetime, timezone
from tempfile import NamedTemporaryFile
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, HTTPSHandler, build_opener

OUT = Path(__file__).resolve().with_name("snapshot.js")
CG = "https://api.coingecko.com/api/v3"
GT = "https://api.geckoterminal.com/api/v2/networks/solana"
NEW_CG = CG + "/onchain/networks/solana/new_pools"
NEW_GT = GT + "/new_pools"
TRENDING = GT + "/trending_pools"
PRICE = CG + "/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true"
WINDOWS = ("m5", "h1", "h6", "h24")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def download(url):
    if url not in (NEW_CG, NEW_GT, TRENDING, PRICE):
        raise ValueError("Unknown endpoint")
    headers = {"Accept": "application/json", "User-Agent": "Poolproof/1.0"}
    if url == NEW_CG:
        headers["x-cg-demo-api-key"] = os.environ["COINGECKO_DEMO_KEY"].strip()
    opener = build_opener(NoRedirect, HTTPSHandler(context=ssl.create_default_context()))
    with opener.open(Request(url, headers=headers), timeout=18) as response:
        if response.status != 200 or response.url != url:
            raise ValueError("Unexpected response")
        body = response.read(3_000_001)
        if len(body) > 3_000_000:
            raise ValueError("Snapshot exceeds size limit")
    return json.loads(body)


def number(value):
    if isinstance(value, bool):
        raise ValueError("Not a number")
    n = float(value)
    if not math.isfinite(n) or n < 0:
        raise ValueError("Invalid amount")
    return n


def change(value):
    """A signed percentage in points, not a fractional return. Preserve missing data."""
    try:
        n = float(value)
        if not isinstance(value, bool) and math.isfinite(n) and n >= -100:
            return n
    except (TypeError,ValueError,OverflowError):
        pass
    return None


def window(attributes, key):
    try:
        data = attributes["transactions"][key]
        b, s, x, y, u = (data[f] for f in
                         ("buys", "sells", "buyers", "sellers", "unique_traders"))
        if any(type(i) is not int or not 0 <= i <= 2**53 - 1 for i in (b,s,x,y,u)):
            return None
        if not (b >= x and s >= y and max(x,y) <= u <= x+y):
            return None
        if (b > 0) != (x > 0) or (s > 0) != (y > 0):
            return None
        moves=attributes.get("price_change_percentage")
        return dict(buys=b, sells=s, buyers=x, sellers=y, unique=u,
                    usd=number(attributes["volume_usd"][key]),
                    change=change(moves.get(key) if isinstance(moves,dict) else None))
    except (KeyError, TypeError, ValueError, OverflowError):
        return None


def utc(when):
    if when.tzinfo is None:
        raise ValueError("Timezone required")
    return when.astimezone(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z")


def pools(rows):
    if not isinstance(rows, list):
        raise ValueError("Invalid pool list")
    items, seen = [], set()
    for row in rows:
        try:
            a = row["attributes"]
            addr = a["address"]
            if not re.fullmatch("[1-9A-HJ-NP-Za-km-z]{32,44}", addr) or addr in seen:
                continue
            name, dex = a["name"], row["relationships"]["dex"]["data"]["id"]
            if any(not isinstance(v,str) or not v.strip() or len(v)>180 for v in (name,dex)):
                continue
            created = utc(datetime.fromisoformat(a["pool_created_at"].replace("Z","+00:00")))
            tvl = number(a["reserve_in_usd"])
            entries = {k:window(a,k) for k in WINDOWS}
            if not any(entries.values()):
                continue
            items.append(dict(name=name,address=addr,dex=dex,created=created,tvl=tvl,windows=entries))
            seen.add(addr)
        except (KeyError,TypeError,ValueError,AttributeError,OverflowError):
            continue
    if not items:
        raise ValueError("No usable pools")
    return items


def refresh():
    fresh_url = NEW_CG if os.getenv("COINGECKO_DEMO_KEY","").strip() else NEW_GT
    print("New pools:",fresh_url)
    def fetch(source):
        response=download(source)
        return response,utc(datetime.now(timezone.utc))
    new, new_at = fetch(fresh_url)
    fresh = pools(new["data"])
    hot, hot_at = fetch(TRENDING)
    trending = pools(hot["data"])
    ref, ref_at = fetch(PRICE)
    sol = number(ref["solana"]["usd"])
    pct = change(ref["solana"].get("usd_24h_change"))
    if not sol:
        raise ValueError("Zero reference price")
    snapshot = dict(asOf=utc(datetime.now(timezone.utc)),
                    fetchedAt=dict(fresh=new_at,trending=hot_at,sol=ref_at),
                    solUsd=sol,sol24=pct,trending=trending,fresh=fresh)
    payload = json.dumps(snapshot,ensure_ascii=True,allow_nan=False,separators=(",",":"))
    payload = payload.replace("<",r"\u003c").replace(">",r"\u003e").replace("&",r"\u0026")
    with NamedTemporaryFile(mode="w",encoding="utf8",dir=OUT.parent,delete=False) as tmp:
        tmp.write("window.POOL_DATA="+payload+";\n")
    try:
        Path(tmp.name).replace(OUT)
    finally:
        Path(tmp.name).unlink(missing_ok=True)
    print(snapshot["asOf"],"SOL/USD:",sol,"change:",pct)
    for cohort,source in (("trending",hot),("fresh",new)):
        rows=snapshot[cohort]
        print(cohort, len(rows), "of", len(source["data"]), "valid:",
              {w:sum(p["windows"][w] is not None for p in rows) for w in WINDOWS},
              "traders>0:",{w:sum(1 for p in rows if (p["windows"][w] or {}).get("unique",0)>0) for w in WINDOWS})


def main():
    argparse.ArgumentParser(description=__doc__).parse_args()
    if OUT.exists() and datetime.now().timestamp() - OUT.stat().st_mtime < 60:
        print("Cached for 60 seconds. Wait before refreshing.")
        return 0
    try:
        refresh()
    except HTTPError as e:
        print("HTTP",e.code,"— previous snapshot preserved. Retry later.",file=sys.stderr)
        return 1
    except (URLError,OSError,ValueError,TypeError,KeyError,OverflowError) as e:
        print(type(e).__name__,"— previous snapshot preserved.",file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
