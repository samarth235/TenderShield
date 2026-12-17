"""Second built-in tender: Ujjain Smart City Limited, NIT USCL/404 (real tender, synthetic bidders).

The tender clauses and BOQ quantities are copied from the published RFP, "Selection of Agency for O&M
of Integrated Traffic Management System (ITMS) in the City of Ujjain" (01 November 2025). The six
bidders are invented firms with planted scenarios; none is, or is meant to resemble, a real company.
``load_ujjain`` adds the tender to the demo database next to TN-2026-014. The same data is exported
to demo-datasets/5-ujjain-itms-USCL-404 by scripts/build_ujjain_itms_dataset.py.
"""

from __future__ import annotations

import io
import csv
import sqlite3
from datetime import datetime, timezone

from ..config import get_settings
from ..db import put_artifact
from ..ingestion.upload import add_bidders, create_tender_from_pdf
from ..nlp.extract import extract_rulebook
from ..restructuring.components import parse_boq
from ..restructuring.plan import run_restructuring
from .documents import write_pdf

UJJAIN_TENDER_ID = "USCL-404"
UJJAIN_TENDER = {
    "title": "Selection of Agency for O&M of Integrated Traffic Management System (ITMS) in the City of Ujjain (NIT USCL/404)",
    "department": "Ujjain Smart City Limited",
    "estimated_value_cr": 3.6,
    "published_on": "2025-11-01",
    "bid_deadline": "2025-12-01T17:30:00+05:30",
}
PDF_NAME = "USCL-404_Ujjain-ITMS_RFP_key-clauses.pdf"
PDF_TITLE = "USCL/404 - O&M of ITMS, Ujjain - key-clause extract of the published RFP"

SOURCE_URL = "https://ujjainsmartcity.com/wp-content/uploads/2025/11/RFPITMS.pdf"

# --------------------------------------------------------------------------- tender extract

