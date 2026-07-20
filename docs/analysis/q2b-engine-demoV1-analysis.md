# Q2B Engine DemoV1 — Complete Application Analysis

> **Date**: 2026-07-20
> **Branch**: `demoV1`
> **Base branches**: `main`, `main-v1`

---

## 1. Project Overview

**Purpose**: HVAC sales-quote-to-BOM conversion system. Takes product specs from sales quotes, resolves electrical sizing, compiles part numbers via nomenclature rules, validates against MISYS inventory.

**Active remote branches**: `feature/job-management-ui`, `feature/mysis-calculation`, `feature/pdf-extractor`, `feature/template-ui`, `feature/theming`, `feature/login-page`, `feature/rm/*`, `feature/ms/pdf-extraction-integration`

---

## 2. Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Backend Language | Java | 21 |
| Backend Framework | Spring Boot | 4.1.0 |
| Build Tool | Maven (wrapper bundled) | — |
| Database | PostgreSQL | Localhost:5432/q2b-engine |
| ORM | Spring Data JPA (Hibernate) | Via Spring Boot 4.1 |
| Auth | None (mock only) | — |
| Frontend | Angular (standalone components) | 22 |
| Frontend Language | TypeScript | 6.0 |
| UI Components | PrimeNG | 21.1.9 |
| CSS Framework | Tailwind CSS | 4.1 |
| Charts | Chart.js (via PrimeNG Chart) | 4.5.1 |
| PDF Viewer | ngx-extended-pdf-viewer | 28.0.3 |
| PDF.js | pdfjs-dist | 6.1 |
| Unit Test | Vitest | 4.0 |
| Package | npm | 11.12.1 |

---

## 3. Application Structure — Top-Level Modules

```
demoV1/
├── web-api/          # Spring Boot backend (Java 21)
├── web-app/          # Angular frontend (Angular 22)
├── RuleEngine/       # Python rule engine — TO BE INTEGRATED with main app
├── pdf-extractor/    # ❌ EXCLUDED — not used going forward
├── BOMExt/           # ❌ EXCLUDED — not used going forward
└── docs/             # Documentation
```

> **Note**: `pdf-extractor/` and `BOMExt/` are **excluded** from future work. `RuleEngine/` contains the BOM compilation + rule evaluation logic to be ported into the Spring Boot backend. See `docs/analysis/ruleengine-analysis.md` for detailed integration plan.

---

## 4. Backend — `web-api/` (83 Java source files)

### 4.1 Configuration

**`application.properties`**:
```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/q2b-engine
spring.datasource.driver-class-name=org.postgresql.Driver
spring.datasource.username=postgres
spring.datasource.password=Saazvat@123
spring.jpa.hibernate.ddl-auto=update
server.port=8080
cors.allowed-origins=http://localhost:4200
```

**`CorsConfig.java`**: Allows `localhost:4200`, all HTTP methods/headers, credentials.

### 4.2 Enums (2 files)

| Enum | Values |
|------|--------|
| `Refrigerant` | `R22`, `R410A`, `R32`, `R134A` |
| `Uom` | `FT`, `EACH` |

### 4.3 Entity Model (13 entities)

**Entity Relationship Diagram**:

```
Series ──→ Model ───→ UnitFamily ───→ Size
                        │            ├── PowerSupply
                        │            └── Refrigerant (enum)
                        ↓
Category ──→ Component ──→ BomConfig ───→ Quantity
                        │            ├── Routing
                        │            └── Uom (enum)
                        ↓
                  BomPattern ──→ UnitFamily
                          │    ├── BomConfig
                          │    └── MisysPartNumber
```

| Entity | Table | Key Fields | Relationships |
|--------|-------|------------|---------------|
| `Series` | `series` | name, abbreviation | — |
| `Model` | `models` | name, seriesId (UUID) | Plain UUID, not JPA |
| `UnitFamily` | `unit_families` | refrigerant (enum) | `@ManyToOne` → Model, Size, PowerSupply |
| `Size` | `sizes` | name | — |
| `PowerSupply` | `power_supplies` | name | — |
| `Category` | `categories` | name, description | — |
| `Component` | `components` | name, categoryId (UUID) | Plain UUID, not JPA |
| `BomConfig` | `bom_configs` | uom (enum) | `@ManyToOne` → Component, Quantity, Routing |
| `BomPattern` | `bom_patterns` | — | `@ManyToOne` → UnitFamily, BomConfig, MisysPartNumber |
| `MisysPartNumber` | `misys_part_numbers` | name, description | — |
| `NomenclatureRule` | `nomenclature_rules` | targetComponentType (unique), stringPatternFormula | — |
| `Quantity` | `quantities` | name | — |
| `Routing` | `routings` | name | — |

