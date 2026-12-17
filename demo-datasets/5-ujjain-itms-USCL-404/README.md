# Ujjain ITMS tender, USCL/404 (real tender, synthetic bidders)

A second ITMS demo built on a real Indian tender. Use it after TN-2026-014 to show that TenderShield
reads a tender it was never built around.

## What is real and what is not

| Part | Source |
|---|---|
| Tender | **Real.** Ujjain Smart City Limited, NIT No. USCL/404, published 01 November 2025: "Selection of Agency for O&M of Integrated Traffic Management System (ITMS) in the City of Ujjain". Estimated cost Rs. 3.6 crore, QCBS 70:30, bids due 01/12/2025 17:30. Full RFP (115 pages): https://ujjainsmartcity.com/wp-content/uploads/2025/11/RFPITMS.pdf |
| `tender/USCL-404_Ujjain-ITMS_RFP_key-clauses.pdf` | **Real wording, condensed.** The eligibility, EMD, validity, scope, certification and evaluation clauses copied from the RFP, renumbered as clauses so the extractor can read them. Each clause gives its page in the original. |
| `boq/ujjain-itms-boq.csv` | **Real items and quantities** from the RFP's BOQ (original pages 27 and 101): 68 gantries, 16 RLVD junctions, 12 speed-detection points, 75 bullet and 23 PTZ cameras, 40 VMS, and so on. The RFP prices only the total (Rs. 3.6 crore), so the Amount column is left blank and TenderShield estimates each item's share. |
| `bidders/bidders.json`, `bidders/bidders.csv` | **Synthetic.** Real bids are confidential. The six bidders are invented firms with invented directors, DINs, GSTINs and addresses, and `.example` email domains. None is, or is meant to resemble, a real company. |

The full RFP is not stored here: its host checks the browser before serving the file, so download it
yourself from the link above if you want to show the original.

## Planted scenarios

The six fictitious bidders are checked against the real eligibility rules (turnover of Rs. 15 crore,
positive net worth, valid ISO/IEC 27001, GST, power of attorney, EMD of Rs. 3.6 lakh, 180-day
validity).

| Bidder | Quote | What it shows |
|---|---|---|
| A: Veltrix Urban Systems | Rs. 3.41 cr | Shares a director (same DIN, name written differently) and premises with B. Filed 32 minutes before the deadline |
| B: Corvanta Infotech | Rs. 3.47 cr | Same Indore plot as A, written differently. Filed 6 minutes after A |
| C: Sarvatra Mobility Solutions | Rs. 3.72 cr | Clean. Shares only an independent director with D |
| D: Trivenor Networks | Rs. 3.55 cr | Turnover Rs. 12.3 crore, below the Rs. 15 crore floor: **FAIL** |
| E: Pellucid Traffic Labs | Rs. 3.29 cr | Lowest quote, but its ISO/IEC 27001 lapsed on 31 Oct 2025, before the bid date: **FAIL** |
| F: Orbiq Infra Services LLP | Rs. 3.63 cr | No director data and no power of attorney: **FAIL** and **insufficient data** |

Checked on a fresh database: the tender gives 8 mandatory rules, and analysis returns 6 findings (the
A-B and C-D links, three compliance failures, and the data gap). The A-B link is rated LOW here, not
HIGH as in TN-2026-014. That is because an uploaded tender has no award history and no bid documents
to compare: the system says what it can and cannot support.

## Demo steps

USCL-404 is preloaded with the demo, next to TN-2026-014 (`make seed` loads and analyses both). Just
pick **USCL-404** in the tender picker. To load it into a database that lacks it:

1. Load it, with the backend running:

   ```bash
   backend/.venv/bin/python backend/scripts/load_dataset.py demo-datasets/5-ujjain-itms-USCL-404
   ```

   This uploads the tender with its real title, value (Rs. 3.6 crore) and deadline, attaches the BOQ,
   adds the six bidders as Vendor A to F, and runs restructuring and the analysis.
2. Pick **USCL-404** in the tender picker, then open **Assurance overview**, **Rules & compliance**,
   **Relationship graph** (trace Vendor A to Vendor B) and **Findings**.

## Regenerate

```bash
backend/.venv/bin/python backend/scripts/build_ujjain_itms_dataset.py
```