TENDER_PAGES: list[list[str]] = [
    [
        "## UJJAIN SMART CITY LIMITED, UJJAIN",
        "## NIT No. USCL/404    RFP Publication Date: 01 November 2025",
        "",
        "Request for Proposal for Selection of Agency for Operation and Maintenance of Integrated Traffic "
        "Management System (ITMS) in the City of Ujjain",
        "",
        "Key-clause extract of the published RFP (115 pages). Clause wording is reproduced from the RFP; the "
        "numbering below is this extract's own, and each clause cites its page in the original. "
        "Source: " + SOURCE_URL,
        "",
        "## 1. Notice Inviting Tender",
        "1.1 Ujjain Smart City Limited invites proposal from reputed organization for Selection of Agency for O&M "
        "of Integrated Traffic Management System (ITMS) in the City of Ujjain. Selection shall be based on QCBS "
        "method (70:30). Proposals shall be submitted on www.mptenders.gov.in. (original page 2)",
        "1.2 Estimated Cost: Rs. 3.6 Cr. Tender document Fee: Rs. 15,000/- through Online e-Tendering Payment "
        "Gateway only. (original page 2)",
        "1.3 The Bidder shall submit an Earnest Money Deposit of Rs. 3,60,000/- (Rs. 3.6 lakh). Bids submitted "
        "without EMD or with inadequate EMD shall be rejected. (original pages 2 and 33)",
        "1.4 Bid (Technical and Commercial) Submission End Date (Online): 01/12/2025 upto 17:30. Technical bids "
        "opening: 02/12/2025 after 17:00 Hrs. (original page 2)",
        "1.5 Bids shall remain valid for 180 days from the date of opening of Bids prescribed by USCL. A bid "
        "valid for a shorter period may be rejected as non-responsive. (original page 20)",
    ],
    [
        "## 2. Scope of Work",
        "2.1 Takeover of the existing Integrated Traffic Management System Infrastructure from the Operations and "
        "Maintenance perspective - 35 Locations (RLVD/ANPR/Surveillance/PAS/ECB). (original page 8)",
        "2.2 Operations and Maintenance of Traffic Signal Systems at identified strategic junction and integrated "
        "them with IT CCC - 16 Junctions, 35 Locations. (original page 8)",
        "2.3 Operations and Maintenance of Adaptive Traffic Control System at identified strategic junction and "
        "integrated them with IT CCC - 16 Junctions. (original page 8)",
        "2.4 Integration support of ITCCC with ICCC, Police Control Room, NIC (Vaahan, etc), RTO, WhatsApp, other "
        "if any; integration of video feeds and the e-challan system with the Police Department. (original "
        "pages 8 and 30)",
        "2.5 Operations and Maintenance of the entire ICT/Non ICT infrastructure under ITMS, including 68 "
        "gantries, 58 public address systems, 74 emergency call boxes, 40 variable message signs, RLVD at 16 "
        "junctions, speed detection at 12 locations, 75 bullet and 23 PTZ cameras, 117 field UPS, the server "
        "room network and the servers for surveillance, RLVD, VMS, e-Challan and ATCS. (original page 27)",
        "2.6 The contract will be initially valid during the operation and maintenance period for one (1) year, "
        "extendable up to another 1 year. (original pages 8 and 33)",
    ],
    [
        "## 3. Financial Eligibility",
        "3.1 The Bidder should have average annual Turnover of not less than Rs. 15 Crore for last 3 audited "
        "financial years ending on 31 March 2025, certified by the Statutory Auditor / CA. (original page 31)",
        "3.2 The bidder must have positive net worth for the last financial year 2024-25, certified by the "
        "Statutory Auditor / CA. (original page 31)",
        "",
        "## 4. Technical Eligibility",
        "4.1 The Bidder should have completed three similar services each costing not less than 50% of the "
        "estimated cost (Rs. 1.8 crore); or two similar services each costing not less than 70% (Rs. 2.52 "
        "crore); or one similar service costing not less than 90% (Rs. 3.24 crore). Similar work must include at "
        "least one ITMS project anywhere in India in the last 5 years including 1 year O&M. (original page 31)",
        "4.2 The Bidder should have managed Tier III Data Centers (excluding in-house data centres) with a "
        "minimum deployment of 12 IT/Certified experts in a single project. (original page 31)",
        "",
        "## 5. Certifications",
        "5.1 The Bidder should hold valid certificates for ISO/IEC 20000-1:2018 and ISO/IEC 27001:2022, valid "
        "on the date of bid submission and issued by an accredited member of IAF. A copy must be attached in the "
        "Technical Proposal. (original pages 23 and 31)",
        "5.2 Valid ISO 9001, ISO 14001 and CMMi Level 3 certificates earn marks in the technical evaluation, "
        "two marks each. (original page 23)",
    ],
    [
        "## 6. Statutory and Integrity Requirements",
        "6.1 The Bidder should be an entity registered under an appropriate act of parliament or laws of state "
        "legislature in India. (original page 31)",
        "6.2 The Bidder should hold valid GST Registration and furnish a copy of the GST Registration "
        "Certificate. (original page 31)",
        "6.3 The Bidder shall declare that it has not been blacklisted by any public sector body in India. "
        "(original page 85)",
        "6.4 Bids without power of authorization and any other document consisting of adequate proof of the "
        "ability of the signatory to bind the Bidder shall be rejected. (original page 33)",
        "",
        "## 7. Evaluation and Award",
        "7.1 Technical evaluation carries 100 marks: turnover 10, ATCS and ITMS experience 20, Tier III data "
        "centre O&M 30, certificates 10, key personnel 10, approach and methodology 20. Bidders securing a "
        "minimum of 70 marks shall be considered Technically Qualified. (original pages 21 and 22)",
        "7.2 Final Score = (Technical Score x 0.70) + (Financial Score x 0.30). The bidder with the highest Final "
        "Score (H-1) shall be selected. (original page 32)",
        "7.3 The successful Bidder shall furnish a Performance Bank Guarantee of 3% of the total contract value "
        "within 15 days of the LOA; a Security Deposit of 7% is deducted from every running bill. (original "
        "page 33)",
    ],
]