**Common entity pattern**: UUID PK, `isActive`, `isDeleted`, `createdOn/By`, `modifiedOn/By`, `deletedOn/By`, `@PrePersist`/`@PreUpdate` lifecycle hooks. Every service+repository supports soft-delete.

### 4.4 Repositories (13 files)

Standard `JpaRepository<Entity, UUID>` with custom queries:

| Repository | Custom Methods |
|-----------|----------------|
| `MisysPartNumberRepository` | `existsByName()`, `findByNameAndIsDeletedFalse()`, `existsByNameAndIsDeletedFalse()` |
| `NomenclatureRuleRepository` | `findByTargetComponentTypeAndIsActiveTrueAndIsDeletedFalse()` |
| `ComponentRepository` | `findByCategoryIdAndIsDeletedFalse()` |
| `BomConfigRepository` | `findByComponentIdAndIsDeletedFalse()` |
| `BomPatternRepository` | `findByUnitFamilyIdAndIsDeletedFalse()`, `findByBomConfigIdAndIsDeletedFalse()` |
| `UnitFamilyRepository` | `findByModelIdAndIsDeletedFalse()` |
| _All others_ | `findByIsDeletedFalse()`, `findByIdAndIsDeletedFalse()` |

### 4.5 Services (21 files — 10 interfaces + 11 implementations)

#### CRUD Services (all concrete, no interface)

| Service | Entity | Notable Methods |
|---------|--------|-----------------|
| `SeriesService` | Series | Standard CRUD |
| `ModelService` | Model | Standard CRUD |
| `UnitFamilyService` | UnitFamily | CRUD + resolves Model/Size/PowerSupply relations |
| `SizeService` | Size | Standard CRUD |
| `PowerSupplyService` | PowerSupply | Standard CRUD |
| `CategoryService` | Category | Standard CRUD |
| `ComponentService` | Component | CRUD + `getByCategory()` |
| `BomConfigService` | BomConfig | CRUD + resolves Component/Quantity/Routing relations |
| `BomPatternService` | BomPattern | CRUD + resolves UnitFamily/BomConfig/MisysPartNumber relations |
| `MisysPartNumberService` | MisysPartNumber | Standard CRUD |
| `QuantityService` | Quantity | Standard CRUD |
| `RoutingService` | Routing | Standard CRUD |

#### Rule Service
| Service | Type | Notes |
|---------|------|-------|
| `NomenclatureRuleService` | Interface | — |
| `NomenclatureRuleServiceImpl` | Implementation | CRUD, conflict detection on duplicate `targetComponentType`, uppercase normalization |

#### Calculation Engines (core business logic)

**`BomCalculationService` / `BomCalculationServiceImpl`**:
```java
MCA  = RLA × 1.25
MOP  = RLA × 1.75
HeaterFLA = (kW × 1000) / (V × √3)  // for 3-phase
```

**`ElectricalSizingService` / `BomElectricalSizingServiceImpl`**:
| Wire Size | Threshold |
|-----------|-----------|
| 14 AWG | MCA ≤ 15A |
| 12 AWG | MCA ≤ 20A |
| 10 AWG | MCA ≤ 30A |
| 8 AWG | MCA ≤ 50A |
| 6 AWG | MCA > 50A |

| Disconnect | Threshold |
|------------|-----------|
| 20A | MOP ≤ 20 |
| 25A | MOP ≤ 25 |
| 45A | MOP ≤ 45 |
| 63A | MOP ≤ 63 |
| 100A | MOP > 63 |

**`BomResolutionEngine` / `BomResolutionEngineImpl`**: Older BOM assembly engine with hardcoded component rules, refrigerant-specific overrides (R-454B circuit factor), and inventory validation.

**`MisysPartGenerationEngine`**: Full sales-quote-to-BOM pipeline. Normalizes model code, detects voltage from suffix, runs electrical calcs, compiles nomenclature rules with token replacement (`[REFRIGERANT]`, `[VOLTAGE]`, `[CUTOUT]`, `[RESET]`), injects feature-flag-based components (humidifier), validates against MISYS inventory.

