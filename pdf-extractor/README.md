# HVAC Spec Sheet PDF Data Extraction Pipeline & UI

A local-first, offline PDF data extraction pipeline with an Angular web frontend to upload, process, tabulate, and export HVAC equipment spec sheets.

## Core Design Principles
- **No Hardcoded Domain Values**: All schema fields, model number validation regexes, manufacturer names, and section headers reside in external configuration files.
- **Config-Driven Heuristics**: Layout Y-tolerances, X-merge limits, page classification thresholds, and table detection heuristics are entirely configurable.
- **Confidence & Source Tagging**: Every extracted field carries metadata indicating whether it was parsed deterministically or using the LLM fallback layer, along with a confidence level of `high` or `needs_review`.

## Folder Structure
```
pdf_extractor/
├── config/
│   ├── section_headers.json       # known section headers for chunking
│   ├── field_schema.json          # expected fields, types, and validation regex
│   └── settings.yaml              # model config, paths, thresholds, tolerances
├── extractors/
│   ├── page_classifier.py         # classifies text, diagram/CAD, or scanned pages
│   ├── text_extractor.py          # position-aware key-value alignment
│   ├── table_extractor.py         # pdfplumber tabular data extraction
│   └── ocr_extractor.py           # pytesseract fallback for scanned pages
frontend/                          # Angular 19+ Single Page Application (UI)
server.py                          # Flask backend server exposing upload and download API endpoints
pipeline.py                        # orchestrator to run classification and extraction (CLI)
requirements.txt                   # python library dependencies
README.md                          # this file
```

## Running the Application

### 1. Start the Flask Backend Server
Open a terminal, install Python dependencies, and start the backend:
```bash
pip install -r requirements.txt
python server.py
```
The server will start on `http://localhost:5000`.

### 2. Start the Angular Frontend Application
Open a second terminal, navigate to the frontend directory, install npm packages (already initialized), and run the server:
```bash
cd frontend
npm start
```
The Angular development server will start on `http://localhost:4200`. Open your browser and navigate to `http://localhost:4200` to use the application.

## UI Capabilities
- **Interactive File Upload**: Drag & drop or browse your HVAC PDF files.
- **Classified Page Manifest**: Displays an interactive list of all pages in the PDF, color-coded by page type (Text pages, Diagram/CAD pages, Scanned pages).
- **Responsive Specifications Table**: View extracted key-value spec data with search/filtering by label, value, and confidence rating (`high` vs `needs_review`).
- **Tabular Data Extractor**: Renders extracted tabular regions in a clean sub-table layout.
- **OCR Fallback view**: For scanned/image-only pages, displays the raw text parsed via pytesseract.
- **Direct JSON Download**: Download the final structured extraction payload with one click.