BOQ = [
    ("Gantries for Integrated Traffic Management System at all junctions and entry / exit points, operation and maintenance", "Nos", 68),
    ("Public Address System at junctions, operation and maintenance", "Nos", 58),
    ("Emergency Call Box, operation and maintenance", "Nos", 74),
    ("Software management for traffic signal controllers and Adaptive Traffic Control System at 16 junctions", "LS", 1),
    ("Variable Message Sign boards with mounting and earthing arrangements, operation and maintenance", "Nos", 40),
    ("Red-Light Violation Detection (RLVD) system with ANPR cameras, overview cameras, IR illuminator, local processing unit, software and licenses at traffic junctions", "Nos", 16),
    ("Speed Violation Detection system with ANPR camera, evidence camera, non-intrusive speed sensors, software and licenses", "Nos", 12),
    ("Outdoor bullet surveillance cameras with IR illuminator, cabling and mounting", "Nos", 75),
    ("Outdoor PTZ cameras with IR illuminators, cabling and mounting", "Nos", 23),
    ("Online external UPS at all field locations", "Nos", 117),
    ("Online internal UPS at the command centre", "LS", 1),
    ("Router, firewall, racks, L3 switches and core switch at the server room / ICCC", "LS", 1),
    ("Servers including failover, OS and application stack for surveillance, RLVD, speed detection, PA, VMS, EMS, database, e-Challan and ATCS", "Lot", 1),
    ("Leased-line connectivity: 100 Mbps for ICCC and ITMS data centre, junction and entry / exit video links to the control room", "LS", 1),
    ("Help desk with software and telephone line", "LS", 1),
]

# --------------------------------------------------------------------------- bidders (synthetic)

# Shared people. Same person = same DIN, which is what the relationship graph links on.
NIKHIL = {"name": "Nikhil Vardhan Joshi", "din": "09413207", "role": "Director"}
NIKHIL_SHORT = {"name": "N. V. Joshi", "din": "09413207", "role": "Director"}
REVATI = {"name": "Dr. Revati Sathe", "din": "08827614", "role": "Independent Director"}