> **⚠️ Issue**: Two overlapping BOM engines (`BomResolutionEngineImpl` + `MisysPartGenerationEngine`) with no clear separation.

### 4.6 Controllers (15 files + 1 dead file)

| Controller | Endpoint | Entity / Purpose |
|-----------|----------|-----------------|
| `SeriesController` | `/api/series` | Series CRUD |
| `ModelController` | `/api/models` | Model CRUD |
| `SizeController` | `/api/sizes` | Size CRUD |
| `PowerSupplyController` | `/api/power-supplies` | PowerSupply CRUD |
| `CategoryController` | `/api/categories` | Category CRUD |
| `ComponentController` | `/api/components` | Component CRUD |
| `QuantityController` | `/api/quantities` | Quantity CRUD |
| `RoutingController` | `/api/routings` | Routing CRUD |
| `BomConfigController` | `/api/bom-configs` | BomConfig CRUD |
| `BomPatternController` | `/api/bom-patterns` | BomPattern CRUD |
| `MisysPartNumberController` | `/api/misys-part-numbers` | MisysPartNumber CRUD |
| `UnitFamilyController` | `/api/unit-families` | UnitFamily CRUD |
| `NomenclatureRuleController` | `/api/v1/nomenclature-rules` | NomenclatureRule CRUD (uses X-User header) |
| `BomGeneratorController` | `/api/bom-generator/resolve` | POST — BOM generation pipeline |
| `Test.java` | — | **Dead code — empty class** |

**Controller Pattern**: All CRUD controllers follow uniform pattern:
- `POST` → create (returns 201)
- `GET` → list all
- `GET /{id}` → get by ID
- `PUT /{id}` → update
- `DELETE /{id}?deletedBy=user` → soft delete

### 4.7 DTOs (16 files)

Every entity has a corresponding DTO file with `Request` and `Response` inner classes (Lombok `@Data`, `@Builder`). Plus:

- `BomGenerationDto` — for BOM generation API: `ModelCode`, `CompressorRla`, `HeaterKw`, `Refrigerant`, `ActiveFlags`, `OrderQuantity`
- `BomResolutionDto` — duplicate of BomGenerationDto with same fields
- `MisysPartSetDto` — additional DTO for part number sets

### 4.8 API Endpoint Summary

Approximately **60 REST endpoints**:
- 13 entities × 5 CRUD endpoints = 65 (minus missing endpoints ≈ 60)
- 1 BOM generation endpoint: `POST /api/bom-generator/resolve`

---

## 5. Frontend — `web-app/` (59 source files)

### 5.1 Entry & Root

- `main.ts` — bootstraps standalone `App` component
- `app.ts` — root component with `<router-outlet>`
- `app.config.ts` — provides router + global error listeners
- `app.routes.ts` — all route definitions

### 5.2 Core Layout

**`main-layout.component.ts`**:
```
┌─────────────────────────────────────────┐
│  Sidebar (collapsible) │  <router-outlet> │
│                        │  (main content)   │
└─────────────────────────────────────────┘
```

**`sidebar.component.ts`** (12 nav items):
```
Dashboard, Job Management > New Job, Job History,
Document Processing > Inbox, BOM Generation,
MISYS Lookup, Template Management > Template List / Add Template,
Field Mapping, Data Extraction Logs, Users & Roles,
Settings, Audit Logs
```

**`topbar.component.ts`**: User avatar + initials, notification bell, help icon.

**`auth.service.ts`**: **Mock** — hardcoded user `{name: 'adam smith', role: 'Administrator', initials: 'AS'}`.

### 5.3 Routes & Navigation

| Route | Component | Status |
|-------|-----------|--------|
| `/` | → redirect `/dashboard` | Redirect |
| `/dashboard` | `BomDashboard` | Working (PrimeNG charts, stat cards) |
| `/document-processing` | `PlaceholderComponent` | ❌ Placeholder |
| `/bom-generation` | `PlaceholderComponent` | ❌ Placeholder |
| `/misys-lookup` | `PlaceholderComponent` | ❌ Placeholder |
| `/template-management/templates` | `TemplateListComponent` | Working |
| `/template-management/templates/add` | `TemplateFormComponent` | Working |
| `/template-management/templates/:id/edit` | `TemplateFormComponent` | Working |
| `/jobs/new` | `NewJobComponent` | Working |
| `/jobs/processing` | `ProcessingComponent` | Simulated |
| `/jobs/extraction` | `ExtractionComponent` | Mock data |
| `/jobs/review` | `ReviewComponent` | Simulated |
| `/jobs/bom` | `BomComponent` | Working |
| `/job-history` | `JobHistoryListComponent` | Working |
| `/job-history/:id` | `JobDetailComponent` | Working |
| `/field-mapping` | `PlaceholderComponent` | ❌ Placeholder |
| `/data-extraction-logs` | `PlaceholderComponent` | ❌ Placeholder |
| `/users-roles` | `PlaceholderComponent` | ❌ Placeholder |
| `/settings` | `PlaceholderComponent` | ❌ Placeholder |
| `/audit-logs` | `PlaceholderComponent` | ❌ Placeholder |

