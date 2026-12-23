# Paper Library (`paper/`)

This folder is the **shared contract** between **BookRank** (author + printer) and **EduRank** (reader).

## Folders

Each lowercase sub-folder becomes a category/group in EduRank's Library:

- `reet-mains/` — REET Mains / 3rd Grade Teacher papers
- `reet-pre/` — REET Pre papers
- `old-examination/` — Previous year / old examination papers
- `cet-12th/` — CET 12th Level papers
- `cet-graduate/` — CET Graduate Level papers

`index.json` is generated automatically by `node tools/build-manifest.mjs` (and by `.github/workflows/manifest.yml` on GitHub). **Never edit `index.json` by hand.**

## Paper JSON Contract

Rules:
- Only **add** fields; never rename or remove existing fields.
- Keep folder and file names lowercase/ASCII where possible (GitHub Pages is case-sensitive).
- Prefer storing question images/diagrams as files under `paper/<category>/assets/` referenced by relative path rather than embedding huge base64 strings.
- Avoid duplicate `bookletNo` values across a series.

Standard structure:

```json
{
  "config": {
    "examTitle": "3RD GRADE (L-1) TOPIC TEST T-01: ...",
    "paperCode": "T01",
    "symbol": "✦",
    "bookletNo": "2026101",
    "omrNo": "8492101",
    "totalQ": 40,
    "time": "0.45",
    "marks": "80",
    "negMark": "1/3",
    "roughPages": 0,
    "rollDigits": 6,
    "omrColor": "#b91c1c",
    "optionE": true,
    "studentBar": true,
    "qrOnPages": true,
    "coverDesign": "1",
    "questionDesign": "1",
    "omrDesign": "1"
  },
  "questions": [
    {
      "type": "mcq",
      "q": "Question text",
      "optA": "Option A",
      "optB": "Option B",
      "optC": "Option C",
      "optD": "Option D",
      "ans": "B",
      "sub": "Subject / Topic",
      "exp": "Explanation text",
      "img": "",
      "imgAR": "",
      "imgW": ""
    }
  ]
}
```

### Fields used by `tools/build-manifest.mjs`

| Field | Required | Notes |
| --- | --- | --- |
| `questions` | Yes | Array of question objects (a bare top-level array is also supported by the manifest script). |
| `config.examTitle` (or `config.title`) | Recommended | Display title stored in `index.json`. |
| `config.bookletNo` | Recommended | Unique booklet number (stored as string in `index.json`). |
| `config.paperCode` | Optional | Short paper code (e.g. `M01`, `T01`, `SK1S01`). |

Backup files containing a top-level `schema` property are automatically skipped by `tools/build-manifest.mjs`.
