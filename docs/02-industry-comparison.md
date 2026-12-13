# Industry research and feature comparison

Research date: 13 December 2026. Method: public web pages and vendor/government PDFs fetched during Phase 1.
Only facts that were actually read are stated below; anything not verified is marked **Not verified**.

## 1. What was verified

| Topic | Finding | Source |
|---|---|---|
| Solventum 360 Encompass | Platform publicly described as: computer-assisted coding (CAC) for inpatient and outpatient facility; computer-assisted and automated CDI workflows; a Professional System for professional/clinic coding; Audit Expert System (inpatient pre-bill review); Autonomous Coding for qualifying outpatient visits with semi-autonomous review; CDI Engage One (AI clinical intelligence). Capabilities listed: grouping and reimbursement logic, enterprise analytics with CDI/HIM dashboards, cloud worklists and prioritisation, auto-suggested coding with confidence scoring, sequencing of up to 25 diagnoses, single-path coding, custom edits, on-premises or cloud deployment. | [Solventum 360 Encompass platform fact sheet (2025 PDF)](https://www.solventum.com/content/dam/public/language-masters/en/hisb/document/2025/360-encompass-system-platform-fact-sheet-his-rc-en.pdf), [Solventum 360 Encompass CDI](https://www.solventum.com/en-nz/home/health-information-technology/solutions/360-encompass-cdi/) |
| ICD-10-CM / PCS releases | CMS lists FY2027 files effective 1 Oct 2026 – 31 Mar 2027 and an April 1 2027 update (ICD-10-CM: 2 new codes; ICD-10-PCS: 93 new codes). FY2026 files covered 1 Oct 2025 – 31 Mar 2026 with an April 2026 update. | [CMS ICD-10 codes page](https://www.cms.gov/medicare/coding-billing/ICD-10-codes) |
| CMS-HCC model | For CY2026, non-PACE Medicare Advantage uses the 2024 CMS-HCC model (V28) at 100%, completing the phase-in. Blends quoted in the memo apply to PACE only. Segments referenced: community vs long-term institutional, low-income status, new enrollee. Normalisation and coding-pattern values are published in the Advance Notice / Rate Announcement, not the memo. | [CMS CY2026 risk adjustment implementation memo](https://www.cms.gov/files/document/cy-2026-risk-adjustment-implementation-memo-g.pdf) |
| NCCI | Medicare NCCI comprises Procedure-to-Procedure (PTP) edits (separate practitioner and outpatient hospital tables), Medically Unlikely Edits (MUE) and add-on code edits. PTP and MUE files are updated quarterly, with replacement files between quarters when needed. | [CMS NCCI for Medicare](https://www.cms.gov/medicare/coding-billing/ncci-medicare) |
| E/M guidelines | AMA revised office E/M (2021) and extended MDM/time-based leveling to hospital inpatient/observation, consultations, ED, nursing facility and home services (2023). | [AMA CPT E/M overview](https://www.ama-assn.org/practice-management/cpt/cpt-evaluation-and-management), [ACEP: 2023 ED E/M changes](https://www.acep.org/freestanding/newsroom/fs-newsroom-articles/april2023/2023-ama-cpt-documentation-guideline-changes-for-ed-em-codes-99281-99285) |

## 2. Limits of this research

- **Not verified:** feature lists for Optum EncoderPro, TruCode, Find-A-Code, AAPC Practicode or other training products. Search results exist but their pages were not read, so this document makes no feature claims about them.
- **Not verified:** NCCI modifier indicator values (0/1/9) and MUE adjudication indicators (1/2/3) were modelled from prior domain knowledge; the CMS page read did not describe them. Phase 3 must confirm against the CMS NCCI Policy Manual and file layouts before import.
- No hands-on access to any commercial encoder was available. Nothing in MedCodeIQ is modelled on a proprietary screen.
- Vendor pages are marketing material; capabilities are as described by the vendor, not tested.

## 3. Positioning: production platforms vs MedCodeIQ

Commercial platforms such as 360 Encompass are built for **real production coding** in hospitals and physician groups:
CAC over live EHR documents, grouping and reimbursement, autonomous coding, and CDI. MedCodeIQ targets a different job:
**training, assessing and simulating** that production environment with fictional records.

| Capability | Enterprise production platforms (as publicly described) | MedCodeIQ approach |
|---|---|---|
| Source documents | Real patient EHR documents | Fictional records only, each labelled "Fictional medical record — educational use only" (enforced by a database check) |
| Code suggestions | CAC / NLP / autonomous coding with confidence scores | Optional educational assistant with Learning, Practice and Assessment modes; suggestions never auto-approved |
| Worklists | Cloud worklists with prioritisation | Corporate-style worklist with 11 statuses, database-enforced transitions and full status history |
| Audit | Pre-bill audit and code audit workflows | Independent QA with reference answers, alternative valid answers, configurable severity, disputes, root cause and CAPA |
| CDI | Automated CDI workflows and provider queries | Provider-query **simulation** graded for compliance (non-leading) |
| Reference data | Licensed, integrated content | Versioned registry: source, release, effective/expiry dates, validation and licence status; CPT blocked until licensed |
| Learning and assessment | Not the platform's focus | Core: 20 learning tracks, assessments, simulated internships, verifiable certificates |
| Multi-tenant institutions | Hospital/health-system deployments | Institutions, batches, trainers, seats, with row-level tenant isolation |

## 4. Differentiation opportunities

1. **Auditable learning loop.** Code → audit → feedback → rework → re-audit, with every transition recorded. Training products rarely show learners the same QA mechanics they will face at work.
2. **Alternative-answer-aware scoring.** Accept documented alternatives instead of treating every deviation from the key as an error.
3. **Answer keys protected at the database layer** (row-level security), not only hidden in the UI.
4. **Model-year-aware HCC simulation** (hierarchies, interactions, demographic segments) that teaches why a sum of coefficients is not a risk score.
5. **Date-of-service-aware rules** for ICD-10 releases and E/M guideline eras.
6. **Compliance-first teaching:** no modifier or unbundling suggestions aimed at reimbursement; query wording graded for leading language.
7. **Institution operations:** batches, attendance, mentor feedback and completion reports for colleges and training companies in India serving US healthcare clients.
8. **Honest credentials:** simulated internships clearly labelled; certificates issued only when stored criteria are met and verifiable by code.