**7 placeholder routes** — all show generic placeholder component.

### 5.4 Job Management Workflow

5-step wizard accessible via `/jobs/*`:

| Step | Route | Component | Function |
|------|-------|-----------|----------|
| 1 — Details | `/jobs/new` | `NewJobComponent` | PDF upload + job number entry |
| 2 — Processing | `/jobs/processing` | `ProcessingComponent` | Simulated progress bar (setInterval, 4 steps) |
| 3 — Extraction | `/jobs/extraction` | `ExtractionComponent` | 31 mock HVAC fields, PDF viewer, sectioned cards, add/delete rows |
| 4 — Review | `/jobs/review` | `ReviewComponent` | Simulated validation (setInterval) |
| 5 — BOM | `/jobs/bom` | `BomComponent` | Editable table, pagination, stat cards, export stubs |

**`job-header.component.ts`** — reusable stepper bar showing steps Details → Processing → Extraction → Review → BOM. Used in all job pages.

### 5.5 Template Management

3 sub-routes under `/template-management`:

- **`TemplateListComponent`** — searchable grid, pagination (4/page), delete confirmation
- **`TemplateFormComponent`** — 3-tab form:
  - Tab 1: `PdfFieldSelectionComponent` — PDF viewer with field box overlay
  - Tab 2: `FieldConfigurationComponent` — field metadata editing
  - Tab 3: `ReviewSaveComponent` — summary + save
- **`FieldBoxOverlayComponent`** — draws rectangles on PDF to mark extraction zones

### 5.6 Job History

- **`JobHistoryListComponent`** — filtered table (search/status/template/date range), paginated (5/page)
- **`JobDetailComponent`** — single job view with download stubs (alert-only)

### 5.7 Data Models (3 files)

**`job.model.ts`**:
```typescript
interface Job {
  id, jobNumber, jobName, template, templateVersion,
  status: JobStatus, createdBy, createdAt, pdfFileName,
  extractedFields: ExtractedField[], bomItems: BomItem[],
  history: JobHistoryEntry[], currentStep, extractionProgress,
  confidenceScore, reviewCompleted, extractionStatus
}
interface BomItem { id, slNo, partNumber, description, quantity, unit, material, remarks }
interface ExtractedField { key, label, value, confidence, status: 'valid'|'warning'|'error' }
```

**`template.model.ts`**:
```typescript
interface DocTemplate {
  id, name, description, documentType: DocumentType,
  version, isDefault, status: TemplateStatus,
  fileName, fileUrl, updatedAt, fields: TemplateField[]
}
interface TemplateField {
  id, name, dataType, validation, order, page, color,
  x, y, width, height,                // screen-space % coords
  pdfX?, pdfY?, pdfWidth?, pdfHeight?, // PDF-space % coords
  extractedKey?, extractedValue?, sampleValue?
}
```

**`document-template.model.ts`** — older model duplicating parts of `template.model.ts`.

### 5.8 Services (4 files)

| Service | Data Source | Pattern |
|---------|------------|---------|
| `AuthService` | Hardcoded user object | `signal()` |
| `JobService` | 5 hardcoded mock jobs | `signal()` + `computed()` |
| `TemplateService` | 4 hardcoded templates | RxJS `Observable` with 300ms delay |
| `PdfTextExtractorService` | — | Utility |

### 5.9 State Management Pattern

- All services use Angular `signal()` for reactive state
- Services are `{providedIn: 'root'}` singletons
- Components read via `computed()` for derived values
- State mutations via `.update()` / `.set()` on signals
- No RxJS subjects (except template.service.ts uses `Observable` for simulated async)
- **No external state management library** (no NgRx, Akita, etc.)

### 5.10 Dashboard

