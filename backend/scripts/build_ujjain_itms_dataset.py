"""Build the Ujjain ITMS demo dataset in demo-datasets/5-ujjain-itms-USCL-404/.

The tender side is real: Ujjain Smart City Limited, NIT No. USCL/404 (01 November 2025),
"Selection of Agency for O&M of Integrated Traffic Management System (ITMS) in the City of Ujjain",
published at https://ujjainsmartcity.com/wp-content/uploads/2025/11/RFPITMS.pdf. The key clauses
are reproduced verbatim, with their page numbers in the original, in a short PDF that the rule
extractor can read. The BOQ carries the RFP's real item list and quantities.

The bidder side is synthetic. Real bids are confidential, so the six bidders are invented firms
with invented directors, PANs and addresses, and they carry planted scenarios for the demo. No
bidder is, or is meant to resemble, a real company.

Run from the repository root:
    backend/.venv/bin/python -m backend.scripts.build_ujjain_itms_dataset
or from backend/:
    .venv/bin/python -m scripts.build_ujjain_itms_dataset
"""

from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

from app.demo.documents import write_pdf  # noqa: E402
from app.demo.ujjain import BIDDERS, BOQ, CSV_FACTS, PDF_NAME, PDF_TITLE, TENDER_PAGES, boq_csv  # noqa: E402

ROOT = BACKEND.parent
OUT = ROOT / "demo-datasets" / "5-ujjain-itms-USCL-404"


def _cell(v):
    if isinstance(v, bool):
        return "yes" if v else "no"
    return "" if v is None else v


def main() -> None:
    (OUT / "tender").mkdir(parents=True, exist_ok=True)
    (OUT / "boq").mkdir(exist_ok=True)
    (OUT / "bidders").mkdir(exist_ok=True)

    pages = write_pdf(OUT / "tender" / PDF_NAME, PDF_TITLE, TENDER_PAGES)
    (OUT / "boq" / "ujjain-itms-boq.csv").write_text(boq_csv())

    (OUT / "bidders" / "bidders.json").write_text(json.dumps({"bidders": BIDDERS}, indent=2, ensure_ascii=False) + "\n")
    with open(OUT / "bidders" / "bidders.csv", "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["vendor_id", "name", "gstin", "amount_cr", "submitted_at", "registered_address", *CSV_FACTS])
        for b in BIDDERS:
            w.writerow([b["vendor_id"], b["name"], b["gstin"], b["amount_cr"], b["submitted_at"],
                        b["registered_address"], *[_cell(b["facts"].get(k)) for k in CSV_FACTS]])

    print(f"Wrote {OUT.relative_to(ROOT)}: tender extract ({pages} pages), BOQ ({len(BOQ)} rows), "
          f"{len(BIDDERS)} bidders")


if __name__ == "__main__":
    main()