BIDDERS = [
    {   # A: lowest-but-one quote; shares a director and premises with B.
        "vendor_id": "UJ-A", "name": "Veltrix Urban Systems Pvt. Ltd.", "gstin": "23AAKCV5821R1ZQ",
        "registered_address": "Plot No. 27, Sector C, Sanwer Road Industrial Area, Indore, Madhya Pradesh 452015",
        "phone": "+91 731 400 5521", "email": "tenders@veltrix-urban.example",
        "directors": [NIKHIL, {"name": "Pallavi Mehta", "din": "09102288", "role": "Director"}],
        "amount_cr": 3.41, "submitted_at": "2025-12-01T16:58:12+05:30",
        "facts": {"avg_annual_turnover_cr": 21.6, "net_worth_cr": 6.8, "years_in_operation": 9,
                  "similar_projects_5y": 3, "similar_projects_value_cr": 6.2, "technical_staff": 38,
                  "iso9001_valid_until": "2027-03-31", "iso27001_valid_until": "2027-01-31",
                  "gst_registered": True, "pan_available": True, "blacklisted": False,
                  "ownership_disclosure": True, "power_of_attorney": True,
                  "emd_amount_lakh": 3.6, "bid_validity_days": 180},
    },
    {   # B: same premises written differently, same director under a short name, filed six minutes after A.
        "vendor_id": "UJ-B", "name": "Corvanta Infotech Private Limited", "gstin": "23AAFCC7740M1Z2",
        "registered_address": "Plot 27, Sec-C, Sanwer Rd Indl. Area, Indore (M.P.) - 452015",
        "phone": "+91 731 400 5534", "email": "bids@corvanta-infotech.example",
        "directors": [NIKHIL_SHORT, {"name": "Saurabh Tiwari", "din": "09566120", "role": "Director"}],
        "amount_cr": 3.47, "submitted_at": "2025-12-01T17:04:40+05:30",
        "facts": {"avg_annual_turnover_cr": 17.9, "net_worth_cr": 4.1, "years_in_operation": 7,
                  "similar_projects_5y": 2, "similar_projects_value_cr": 5.4, "technical_staff": 27,
                  "iso9001_valid_until": "2026-10-31", "iso27001_valid_until": "2026-09-30",
                  "gst_registered": True, "pan_available": True, "blacklisted": False,
                  "ownership_disclosure": True, "power_of_attorney": True,
                  "emd_amount_lakh": 3.6, "bid_validity_days": 180},
    },
    {   # C: clean, established; shares only an independent director with D.
        "vendor_id": "UJ-C", "name": "Sarvatra Mobility Solutions Ltd.", "gstin": "27AABCS3398K1ZW",
        "registered_address": "Unit 1104, Lodha Supremus, Wagle Estate, Thane West, Maharashtra 400604",
        "phone": "+91 22 4091 7700", "email": "contracts@sarvatra-mobility.example",
        "directors": [{"name": "Arvind Kulkarni", "din": "07240561", "role": "Managing Director"}, REVATI],
        "amount_cr": 3.72, "submitted_at": "2025-11-28T12:14:05+05:30",
        "facts": {"avg_annual_turnover_cr": 64.0, "net_worth_cr": 22.5, "years_in_operation": 16,
                  "similar_projects_5y": 5, "similar_projects_value_cr": 18.4, "technical_staff": 112,
                  "iso9001_valid_until": "2027-08-31", "iso27001_valid_until": "2027-06-30",
                  "gst_registered": True, "pan_available": True, "blacklisted": False,
                  "ownership_disclosure": True, "power_of_attorney": True,
                  "emd_amount_lakh": 3.6, "bid_validity_days": 180},
    },
    {   # D: shares the independent director with C; turnover below the Rs. 15 crore floor.
        "vendor_id": "UJ-D", "name": "Trivenor Networks Pvt. Ltd.", "gstin": "23AADCT6624P1Z9",
        "registered_address": "E-5/112, Arera Colony, Bhopal, Madhya Pradesh 462016",
        "phone": "+91 755 426 3380", "email": "projects@trivenor-networks.example",
        "directors": [{"name": "Imran Siddiqui", "din": "08350973", "role": "Director"}, REVATI],
        "amount_cr": 3.55, "submitted_at": "2025-11-30T19:41:22+05:30",
        "facts": {"avg_annual_turnover_cr": 12.3, "net_worth_cr": 3.9, "years_in_operation": 8,
                  "similar_projects_5y": 2, "similar_projects_value_cr": 4.1, "technical_staff": 31,
                  "iso9001_valid_until": "2026-12-31", "iso27001_valid_until": "2027-02-28",
                  "gst_registered": True, "pan_available": True, "blacklisted": False,
                  "ownership_disclosure": True, "power_of_attorney": True,
                  "emd_amount_lakh": 3.6, "bid_validity_days": 180},
    },
    {   # E: lowest quote, but its ISO/IEC 27001 certificate lapsed before the bid deadline.
        "vendor_id": "UJ-E", "name": "Pellucid Traffic Labs Pvt. Ltd.", "gstin": "08AAGCP3307H1ZC",
        "registered_address": "G-18, RIICO Industrial Area, Sitapura, Jaipur, Rajasthan 302022",
        "phone": "+91 141 277 0915", "email": "tender.cell@pellucid-labs.example",
        "directors": [{"name": "Kavita Rathore", "din": "07981346", "role": "Director"},
                      {"name": "Manish Agarwal", "din": "08014452", "role": "Director"}],
        "amount_cr": 3.29, "submitted_at": "2025-11-29T15:22:51+05:30",
        "facts": {"avg_annual_turnover_cr": 19.4, "net_worth_cr": 5.2, "years_in_operation": 11,
                  "similar_projects_5y": 3, "similar_projects_value_cr": 7.0, "technical_staff": 44,
                  "iso9001_valid_until": "2026-07-31", "iso27001_valid_until": "2025-10-31",
                  "gst_registered": True, "pan_available": True, "blacklisted": False,
                  "ownership_disclosure": True, "power_of_attorney": True,
                  "emd_amount_lakh": 3.6, "bid_validity_days": 180},
    },
    {   # F: no director data and no ownership disclosure; power of attorney not furnished.
        "vendor_id": "UJ-F", "name": "Orbiq Infra Services LLP", "gstin": "29AAJFO6610B1ZK",
        "registered_address": "No. 41, 2nd Floor, 100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038",
        "phone": "+91 80 4718 2260", "email": "info@orbiq-infra.example",
        "directors": [],
        "amount_cr": 3.63, "submitted_at": "2025-12-01T11:37:09+05:30",
        "facts": {"avg_annual_turnover_cr": 16.2, "net_worth_cr": 2.7, "years_in_operation": 5,
                  "similar_projects_5y": 2, "similar_projects_value_cr": 4.6, "technical_staff": 24,
                  "iso9001_valid_until": "2027-01-31", "iso27001_valid_until": "2026-12-31",
                  "gst_registered": True, "pan_available": True, "blacklisted": False,
                  "power_of_attorney": False,
                  "emd_amount_lakh": 3.6, "bid_validity_days": 180},
    },
]