**`BomDashboard`** (at `/dashboard`):
- 4 stat cards: Total BOMs Generated (1,248), Active Product Series (12), Unique Mechanical Parts (450), Unique Electrical Parts (1,820)
- Filter bar: Product Series toggle (All/MC/HK), Config Variant (All/230V/110V)
- BOM Generation Volume Trend (bar chart via PrimeNG Chart.js)
- BOM Volume by Product Series (3 progress bars)
- Component Utilization panel (3 top components)

---

## 6. Standalone Python Modules

### 6.1 `RuleEngine/` (untracked)

Purpose: Rule-based BOM compilation engine (Python prototype).

**Files**: `bom_engine.py`, `compiler.py`, `evaluator.py`, `orchestrator.py`, `nomenclature.py`, `ingestion_service.py`, `db_setup.py`, `test_bom_regression.py`, `index.html`
**Data**: `rulesengine/input.json`, `rulesengine/mock_db.json`
**Scratch scripts**: `add_routing_types.py`, `update_filter_rules.py`, `update_floor_stand.py`, etc.

**Status**: Standalone prototype — not connected to the main app.

### 6.2 `pdf-extractor/` (Python + separate Angular frontend)

**Python backend**: `pipeline.py`, `server.py`, PDF extractors (layout, OCR, table, text, page classifier), section chunker, field schema config.
**Separate Angular frontend**: Minimal standalone app in `frontend/`.
**Sample data**: `output/extracted_data.json`, `output/page_manifest.json`, sample PDFs.

**Status**: Standalone — not integrated with main web-app or web-api.

### 6.3 `BOMExt/` (Python)

**Files**: `main.py`, `assembler.py`, `column_detector.py`, `field_parser.py`, `line_classifier.py`, `page_classifier.py`, `metadata_extractor.py`, `label_registry.py`, graph analysis outputs.

**Status**: Standalone — not integrated.

---

## 7. Critical Issues

### 7.1 High Priority

| Issue | Details |
|-------|---------|
| **No API integration** | All frontend services return hardcoded mock data. Zero HTTP calls. Cannot connect to backend. |
| **No authentication** | `AuthService` returns hardcoded user. No login page, no tokens, no route guards. |
| **Mock-only processing** | `setInterval` timers simulate extraction/review progress. Real PDF extraction never happens. |
| **Duplicated BOM engines** | `MisysPartGenerationEngine` and `BomResolutionEngineImpl` overlap in responsibility with different implementations. |
| **Disconnected Python modules** | Rule engine, PDF extractor, BOM extractor are separate standalone projects not wired to the main app. |

### 7.2 Medium Priority

| Issue | Details |
|-------|---------|
| **7 placeholder routes** | Document Processing, BOM Generation, MISYS Lookup, Field Mapping, Data Extraction Logs, Users & Roles, Settings, Audit Logs — all show generic placeholder. |
| **Dead code** | `Test.java` (empty class in controllers). `document-template.model.ts` (duplicates `template.model.ts`). |
| **No error handling** | Backend throws raw `RuntimeException`; no `@ControllerAdvice` global exception handler. |
| **No input validation** | DTOs lack `@NotBlank`/`@NotNull`/`@Size` annotations. |
| **No pagination support** | Repositories return full lists with no `Pageable` support. |
| **CRUD service redundancy** | Every service's `mapToDTO()` repeats identical field-mapping logic. |

### 7.3 Low Priority

| Issue | Details |
|-------|---------|
| **Inconsistent entity relationships** | `Component.categoryId` and `Model.seriesId` are plain UUID fields, not `@ManyToOne` JPA. Others use proper JPA. |
| **Sidebar icon placeholders** | No icon library; uses colored `<span>` elements. |
| **Export stubs** | `exportExcel()` and `exportPdf()` in bom.component are `console.log` only. |
| **Refrigerant enum incomplete** | Only 4 values (`R22`, `R410A`, `R32`, `R134A`); missing `R454B` used in engine logic. |

---

## 8. Missing Features (Backlog)

