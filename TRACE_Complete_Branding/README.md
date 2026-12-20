# TRACE Brand & Document System — System README

> **System Version:** `v2.0` (2026)  
> **Organization:** TRACE (G A 2803) — *Technologically Re-Awakening Culture of Excellence*  
> **Location:** Bay 06, TRACE Expert City, Maradana Road, Colombo 10, Sri Lanka · [www.trace.lk](https://www.trace.lk)

---

## 1. System Overview

This repository is the **single source of truth** for the TRACE Brand Identity System, UI/Web Design Tokens, Official Corporate Documents, and AI/Developer UI Enforcement rules.

It is organized into **three cleanly separated layers**:
1. **System README (`README.md`)** — Root-level system architecture, workflows, and integration guide (kept separate from the branding files).
2. **All Branding & Document Markdown Files (`trace_branding/*.md`)** — Dedicated `.md` files for brand strategy, 5 pillars, logo/hologram system, color palette, typography, UI components, print/merch/social specs, official corporate document templates, and the mandatory AI/Developer UI prompt.
3. **Design Tokens & Official Brand Assets (`tokens/`, `assets/`)** — Machine-readable CSS/JSON tokens, vector SVGs, high-res PNGs, 5-pillar icons, and bundled `Space Grotesk` & `Manrope` fonts.

---

## 2. Mandatory System Rule (Website & UI Updates)

> **MUST-FOLLOW SCENARIO:**  
> Before making **any website change, new feature implementation, component build, or UI update**, developers and AI coding agents **MUST** read and strictly follow [`trace_branding/AI_UI_BRAND_PROMPT.md`](trace_branding/AI_UI_BRAND_PROMPT.md) and the brand specification files in [`trace_branding/`](trace_branding/).

### How to Enforce in Any TRACE Web Repository
1. Copy [`trace_branding/AI_UI_BRAND_PROMPT.md`](trace_branding/AI_UI_BRAND_PROMPT.md) into your repository's AI rules location (`AGENTS.md`, `.agents/rules/trace-branding.md`, or `.cursorrules`).
2. Import [`tokens/trace-brand-tokens.css`](tokens/trace-brand-tokens.css) (or load [`tokens/trace-brand-tokens.json`](tokens/trace-brand-tokens.json)) into your frontend project.
3. Verify every PR/change against the **Pre-Merge UI Compliance Checklist** in [`trace_branding/AI_UI_BRAND_PROMPT.md`](trace_branding/AI_UI_BRAND_PROMPT.md).

---

## 3. System Directory Map

```text
TRACE_Complete_Branding/
├── README.md                                   # System README (this file)
├── AI_UI_BRAND_PROMPT.md                       # Mandatory AI & Developer UI enforcement prompt
├── index.html                                  # Interactive Brand Hub web portal
├── TRACE_BRAND_GUIDELINES.md                   # Consolidated master brand book (single-file MD)
├── TRACE_Brand_Guidelines.html                 # 10-page print/PDF master brand book (HTML)
│
├── branding/                                   # Separate modular Design & Branding .md files
│   ├── 01_Brand_Strategy_and_Voice.md          # Positioning, statements, taglines, voice & tone
│   ├── 02_Five_Pillars_Architecture.md         # 5 Pillars names, taglines, colors & icons
│   ├── 03_Logo_and_Hologram_System.md          # Logo lockups, clear space, misuse & hologram
│   ├── 04_Color_Palette_and_Tokens.md          # HEX/RGB/CMYK, tints/shades, gradients & contrast
│   ├── 05_Typography_System.md                 # Space Grotesk & Manrope hierarchy & rules
│   ├── 06_UI_Design_and_Web_Components.md      # Web/UI buttons, cards, heroes, forms & footers
│   └── 07_Print_Merch_Signage_and_Social.md    # Business cards, IDs, email, banners, merch & social
│
├── tokens/                                     # Frontend Design Tokens
│   ├── trace-brand-tokens.css                  # CSS variables + local @font-face declarations
│   └── trace-brand-tokens.json                 # W3C JSON design tokens
│
├── assets/                                     # Official Brand Media
│   ├── fonts/                                  # Space Grotesk & Manrope (.ttf)
│   ├── logos/                                  # Official SVG & PNG lockups + Hologram
│   └── pillars/                                # Official 5-Pillar PNG icons
│
├── markdown/                                   # Official Corporate Document Templates (.md)
│   ├── 01_Official_Letterhead.md
│   ├── 02_Executive_Proposal_Template.md
│   ├── 03_Official_Memo_Template.md
│   ├── 04_Invoice_Quotation_Template.md
│   ├── 05_Certificate_Template.md
│   └── 06_Collateral_Stationery_Social_Specs.md
│
├── documents/                                  # Live-Editable Print/Web Document Templates (.html)
│   ├── 01_Official_Letterhead.html
│   ├── 02_Executive_Proposal_Template.html
│   ├── 03_Official_Memo_Template.html
│   ├── 04_Invoice_Quotation_Template.html
│   └── 05_Certificate_Template.html
│
└── pdf/                                        # Print-Ready Exported PDFs
    ├── TRACE_Brand_Guidelines.pdf
    ├── 01_Official_Letterhead.pdf
    ├── 02_Executive_Proposal_Template.pdf
    ├── 03_Official_Memo_Template.pdf
    ├── 04_Invoice_Quotation_Template.pdf
    └── 05_Certificate_Template.pdf
├── README.md                                            # Separate System README (this file)
├── trace_branding/                                      # All Brand & Document .md files
│   ├── AI_UI_BRAND_PROMPT.md                            # Mandatory AI & Developer UI enforcement prompt
│   ├── TRACE_BRAND_GUIDELINES.md                        # Consolidated Master Brand Guidelines
│   ├── 01_Brand_Strategy_and_Voice.md                   # Positioning, statements, taglines, voice & tone
│   ├── 02_Five_Pillars_Architecture.md                  # 5 Pillars names, taglines, colors & icons
│   ├── 03_Logo_and_Hologram_System.md                   # Logo lockups, clear space, misuse & hologram
│   ├── 04_Color_Palette_and_Tokens.md                   # HEX/RGB/CMYK, tints/shades, gradients & contrast
│   ├── 05_Typography_System.md                          # Space Grotesk & Manrope hierarchy & rules
│   ├── 06_UI_Design_and_Web_Components.md               # Web/UI buttons, cards, heroes, forms & footers
│   ├── 07_Print_Merch_Signage_and_Social.md             # Business cards, IDs, banners, merch & social
│   ├── 08_Official_Letterhead.md                        # Official A4 Letterhead template
│   ├── 09_Executive_Proposal_Template.md                # Executive Proposal / Concept Note template
│   ├── 10_Official_Memo_Template.md                     # Official Memorandum / Circular template
│   ├── 11_Invoice_Quotation_Template.md                 # Official Invoice / Quotation template
│   ├── 12_Certificate_Template.md                       # Certificate of Excellence copy & print spec
│   └── 13_Collateral_Stationery_Social_Specs.md         # Detailed stationery, ID & email signature specs
├── tokens/
│   ├── trace-brand-tokens.css                           # CSS variables + @font-face declarations
│   └── trace-brand-tokens.json                          # W3C JSON design tokens
└── assets/
    ├── fonts/                                           # Space Grotesk & Manrope (.ttf)
    ├── logos/                                           # Official SVG & PNG lockups + Hologram
    └── pillars/                                         # Official 5-Pillar PNG icons
```

---

## 4. Quick-Start Workflows
## 4. Governance & Standards

### For Frontend Developers & AI Agents
1. Read [`AI_UI_BRAND_PROMPT.md`](AI_UI_BRAND_PROMPT.md) and [`branding/06_UI_Design_and_Web_Components.md`](branding/06_UI_Design_and_Web_Components.md).
2. Link `tokens/trace-brand-tokens.css` in your app root so all `--trace-*` variables and `Space Grotesk` / `Manrope` fonts are active.
3. Reference `branding/02_Five_Pillars_Architecture.md` and `branding/04_Color_Palette_and_Tokens.md` for all colors and icons.

### For Operations, Admin & Leadership (Documents)
1. Open [`index.html`](index.html) in any browser to browse all templates and copy brand HEX codes with one click.
2. Open any file in `documents/*.html`, click directly on the text to edit, and click **Print / Save PDF** to export an A4 document.
3. Or copy/paste directly from `markdown/*.md` for Notion, GitHub, or Markdown-to-PDF workflows.

### For Designers & Print Vendors
1. Use vector logos exclusively from `assets/logos/svg/` and fonts from `assets/fonts/`.
2. Follow CMYK color specs in [`branding/04_Color_Palette_and_Tokens.md`](branding/04_Color_Palette_and_Tokens.md) and print dimensions in [`branding/07_Print_Merch_Signage_and_Social.md`](branding/07_Print_Merch_Signage_and_Social.md).

---

## 5. System Governance & Maintenance

- **Canonical Domain:** Always use `www.trace.lk` (legacy `tracesrilanka.lk` is deprecated).
- **Legal Entity Footer:** `TRACE (G A 2803) · Bay 06, TRACE Expert City, Maradana Road, Colombo 10, Sri Lanka.`
- **Change Control:** Any updates to brand colors, typography, or pillar definitions must be updated first in `tokens/` and `branding/*.md`, then regenerated in `pdf/`.
- **Change Control:** Any updates to brand colors, typography, or pillar definitions must be updated first in `tokens/` and `trace_branding/*.md`.
