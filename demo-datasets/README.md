# Live demo datasets

Everything you need to upload during a live TenderShield demo, in one folder. These are copies, so the
demo scripts that wipe `backend/var` cannot remove them.

## 1. Demo tender TN-2026-014 (the full assurance story)

A synthetic tender, "Integrated Traffic Management System (ITMS) & Smart Road Works", with six bidders.
It is built to show every feature: the restructuring plan, the compliance matrix, the relationship
graph, proposal similarity, findings and evidence integrity.

| Folder | Files | Shows |
|---|---|---|
| `tender/` | `Tender_TN-2026-014.pdf`, `BidSubmissionLog_TN-2026-014.pdf` | Rule extraction, submission timing |
| `technical-bids/` | `TechnicalBid_A.pdf` to `TechnicalBid_F.pdf` | Proposal similarity (Vendor A and B are 80.8% alike) |
| `compliance-docs/` | `ComplianceDocs_A.pdf` to `ComplianceDocs_F.pdf` | ISO 9001 fail for Vendor E, missing ownership disclosure for Vendor F |

This tender is already loaded in the app. Open it from **Tenders > Existing tenders**.

## 2. Real Indian tenders (upload live)

Real public notices, taken from the 134 World Bank India "Invitation for Bids" notices the system was
tested on. Upload any of them on **Tenders > Upload a tender** to show extraction on a document the
system has never seen.

| File | Tender | Why it demos well |
|---|---|---|
| `ukai-dam-gujarat-OP00460403.pdf` | Seven civil and electro-mechanical works at Ukai Dam, Gujarat | **Best pick.** Seven separate works, so the plan splits it into SME-sized packages |
| `gurugram-metro-viaduct-OP00471901.pdf` | Viaduct and elevated stations, Gurugram Metro | One large civil contract, kept integrated |
| `bageshwar-substation-uttarakhand-OP00464558.pdf` | Restoration of 132 kV GIS sub-station, Bageshwar | Power and electrical works |
| `millet-plant-maharashtra-OP00474853.pdf` | Integrated millet processing plant, Maharashtra | Supply, installation and commissioning of machinery |

## 3. BOQ for the Ukai Dam tender

`3-boq/ukai-dam-boq.csv` lists the seven Ukai Dam works with the estimated costs printed in the notice.
After uploading the Ukai Dam PDF, open **Restructuring plan**, choose **BOQ (CSV / XLSX)**, upload
this file and click **Re-run restructuring**. Component values then come from the BOQ instead of
being estimated.

Item 3 (CCTV, fire safety and boom barriers) is printed in the notice as "23,75,36,70.40", with broken
digit grouping. The file uses ₹2.38 cr (23,753,670.40), the reading TenderShield made in the real-data
check, which also makes the seven works add up to the ₹46.84 cr total reported there.

## 4. Bidders

`4-bidders/bidders_sample.csv` has two sample bidders in the format the bidder upload expects
(`POST /api/uploads/{tender_id}/bidders.csv`). The app has no upload button for it yet. Use the API docs
at http://localhost:8010/docs to send it.

## 5. Real ITMS tender: Ujjain USCL/404

`5-ujjain-itms-USCL-404/` is an ITMS tender like TN-2026-014, built on a real one: Ujjain Smart City
Limited's O&M of ITMS tender (NIT USCL/404, November 2025, Rs. 3.6 crore). The tender clauses and BOQ
quantities are real; the six bidders are fictitious, with planted cases. Like TN-2026-014 it is
preloaded: `make seed` (and the demo load) adds both tenders and analyses them, so it is already in
**Tenders > Existing tenders**. The folder holds the same files for uploading by hand.

## Loading datasets in one command

Each dataset folder has a `dataset.json` manifest with the tender's title, department, value, dates,
BOQ and bidders. With the backend running, load one folder or all of them:

```bash
backend/.venv/bin/python backend/scripts/load_dataset.py demo-datasets/5-ujjain-itms-USCL-404
```

```bash
backend/.venv/bin/python backend/scripts/load_dataset.py --all
```

The loader adds to the database and never wipes it. Each tender gets a fixed id (`USCL-404`,
`WB-UKAI-OP00460403`, ...), so running it again skips what is already loaded. To switch the demo
between tenders, use the tender picker at the top of the app. To add a new dataset, make a folder
with a `dataset.json` like the Ujjain one. Use `--api` (or `TS_API`) if the backend is not on port 8000.

## Suggested demo order

1. **Tenders:** upload `ukai-dam-gujarat-OP00460403.pdf`.
2. **Restructuring plan:** upload `ukai-dam-boq.csv`, re-run, and show the packages and the dependency map.
3. Switch to **TN-2026-014** in the tender picker at the top.
4. **Assurance overview**, then **Rules & compliance**, **Relationship graph**, **Bid intelligence** and
   **Findings** (open F01).
5. **Evidence integrity:** click **Verify integrity**.