| Feature | Notes |
|---------|-------|
| Real HTTP API integration | Wire frontend services to REST endpoints |
| Authentication / Authorization | Login page, JWT tokens, route guards |
| Real PDF extraction | Connect `pdf-extractor` Python module to job workflow |
| Real BOM generation | Remove mocks, call `/api/bom-generator/resolve` |
| Unit tests | Currently ~0% coverage (1 smoke test + 1 spec) |
| Docker / containerization | Dockerfile, docker-compose for PostgreSQL |
| CI/CD pipeline | GitHub Actions or similar |
| API documentation | OpenAPI / Swagger |
| Global error handler | `@ControllerAdvice` for consistent error responses |
| DTO validation | Bean Validation annotations |
| Repository pagination | `Pageable` support for list endpoints |
| Logging framework | Replace `printStackTrace()` with SLF4J/Logback |
| Export functionality | Real Excel/PDF export for BOM data |

---

## 9. Key Business Logic

### 9.1 BOM Generation Pipeline

1. **Normalize model code** — handle en-dash/em-dash, uppercase, trim, replace spaces
2. **Detect voltage** — suffix `-4` or `-4-` → 460V, else 208V
3. **Electrical calculations** — MCA (RLA×1.25), MOP (RLA×1.75), HeaterFLA (kW/(V×√3))
4. **Wire/disconnect sizing** — threshold-based table lookup
5. **Nomenclature rule compilation** — look up `stringPatternFormula` by `targetComponentType`, replace tokens:
   - `[REFRIGERANT]` → e.g., "R454B" (strip "R-" prefix)
   - `[VOLTAGE]` → "4" for 460V or "2" for 208V
   - `[CUTOUT]`, `[RESET]` → for pressure switches
6. **Feature flag injection** — e.g., `HUMIDIFIER`, `SOUND_JACKET`, `FLOOR_STAND`
7. **Inventory validation** — check each part against `MisysPartNumber` table
8. **Status assignment** — `VERIFIED` or `UNVERIFIED_INVENTORY_ALERT`

### 9.2 Nomenclature Rules

- Stored as key-value pairs: `targetComponentType` → `stringPatternFormula`
- Rule types used: `COMPRESSOR_STANDARD`, `COMPRESSOR_DIGITAL`, `SWITCH_LOW_PRESSURE`
- Unique and active-only lookup per type
- Token-based string replacement at BOM generation time

### 9.3 Inventory Validation

Every resolved part number checked against `MisysPartNumberRepository.existsByName()`:
- Found → `VERIFIED`
- Not found → `UNVERIFIED_INVENTORY_ALERT` with instruction to add the part

---

## 10. Database Design

All 13 tables managed by Hibernate (DDL auto-update):

```sql
Tables: series, models, sizes, power_supplies, unit_families,
        categories, components, quantities, routings, bom_configs,
        misys_part_numbers, nomenclature_rules, bom_patterns
```

**Common columns** per table: `id UUID PK`, `is_active boolean`, `is_deleted boolean`, `created_on timestamp`, `created_by varchar`, `modified_on timestamp`, `modified_by varchar`, `deleted_on timestamp`, `deleted_by varchar`.

---

## 11. Frontend Metrics

| Metric | Count |
|--------|-------|
| Components | ~25 |
| Services | 4 |
| Routes | ~19 (12 real + 7 placeholders) |
| Mock jobs | 5 |
| Mock templates | 4 |
| Mock extraction fields | 31 |
| Mock users | 1 |
| Line count (TS+HTML) | ~3,000 |

## 12. Backend Metrics

| Metric | Count |
|--------|-------|
| Java source files | 83 |
| Controllers | 15 |
| Services | 21 |
| Entities | 13 |
| DTOs | 16 |
| Repositories | 13 |
| API endpoints | ~60 |
| Line count | ~2,200 |
| Test files | 1 (smoke test) |

---

## 13. Appendices

### A. Services Not Yet Read (partial — same pattern as others)

All follow the same CRUD + mapToDTO pattern. Full list of remaining:
- `BomConfigService`, `BomPatternService` — covered in section 4.5
- All remaining repositories (CategoryRepository, ModelRepository, SeriesRepository, SizeRepository, PowerSupplyRepository, QuantityRepository, RoutingRepository) follow same `findByIsDeletedFalse()` / `findByIdAndIsDeletedFalse()` pattern
- All remaining DTOs follow same `Request`/`Response` inner class with Lombok pattern

### B. BOM Dashboard — Component Utilization Data

| Part Number | Name | Type | Used In BOMs | Total Qty |
|------------|------|------|-------------|-----------|
| MECH-77402 | NEMA 4X Enclosure | MECH | 340 | 340 |
| ELEC-1042 | Circuit Breaker 16A | ELEC | 280 | 560 |
| ELEC-2201 | 24VDC Relay | ELEC | 195 | 780 |
