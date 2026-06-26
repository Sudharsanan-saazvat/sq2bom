import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-extractor',
  standalone: true,
  imports: [CommonModule, HttpClientModule, FormsModule],
  template: `
    <div class="app-container">
      <header class="app-header">
        <div class="logo-area">
          <div class="logo-icon"></div>
          <h1>AboveAir HVAC Spec Extractor</h1>
        </div>
        <p class="subtitle">Extract structured technical records from equipment submittals and quotes</p>
      </header>

      <main class="main-content">
        <!-- Upload Section -->
        <section class="upload-section" [class.drag-over]="isDragOver" 
                 (dragover)="onDragOver($event)" (dragleave)="onDragLeave($event)" (drop)="onDrop($event)">
          <div class="upload-card">
            <div class="upload-icon-container">
              <svg class="upload-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>
            <h3>Upload Equipment Specification PDF</h3>
            <p class="upload-hint">Drag & drop your PDF file here, or click to browse</p>
            <input type="file" #fileInput (change)="onFileSelected($event)" accept="application/pdf" style="display: none;">
            <button class="btn btn-primary" (click)="fileInput.click()">Browse Files</button>
            
            <div *ngIf="selectedFile" class="file-info">
              <span class="file-name">{{ selectedFile.name }}</span>
              <span class="file-size">({{ formatBytes(selectedFile.size) }})</span>
            </div>

            <div *ngIf="uploadProgress > 0 && uploadProgress < 100" class="progress-container">
              <div class="progress-bar" [style.width.%]="uploadProgress"></div>
              <span class="progress-text">Processing... {{ uploadProgress }}%</span>
            </div>
          </div>
        </section>

        <!-- Loading State -->
        <div *ngIf="isLoading" class="loading-overlay">
          <div class="spinner"></div>
          <p>Running rule-based parsing pipeline...</p>
        </div>

        <!-- Error State -->
        <div *ngIf="errorMessage" class="error-banner">
          <svg class="error-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
          </svg>
          <span class="error-text">{{ errorMessage }}</span>
          <button class="close-btn" (click)="errorMessage = null">&times;</button>
        </div>

        <!-- Results Section -->
        <section *ngIf="extractionResult" class="results-section">
          <!-- Tab Headers -->
          <div class="tabs-header">
            <button class="tab-btn" [class.active]="activeTab === 'summary'" (click)="setActiveTab('summary')">
              Summary
            </button>
            <button class="tab-btn" [class.active]="activeTab === 'specifications'" (click)="setActiveTab('specifications')">
              Specifications
            </button>
            <button class="tab-btn" [class.active]="activeTab === 'verification'" (click)="setActiveTab('verification')">
              Verification
            </button>
            <button class="tab-btn" [class.active]="activeTab === 'raw_json'" (click)="setActiveTab('raw_json')">
              Raw JSON
            </button>
          </div>

          <!-- Tab Content: Summary -->
          <div *ngIf="activeTab === 'summary'" class="tab-content card animate-fade-in">
            <h2 class="section-title">Equipment Summary</h2>
            <div class="grid grid-cols-2 md-grid-cols-4 gap-4">
              <div class="summary-card">
                <span class="card-label">Job Number</span>
                <span class="card-val">{{ finalRecord.metadata.job_number || 'N/A' }}</span>
              </div>
              <div class="summary-card">
                <span class="card-label">Unit Tag</span>
                <span class="card-val">{{ finalRecord.metadata.unit_tag || 'N/A' }}</span>
              </div>
              <div class="summary-card">
                <span class="card-label">Project Name</span>
                <span class="card-val">{{ finalRecord.metadata.project_name || 'N/A' }}</span>
              </div>
              <div class="summary-card">
                <span class="card-label">Revision</span>
                <span class="card-val">{{ finalRecord.metadata.revision || 'N/A' }}</span>
              </div>
              <div class="summary-card">
                <span class="card-label">Representative</span>
                <span class="card-val">{{ finalRecord.metadata.rep || 'N/A' }}</span>
              </div>
              <div class="summary-card">
                <span class="card-label">Engineer</span>
                <span class="card-val">{{ finalRecord.metadata.engineer || 'N/A' }}</span>
              </div>
              <div class="summary-card">
                <span class="card-label">Contractor</span>
                <span class="card-val">{{ finalRecord.metadata.contractor || 'N/A' }}</span>
              </div>
              <div class="summary-card">
                <span class="card-label">Date</span>
                <span class="card-val">{{ finalRecord.metadata.date || 'N/A' }}</span>
              </div>
            </div>

            <!-- Metadata Conflicts -->
            <div *ngIf="finalRecord.metadata_conflicts?.length > 0" class="conflicts-area mt-6">
              <h3 class="conflict-title">
                <svg class="warning-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
                </svg>
                Metadata Conflicts Detected
              </h3>
              <div class="conflict-list">
                <div *ngFor="let conflict of finalRecord.metadata_conflicts" class="conflict-item">
                  <span class="conflict-field">Field: <strong>{{ conflict.field }}</strong></span>
                  <div class="conflict-values">
                    <span *ngFor="let entry of conflict.values" class="conflict-badge">
                      Page {{ entry.page }}: {{ entry.value }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Tab Content: Specifications -->
          <div *ngIf="activeTab === 'specifications'" class="tab-content spec-tab-layout animate-fade-in">
            <!-- Sidebar Sections -->
            <div class="spec-sidebar">
              <button *ngFor="let sec of specificationSections" class="spec-sec-btn" 
                      [class.active]="selectedSpecSection === sec" (click)="selectedSpecSection = sec">
                {{ sec }}
              </button>
            </div>
            
            <!-- Specification Panel -->
            <div class="spec-panel card">
              <h2 class="section-title">{{ selectedSpecSection }}</h2>
              
              <!-- Fields Grid -->
              <div class="fields-grid" *ngIf="hasFields(selectedSpecSection)">
                <div *ngFor="let field of getFields(selectedSpecSection) | keyvalue" class="field-row">
                  <span class="field-name">{{ field.key }}</span>
                  <span class="field-val">{{ field.value }}</span>
                </div>
              </div>

              <!-- Bullet Items -->
              <div class="bullet-list-area mt-6" *ngIf="hasBullets(selectedSpecSection)">
                <h3 class="sub-title">Configuration details</h3>
                <ul class="bullet-list">
                  <li *ngFor="let item of getBullets(selectedSpecSection)">
                    {{ item }}
                  </li>
                </ul>
              </div>

              <!-- Notes -->
              <div class="notes-area mt-6" *ngIf="hasNotes(selectedSpecSection)">
                <h3 class="sub-title">Extracted Notes</h3>
                <div class="notes-box">
                  <p *ngFor="let note of getNotes(selectedSpecSection)" class="note-line">{{ note }}</p>
                </div>
              </div>
            </div>
          </div>

          <!-- Tab Content: Verification -->
          <div *ngIf="activeTab === 'verification'" class="tab-content card animate-fade-in">
            <h2 class="section-title">Extraction Verification Audit</h2>
            
            <div class="verification-dashboard">
              <!-- Score Circle/Gauge -->
              <div class="gauge-card">
                <div class="gauge-value">{{ verification.completeness_estimate }}</div>
                <span class="gauge-label">Completeness Score</span>
              </div>

              <!-- Status Alert -->
              <div class="status-alert-box" [class]="'status-' + verification.verification_status.toLowerCase()">
                <div class="status-header">
                  <span class="status-badge" [class]="'badge-' + verification.verification_status.toLowerCase()">
                    {{ verification.verification_status }}
                  </span>
                  <h3>{{ verification.recommendation }}</h3>
                </div>
                <p class="status-desc" *ngIf="verification.verification_status === 'PASS'">
                  The rule-based validation matched all values with 100% data integrity.
                </p>
                <p class="status-desc" *ngIf="verification.verification_status === 'PASS_WITH_WARNINGS'">
                  The extractor matched specifications with minor missing fields. Verify values manually.
                </p>
                <p class="status-desc" *ngIf="verification.verification_status === 'FAIL'">
                  A critical data integrity error or low completeness score was reported. Re-run or manually verify.
                </p>
              </div>
            </div>

            <!-- Missing Fields -->
            <div *ngIf="verification.missing_fields?.length > 0" class="audit-section mt-6">
              <h3 class="audit-sec-title missing-color">Missing Fields Detected ({{ verification.missing_fields.length }})</h3>
              <table class="audit-table">
                <thead>
                  <tr>
                    <th>Page</th>
                    <th>Label</th>
                    <th>Extracted Value</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let field of verification.missing_fields">
                    <td>{{ field.page }}</td>
                    <td><code>{{ field.label }}</code></td>
                    <td>{{ field.value }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Hallucinated Fields -->
            <div *ngIf="verification.hallucinated_fields?.length > 0" class="audit-section mt-6">
              <h3 class="audit-sec-title hallucinated-color">Hallucinated Fields Detected ({{ verification.hallucinated_fields.length }})</h3>
              <table class="audit-table">
                <thead>
                  <tr>
                    <th>Section</th>
                    <th>Field</th>
                    <th>Unmatched Value</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let field of verification.hallucinated_fields">
                    <td>{{ field.section }}</td>
                    <td><code>{{ field.field }}</code></td>
                    <td>{{ field.value }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Specification Conflicts -->
            <div *ngIf="verification.unresolved_conflicts?.length > 0" class="audit-section mt-6">
              <h3 class="audit-sec-title conflict-color">Specification Conflicts ({{ verification.unresolved_conflicts.length }})</h3>
              <table class="audit-table">
                <thead>
                  <tr>
                    <th>Section</th>
                    <th>Field</th>
                    <th>Conflicting Page Values</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let conflict of verification.unresolved_conflicts">
                    <td>{{ conflict.section }}</td>
                    <td><code>{{ conflict.field }}</code></td>
                    <td>
                      <div class="values-flex">
                        <span *ngFor="let entry of conflict.values" class="conflict-badge">
                          Page {{ entry.page }}: {{ entry.value }}
                        </span>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Tab Content: Raw JSON -->
          <div *ngIf="activeTab === 'raw_json'" class="tab-content card animate-fade-in">
            <div class="raw-json-header">
              <h2 class="section-title">Raw Extraction Output</h2>
              <button class="btn btn-secondary" (click)="copyJson()">Copy to Clipboard</button>
            </div>
            <pre class="json-viewer"><code>{{ rawJson }}</code></pre>
          </div>
        </section>
      </main>
    </div>
  `,
  styles: [`
    :host {
      --bg-color: #0B0F19;
      --card-bg: rgba(17, 24, 39, 0.75);
      --border-color: rgba(255, 255, 255, 0.08);
      --text-main: #F9FAFB;
      --text-muted: #9CA3AF;
      --primary: linear-gradient(135deg, #6366F1, #4F46E5);
      --success: #10B981;
      --warning: #F59E0B;
      --danger: #EF4444;
      font-family: 'Outfit', 'Inter', system-ui, -apple-system, sans-serif;
      color: var(--text-main);
      background-color: var(--bg-color);
      display: block;
      min-height: 100vh;
      background-image: radial-gradient(circle at 50% 0%, rgba(99, 102, 241, 0.15) 0%, transparent 50%);
    }

    .app-container {
      max-width: 1280px;
      margin: 0 auto;
      padding: 2.5rem 1.5rem;
    }

    .app-header {
      margin-bottom: 2.5rem;
      text-align: center;
    }

    .logo-area {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.75rem;
      margin-bottom: 0.5rem;
    }

    .logo-icon {
      width: 2.5rem;
      height: 2.5rem;
      background: var(--primary);
      border-radius: 0.75rem;
      box-shadow: 0 4px 15px rgba(99, 102, 241, 0.4);
      position: relative;
    }

    .logo-icon::after {
      content: '';
      position: absolute;
      top: 25%;
      left: 25%;
      width: 50%;
      height: 50%;
      border: 3px solid #FFF;
      border-radius: 50%;
      border-top-color: transparent;
      animation: spin 3s linear infinite;
    }

    @keyframes spin {
      100% { transform: rotate(360deg); }
    }

    .app-header h1 {
      font-size: 2.25rem;
      font-weight: 800;
      margin: 0;
      background: linear-gradient(135deg, #FFF 30%, var(--text-muted) 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .subtitle {
      color: var(--text-muted);
      font-size: 1.1rem;
      margin-top: 0.5rem;
    }

    .main-content {
      display: flex;
      flex-direction: column;
      gap: 2rem;
    }

    /* Upload Area */
    .upload-section {
      border: 2px dashed var(--border-color);
      border-radius: 1.25rem;
      padding: 3rem 2rem;
      text-align: center;
      background-color: var(--card-bg);
      backdrop-filter: blur(12px);
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      position: relative;
      overflow: hidden;
    }

    .upload-section.drag-over {
      border-color: #6366F1;
      background-color: rgba(99, 102, 241, 0.05);
      transform: scale(1.01);
    }

    .upload-icon-container {
      width: 4rem;
      height: 4rem;
      background: rgba(99, 102, 241, 0.1);
      border-radius: 1rem;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 1.5rem;
      color: #6366F1;
    }

    .upload-icon {
      width: 2.25rem;
      height: 2.25rem;
    }

    .upload-section h3 {
      font-size: 1.25rem;
      font-weight: 700;
      margin: 0 0 0.5rem;
    }

    .upload-hint {
      color: var(--text-muted);
      margin: 0 0 1.5rem;
      font-size: 0.95rem;
    }

    /* Buttons */
    .btn {
      padding: 0.75rem 1.75rem;
      font-size: 0.95rem;
      font-weight: 600;
      border-radius: 0.75rem;
      border: none;
      cursor: pointer;
      transition: all 0.2s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .btn-primary {
      background: var(--primary);
      color: white;
      box-shadow: 0 4px 15px rgba(99, 102, 241, 0.3);
    }

    .btn-primary:hover {
      box-shadow: 0 6px 20px rgba(99, 102, 241, 0.45);
      transform: translateY(-1px);
    }

    .btn-secondary {
      background: rgba(255, 255, 255, 0.08);
      color: var(--text-main);
      border: 1px solid var(--border-color);
    }

    .btn-secondary:hover {
      background: rgba(255, 255, 255, 0.12);
    }

    .file-info {
      margin-top: 1.5rem;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      background: rgba(255, 255, 255, 0.04);
      padding: 0.5rem 1rem;
      border-radius: 0.5rem;
      display: inline-flex;
    }

    .file-name {
      font-weight: 600;
    }

    .file-size {
      color: var(--text-muted);
      font-size: 0.85rem;
    }

    /* Progress bar */
    .progress-container {
      margin-top: 1.5rem;
      width: 100%;
      max-width: 400px;
      margin-left: auto;
      margin-right: auto;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 0.5rem;
      height: 0.5rem;
      position: relative;
    }

    .progress-bar {
      background: var(--primary);
      height: 100%;
      border-radius: 0.5rem;
      transition: width 0.3s ease;
    }

    .progress-text {
      display: block;
      margin-top: 0.5rem;
      font-size: 0.85rem;
      color: var(--text-muted);
    }

    /* Card base */
    .card {
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      border-radius: 1.25rem;
      padding: 2rem;
      backdrop-filter: blur(12px);
    }

    /* Loading overlay */
    .loading-overlay {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1rem;
      padding: 3rem;
    }

    .spinner {
      width: 3rem;
      height: 3rem;
      border: 4px solid rgba(99, 102, 241, 0.15);
      border-top: 4px solid #6366F1;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    /* Error banner */
    .error-banner {
      background-color: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.2);
      border-radius: 0.75rem;
      padding: 1rem 1.25rem;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 1rem;
    }

    .error-icon {
      width: 1.25rem;
      height: 1.25rem;
      color: var(--danger);
    }

    .error-text {
      flex-grow: 1;
      font-weight: 500;
      color: #FEE2E2;
    }

    .close-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      font-size: 1.25rem;
      cursor: pointer;
    }

    /* Tabs Layout */
    .tabs-header {
      display: flex;
      gap: 0.5rem;
      border-bottom: 1px solid var(--border-color);
      margin-bottom: 1.5rem;
      overflow-x: auto;
    }

    .tab-btn {
      padding: 1rem 1.5rem;
      background: transparent;
      border: none;
      color: var(--text-muted);
      font-weight: 600;
      cursor: pointer;
      position: relative;
      transition: color 0.2s ease;
      white-space: nowrap;
    }

    .tab-btn:hover {
      color: var(--text-main);
    }

    .tab-btn.active {
      color: #6366F1;
    }

    .tab-btn.active::after {
      content: '';
      position: absolute;
      bottom: -1px;
      left: 0;
      width: 100%;
      height: 2px;
      background: #6366F1;
    }

    .section-title {
      font-size: 1.5rem;
      font-weight: 800;
      margin: 0 0 1.5rem;
    }

    /* Grid Layouts */
    .grid { display: grid; }
    .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .gap-4 { gap: 1rem; }
    .mt-6 { margin-top: 1.5rem; }

    @media (min-width: 768px) {
      .md-grid-cols-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    }

    /* Cards */
    .summary-card {
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid var(--border-color);
      border-radius: 0.75rem;
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .card-label {
      font-size: 0.8rem;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .card-val {
      font-size: 1rem;
      font-weight: 700;
    }

    /* Conflicts display */
    .conflicts-area {
      border: 1px solid rgba(245, 158, 11, 0.2);
      background: rgba(245, 158, 11, 0.03);
      border-radius: 0.75rem;
      padding: 1.25rem 1.5rem;
    }

    .conflict-title {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 1.1rem;
      font-weight: 700;
      color: var(--warning);
      margin: 0 0 1rem;
    }

    .warning-icon {
      width: 1.25rem;
      height: 1.25rem;
    }

    .conflict-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .conflict-item {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .conflict-values {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .conflict-badge {
      background: rgba(245, 158, 11, 0.15);
      border: 1px solid rgba(245, 158, 11, 0.25);
      color: #FBBF24;
      font-size: 0.8rem;
      padding: 0.25rem 0.6rem;
      border-radius: 0.35rem;
      font-family: monospace;
    }

    /* Spec layout tab */
    .spec-tab-layout {
      display: grid;
      grid-template-columns: 1fr;
      gap: 1.5rem;
    }

    @media (min-width: 1024px) {
      .spec-tab-layout {
        grid-template-columns: 280px 1fr;
      }
    }

    .spec-sidebar {
      display: flex;
      flex-direction: row;
      gap: 0.5rem;
      overflow-x: auto;
      padding-bottom: 0.5rem;
    }

    @media (min-width: 1024px) {
      .spec-sidebar {
        flex-direction: column;
        overflow-x: visible;
        padding-bottom: 0;
      }
    }

    .spec-sec-btn {
      padding: 0.75rem 1.25rem;
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid var(--border-color);
      border-radius: 0.75rem;
      color: var(--text-muted);
      font-weight: 600;
      cursor: pointer;
      text-align: left;
      transition: all 0.2s ease;
      white-space: nowrap;
    }

    .spec-sec-btn:hover {
      background: rgba(255, 255, 255, 0.05);
      color: var(--text-main);
    }

    .spec-sec-btn.active {
      background: #6366F1;
      color: white;
      border-color: #6366F1;
      box-shadow: 0 4px 10px rgba(99, 102, 241, 0.25);
    }

    .spec-panel {
      min-height: 400px;
    }

    .fields-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 1rem;
    }

    @media (min-width: 768px) {
      .fields-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    .field-row {
      display: flex;
      justify-content: space-between;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
      padding-bottom: 0.75rem;
      padding-right: 0.5rem;
    }

    .field-name {
      color: var(--text-muted);
      font-weight: 500;
      font-size: 0.95rem;
    }

    .field-val {
      font-weight: 700;
      font-size: 0.95rem;
    }

    .sub-title {
      font-size: 1.1rem;
      font-weight: 700;
      border-left: 3px solid #6366F1;
      padding-left: 0.5rem;
      margin: 1.5rem 0 1rem;
    }

    .bullet-list {
      list-style-type: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .bullet-list li {
      position: relative;
      padding-left: 1.25rem;
      color: var(--text-muted);
      font-size: 0.95rem;
    }

    .bullet-list li::before {
      content: '●';
      position: absolute;
      left: 0;
      color: #6366F1;
      font-size: 0.75rem;
      top: 1px;
    }

    .notes-box {
      background: rgba(0, 0, 0, 0.2);
      border: 1px solid var(--border-color);
      border-radius: 0.75rem;
      padding: 1rem 1.25rem;
      max-height: 250px;
      overflow-y: auto;
    }

    .note-line {
      margin: 0 0 0.5rem;
      color: var(--text-muted);
      font-family: monospace;
      font-size: 0.85rem;
      line-height: 1.4;
    }

    /* Verification Page */
    .verification-dashboard {
      display: grid;
      grid-template-columns: 1fr;
      gap: 1.5rem;
      margin-bottom: 2rem;
    }

    @media (min-width: 768px) {
      .verification-dashboard {
        grid-template-columns: 200px 1fr;
      }
    }

    .gauge-card {
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid var(--border-color);
      border-radius: 1rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 2rem 1rem;
    }

    .gauge-value {
      font-size: 3rem;
      font-weight: 900;
      background: linear-gradient(135deg, #FFF, #6366F1);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .gauge-label {
      color: var(--text-muted);
      font-size: 0.85rem;
      font-weight: 600;
      text-transform: uppercase;
      margin-top: 0.5rem;
    }

    .status-alert-box {
      border-radius: 1rem;
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      border: 1px solid;
    }

    .status-pass {
      background: rgba(16, 185, 129, 0.05);
      border-color: rgba(16, 185, 129, 0.2);
    }
    .status-pass_with_warnings {
      background: rgba(245, 158, 11, 0.05);
      border-color: rgba(245, 158, 11, 0.2);
    }
    .status-fail {
      background: rgba(239, 68, 68, 0.05);
      border-color: rgba(239, 68, 68, 0.2);
    }

    .status-header {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
    }

    .status-header h3 {
      margin: 0;
      font-size: 1.1rem;
      font-weight: 700;
    }

    .status-badge {
      font-size: 0.8rem;
      font-weight: 800;
      padding: 0.25rem 0.6rem;
      border-radius: 0.35rem;
      text-transform: uppercase;
    }

    .badge-pass { background: rgba(16, 185, 129, 0.2); color: #10B981; }
    .badge-pass_with_warnings { background: rgba(245, 158, 11, 0.2); color: #F59E0B; }
    .badge-fail { background: rgba(239, 68, 68, 0.2); color: #EF4444; }

    .status-desc {
      color: var(--text-muted);
      font-size: 0.95rem;
      margin: 0;
    }

    .audit-section {
      border: 1px solid var(--border-color);
      border-radius: 1rem;
      overflow: hidden;
    }

    .audit-sec-title {
      font-size: 1rem;
      font-weight: 700;
      margin: 0;
      padding: 1rem 1.25rem;
      border-bottom: 1px solid var(--border-color);
    }

    .missing-color { background: rgba(245, 158, 11, 0.08); color: #FBBF24; }
    .hallucinated-color { background: rgba(239, 68, 68, 0.08); color: #FCA5A5; }
    .conflict-color { background: rgba(239, 68, 68, 0.08); color: #FCA5A5; }

    .audit-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }

    .audit-table th, .audit-table td {
      padding: 0.75rem 1.25rem;
      font-size: 0.9rem;
    }

    .audit-table th {
      background: rgba(255, 255, 255, 0.02);
      font-weight: 600;
      color: var(--text-muted);
      border-bottom: 1px solid var(--border-color);
    }

    .audit-table td {
      border-bottom: 1px solid rgba(255, 255, 255, 0.03);
    }

    .audit-table code {
      background: rgba(255, 255, 255, 0.05);
      padding: 0.15rem 0.35rem;
      border-radius: 0.25rem;
      font-family: monospace;
    }

    .values-flex {
      display: flex;
      gap: 0.5rem;
      flex-wrap: wrap;
    }

    /* Raw JSON tab */
    .raw-json-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
    }

    .json-viewer {
      background: rgba(0, 0, 0, 0.3);
      border: 1px solid var(--border-color);
      border-radius: 0.75rem;
      padding: 1.5rem;
      overflow-x: auto;
      max-height: 600px;
    }

    .json-viewer code {
      font-family: monospace;
      font-size: 0.9rem;
      color: #818CF8;
      line-height: 1.5;
    }

    /* Animation */
    .animate-fade-in {
      animation: fadeIn 0.3s ease;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(5px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class ExtractorComponent {
  selectedFile: File | null = null;
  isLoading = false;
  isDragOver = false;
  uploadProgress = 0;
  errorMessage: string | null = null;
  extractionResult: any = null;
  activeTab: 'summary' | 'specifications' | 'verification' | 'raw_json' = 'summary';

  // Data helpers
  specificationSections: string[] = [];
  selectedSpecSection = '';

  constructor(private http: HttpClient) {}

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.isDragOver = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.isDragOver = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragOver = false;
    if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
      const file = event.dataTransfer.files[0];
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        this.selectedFile = file;
        this.errorMessage = null;
        this.uploadFile();
      } else {
        this.errorMessage = 'Only PDF files are accepted.';
      }
    }
  }

  onFileSelected(event: any) {
    if (event.target.files && event.target.files.length > 0) {
      this.selectedFile = event.target.files[0];
      this.errorMessage = null;
      this.uploadFile();
    }
  }

  uploadFile() {
    if (!this.selectedFile) return;

    this.isLoading = true;
    this.uploadProgress = 0;
    this.extractionResult = null;
    this.errorMessage = null;

    const formData = new FormData();
    formData.append('file', this.selectedFile);

    // Simulate progress
    const progressInterval = setInterval(() => {
      if (this.uploadProgress < 90) {
        this.uploadProgress += 10;
      }
    }, 200);

    this.http.post<any>('http://localhost:8000/extract', formData).subscribe({
      next: (res) => {
        clearInterval(progressInterval);
        this.uploadProgress = 100;
        this.extractionResult = res;
        this.isLoading = false;
        
        // Parse specs sections
        if (res.final_record && res.final_record.specifications) {
          this.specificationSections = Object.keys(res.final_record.specifications);
          if (this.specificationSections.length > 0) {
            this.selectedSpecSection = this.specificationSections[0];
          }
        }
        this.activeTab = 'summary';
      },
      error: (err) => {
        clearInterval(progressInterval);
        this.isLoading = false;
        this.uploadProgress = 0;
        this.errorMessage = err.error?.detail || 'Extraction failed. Make sure the backend is running at http://localhost:8000';
      }
    });
  }

  setActiveTab(tab: 'summary' | 'specifications' | 'verification' | 'raw_json') {
    this.activeTab = tab;
  }

  get finalRecord() {
    return this.extractionResult?.final_record;
  }

  get verification() {
    return this.extractionResult?.verification;
  }

  get rawJson() {
    return this.extractionResult ? JSON.stringify(this.extractionResult, null, 2) : '';
  }

  // Spec Panel Helpers
  hasFields(section: string): boolean {
    const fields = this.finalRecord?.specifications?.[section]?.fields;
    return fields && Object.keys(fields).length > 0;
  }

  getFields(section: string) {
    return this.finalRecord?.specifications?.[section]?.fields || {};
  }

  hasBullets(section: string): boolean {
    const bullets = this.finalRecord?.specifications?.[section]?.bullet_items;
    return bullets && bullets.length > 0;
  }

  getBullets(section: string): string[] {
    return this.finalRecord?.specifications?.[section]?.bullet_items || [];
  }

  hasNotes(section: string): boolean {
    const notes = this.finalRecord?.specifications?.[section]?.notes;
    return notes && notes.length > 0;
  }

  getNotes(section: string): string[] {
    return this.finalRecord?.specifications?.[section]?.notes || [];
  }

  // General Helpers
  formatBytes(bytes: number, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  }

  copyJson() {
    navigator.clipboard.writeText(this.rawJson).then(() => {
      alert('Raw JSON copied to clipboard!');
    });
  }
}