CSV_FACTS = ["avg_annual_turnover_cr", "net_worth_cr", "years_in_operation", "similar_projects_5y",
             "similar_projects_value_cr", "technical_staff", "iso9001_valid_until", "iso27001_valid_until",
             "gst_registered", "pan_available", "blacklisted", "ownership_disclosure", "power_of_attorney",
             "emd_amount_lakh", "bid_validity_days"]




def boq_csv() -> str:
    out = io.StringIO()
    w = csv.writer(out, lineterminator="\n")
    w.writerow(["Sl No", "Description", "Unit", "Quantity", "Amount"])
    for n, (desc, unit, qty) in enumerate(BOQ, start=1):
        w.writerow([n, desc, unit, qty, ""])
    return out.getvalue()


def load_ujjain(conn: sqlite3.Connection) -> dict:
    """Add USCL-404 with its rules, BOQ, restructuring plan and bidders. Run the analysis afterwards."""
    scratch = get_settings().documents_dir / "_build"
    scratch.mkdir(parents=True, exist_ok=True)
    pdf = scratch / PDF_NAME
    write_pdf(pdf, PDF_TITLE, TENDER_PAGES)
    t = UJJAIN_TENDER
    create_tender_from_pdf(conn, pdf.read_bytes(), PDF_NAME, UJJAIN_TENDER_ID, t["title"], t["department"],
                           t["bid_deadline"], t["estimated_value_cr"], t["published_on"])
    pdf.unlink()
    rulebook = extract_rulebook(conn, UJJAIN_TENDER_ID)
    rows = parse_boq(boq_csv().encode(), "ujjain-itms-boq.csv")
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    put_artifact(conn, UJJAIN_TENDER_ID, "boq",
                 {"document_id": f"BOQ-{UJJAIN_TENDER_ID}", "filename": "ujjain-itms-boq.csv", "rows": rows}, now)
    run_restructuring(conn, UJJAIN_TENDER_ID)
    add_bidders(conn, UJJAIN_TENDER_ID, BIDDERS)
    return {"tender_id": UJJAIN_TENDER_ID, "rules": rulebook["rules_extracted"], "bidders": len(BIDDERS)}
