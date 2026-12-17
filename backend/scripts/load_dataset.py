"""Load a demo dataset folder into a running TenderShield backend, in one command.

Each folder under demo-datasets/ that has a ``dataset.json`` manifest can be loaded:

    backend/.venv/bin/python backend/scripts/load_dataset.py demo-datasets/5-ujjain-itms-USCL-404
    backend/.venv/bin/python backend/scripts/load_dataset.py --all

The loader goes through the public API, so it adds to whatever is already in the database and never
resets it. It uploads the tender PDF with its title, department, estimated value and dates, attaches
the BOQ and any annexes, adds the bidders, then runs restructuring and the full assurance analysis.
A tender id that is already loaded is skipped: pick it from the tender picker in the app instead.

A manifest is one object, or a list of them for a folder holding several tenders. Fields (paths are relative to the folder; everything except tender_id and tender_pdf is optional):

    {
      "tender_id": "USCL-404",
      "tender_pdf": "tender/....pdf",
      "title": "...", "department": "...",
      "estimated_value_cr": 3.6, "published_on": "2025-11-01", "bid_deadline": "2025-12-01T17:30:00+05:30",
      "boq": "boq/....csv",
      "annexes": [{"path": "....pdf", "kind": "scope"}],
      "bidders": "bidders/bidders.json"
    }

Sign-in: with TS_AUTH_DISABLED on the server nothing is needed. Otherwise the loader signs in with
TS_ADMIN_EMAIL / TS_ADMIN_PASSWORD from the environment or backend/.env.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[2]
DATASETS = ROOT / "demo-datasets"


def _env_file() -> dict[str, str]:
    out: dict[str, str] = {}
    for path in (ROOT / "backend" / ".env", ROOT / ".env"):
        if path.exists():
            for line in path.read_text().splitlines():
                if "=" in line and not line.lstrip().startswith("#"):
                    k, v = line.split("=", 1)
                    out.setdefault(k.strip(), v.strip().strip('"').strip("'"))
    return out


def _client(api: str) -> httpx.Client:
    client = httpx.Client(base_url=api, timeout=300)
    probe = client.get("/tenders")
    if probe.status_code == 401:
        env = {**_env_file(), **os.environ}
        email, password = env.get("TS_ADMIN_EMAIL"), env.get("TS_ADMIN_PASSWORD")
        if not (email and password):
            sys.exit("The server requires sign-in. Set TS_ADMIN_EMAIL and TS_ADMIN_PASSWORD, or run it with TS_AUTH_DISABLED=1.")
        res = client.post("/auth/login", json={"email": email, "password": password})
        res.raise_for_status()
        client.headers["Authorization"] = f"Bearer {res.json()['access_token']}"
    elif probe.status_code >= 400:
        sys.exit(f"Could not reach the API at {api} (HTTP {probe.status_code}).")
    return client


def _check(res: httpx.Response, what: str) -> dict:
    if res.status_code >= 400:
        sys.exit(f"{what} failed (HTTP {res.status_code}): {res.text[:400]}")
    return res.json()


def load(folder: Path, client: httpx.Client) -> None:
    data = json.loads((folder / "dataset.json").read_text())
    # A manifest is one tender, or a list of tenders that share the folder.
    for manifest in data if isinstance(data, list) else [data]:
        load_one(folder, manifest, client)


def load_one(folder: Path, manifest: dict, client: httpx.Client) -> None:
    tid = manifest["tender_id"]
    existing = {t["tender_id"] for t in _check(client.get("/tenders"), "Listing tenders")}
    if tid in existing:
        print(f"{tid}: already loaded, skipped. Select it in the tender picker.")
        return

    pdf = folder / manifest["tender_pdf"]
    form = {k: str(manifest[k]) for k in ("title", "department", "bid_deadline", "estimated_value_cr", "published_on")
            if manifest.get(k) is not None}
    with pdf.open("rb") as fh:
        created = _check(client.post("/uploads/tender", data={"tender_id": tid, **form},
                                     files={"file": (pdf.name, fh, "application/pdf")}), "Tender upload")
    rb = created["rulebook"]
    print(f"{tid}: tender uploaded, {rb['rules_extracted']} rules from {rb['clauses_analysed']} clauses")

    for annex in manifest.get("annexes", []):
        path = folder / annex["path"]
        with path.open("rb") as fh:
            _check(client.post(f"/tenders/{tid}/documents", data={"kind": annex.get("kind", "tender_annex")},
                               files={"file": (path.name, fh, "application/pdf")}), f"Annex {path.name}")
        print(f"{tid}: annex {path.name} attached")

    if manifest.get("boq"):
        path = folder / manifest["boq"]
        with path.open("rb") as fh:
            boq = _check(client.post(f"/tenders/{tid}/boq", files={"file": (path.name, fh, "text/csv")}), "BOQ upload")
        print(f"{tid}: BOQ with {boq['rows']} rows attached")

    plan = client.post(f"/tenders/{tid}/restructure", json={})
    print(f"{tid}: restructuring {'done' if plan.status_code < 400 else 'skipped (' + plan.text[:120] + ')'}")

    if manifest.get("bidders"):
        path = folder / manifest["bidders"]
        with path.open("rb") as fh:
            added = _check(client.post(f"/uploads/{tid}/bidders.json", files={"file": (path.name, fh, "application/json")}),
                           "Bidder upload")
        print(f"{tid}: {len(added['bidders'])} bidders added")
        run = _check(client.post(f"/tenders/{tid}/analyze", json={}), "Analysis")
        stages = {s["stage"]: s["summary"] for s in run["stages"]}
        counts = stages.get("compliance", {}).get("counts", {})
        print(f"{tid}: analysis done, {stages.get('compliance', {}).get('evaluations', 0)} checks "
              f"({counts.get('FAIL', 0)} fail), {stages.get('reasoning', {}).get('findings', 0)} findings")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("folders", nargs="*", type=Path, help="dataset folders, each with a dataset.json")
    parser.add_argument("--all", action="store_true", help="load every folder under demo-datasets/ that has a dataset.json")
    parser.add_argument("--api", default=os.environ.get("TS_API", "http://127.0.0.1:8000/api"),
                        help="API base URL (default %(default)s, or $TS_API)")
    args = parser.parse_args()
    folders = sorted(p.parent for p in DATASETS.glob("*/dataset.json")) if args.all else args.folders
    if not folders:
        parser.error("give one or more dataset folders, or --all")
    client = _client(args.api.rstrip("/"))
    for folder in folders:
        if not (folder / "dataset.json").exists():
            sys.exit(f"{folder} has no dataset.json")
        load(folder.resolve(), client)


if __name__ == "__main__":
    main()
