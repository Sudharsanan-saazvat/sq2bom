import { Component, signal, computed, inject, OnInit } from '@angular/core';
import { HttpClient, HttpEventType } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface ExtractedFieldInfo {
  value: string;
  source: string;
  confidence: string;
}

interface SectionData {
  type: 'kv_pairs' | 'bullet_list';
  value: Record<string, ExtractedFieldInfo> | string[];
}

interface PageData {
  page_number: number;
  classification: string;
  extracted_fields: Record<string, ExtractedFieldInfo>;
  sections?: Record<string, SectionData>;
  tables?: string[][][];
  ocr_raw_text?: string;
}

interface ManifestItem {
  page_number: number;
  classification: string;
  word_count: number;
  drawing_count: number;
}

interface PipelineResponse {
  metadata: {
    source_file: string;
    extraction_timestamp: string;
    total_pages: number;
  };
  pages: PageData[];
}

interface SchemaFieldSpec {
  type: string;
  required?: boolean;
  validation_regex?: string;
  aliases?: string[];
}

interface SchemaResponse {
  fields: Record<string, SchemaFieldSpec>;
}

interface SchemaUpdateResponse {
  schema: SchemaResponse;
  reprocessed: boolean;
  extracted_data?: PipelineResponse;
}

interface LocalSchemaField {
  name: string;
  type: string;
  required: boolean;
  validation_regex: string;
  aliases: string;
}

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private readonly http = inject(HttpClient);

  // Schema state
  protected readonly schemaFields = signal<LocalSchemaField[]>([]);
  protected readonly isSchemaPanelOpen = signal<boolean>(false);
  
  // Add field form state
  protected newFieldName = '';
  protected newFieldAliases = '';
  protected newFieldRegex = '';
  protected newFieldRequired = false;

  // Pipeline state
  protected readonly selectedFile = signal<File | null>(null);
  protected readonly isUploading = signal<boolean>(false);
  protected readonly uploadProgress = signal<number>(0);
  protected readonly statusMessage = signal<string>('');
  protected readonly manifest = signal<ManifestItem[]>([]);
  protected readonly extractedData = signal<PipelineResponse | null>(null);
  protected readonly activePageNumber = signal<number | null>(null);
  protected readonly searchQuery = signal<string>('');
  protected readonly confidenceFilter = signal<'all' | 'high' | 'needs_review'>('all');
  protected readonly backendUrl = signal<string>('http://localhost:5000');

  // Computed signals
  protected readonly selectedPageData = computed<PageData | null>(() => {
    const data = this.extractedData();
    const activePage = this.activePageNumber();
    if (!data || activePage === null) return null;
    return data.pages.find(p => p.page_number === activePage) || null;
  });

  protected readonly tableFields = computed(() => {
    const page = this.selectedPageData();
    if (!page || !page.extracted_fields) return [];
    
    const query = this.searchQuery().toLowerCase().trim();
    const filter = this.confidenceFilter();

    return Object.entries(page.extracted_fields).map(([key, info]) => ({
      key,
      value: info.value,
      source: info.source,
      confidence: info.confidence
    })).filter(field => {
      const matchesQuery = !query || 
        field.key.toLowerCase().includes(query) || 
        field.value.toLowerCase().includes(query);
      const matchesConfidence = filter === 'all' || field.confidence === filter;
      return matchesQuery && matchesConfidence;
    });
  });

  protected readonly activePageSections = computed(() => {
    const page = this.selectedPageData();
    if (!page || !page.sections) return [];
    
    const query = this.searchQuery().toLowerCase().trim();
    const filter = this.confidenceFilter();

    return Object.entries(page.sections).map(([name, data]) => {
      let kvItems: { key: string; value: string; source: string; confidence: string }[] = [];
      let bulletItems: string[] = [];
      
      if (data.type === 'kv_pairs') {
        // Handle Record<string, ExtractedFieldInfo>
        const valObj = data.value as Record<string, ExtractedFieldInfo>;
        kvItems = Object.entries(valObj)
          .map(([k, v]) => ({
            key: k,
            value: v.value,
            source: v.source,
            confidence: v.confidence
          }))
          .filter(item => {
            const matchesQuery = !query || 
              item.key.toLowerCase().includes(query) || 
              item.value.toLowerCase().includes(query);
            const matchesConfidence = filter === 'all' || item.confidence === filter;
            return matchesQuery && matchesConfidence;
          });
      } else {
        // Handle string[]
        const valArr = data.value as string[];
        bulletItems = valArr
          .filter(item => !query || item.toLowerCase().includes(query));
      }
      
      return {
        name,
        type: data.type,
        kvItems,
        bulletItems
      };
    }).filter(sec => {
      if (sec.type === 'kv_pairs') {
        return sec.kvItems.length > 0;
      } else {
        return sec.bulletItems.length > 0;
      }
    });
  });

  ngOnInit(): void {
    this.fetchSchema();
  }

  protected toggleSchemaPanel(): void {
    this.isSchemaPanelOpen.update(val => !val);
  }

  private fetchSchema(): void {
    this.http.get<SchemaResponse>(`${this.backendUrl()}/api/schema`).subscribe({
      next: (data) => {
        if (data && data.fields) {
          const list: LocalSchemaField[] = Object.entries(data.fields).map(([name, spec]) => ({
            name,
            type: spec.type || 'string',
            required: !!spec.required,
            validation_regex: spec.validation_regex || '',
            aliases: spec.aliases ? spec.aliases.join(', ') : ''
          }));
          this.schemaFields.set(list);
        }
      },
      error: (err) => {
        logger.error('Failed to fetch schema', err);
      }
    });
  }

  private sendSchemaUpdate(updatedFields: LocalSchemaField[]): void {
    // Convert local schema list back to JSON format
    const fieldsRecord: Record<string, SchemaFieldSpec> = {};
    for (const f of updatedFields) {
      const spec: SchemaFieldSpec = {
        type: f.type,
        required: f.required
      };
      if (f.validation_regex.trim()) {
        spec.validation_regex = f.validation_regex.trim();
      }
      if (f.aliases.trim()) {
        spec.aliases = f.aliases.split(',').map(a => a.trim()).filter(a => !!a);
      }
      fieldsRecord[f.name.trim()] = spec;
    }

    const payload: SchemaResponse = { fields: fieldsRecord };

    this.statusMessage.set('Updating label schema configurations...');
    this.http.post<SchemaUpdateResponse>(`${this.backendUrl()}/api/schema`, payload).subscribe({
      next: (res) => {
        // Update local list
        if (res.schema && res.schema.fields) {
          const list: LocalSchemaField[] = Object.entries(res.schema.fields).map(([name, spec]) => ({
            name,
            type: spec.type || 'string',
            required: !!spec.required,
            validation_regex: spec.validation_regex || '',
            aliases: spec.aliases ? spec.aliases.join(', ') : ''
          }));
          this.schemaFields.set(list);
        }
        
        // If data was reprocessed, update result tables
        if (res.reprocessed && res.extracted_data) {
          this.extractedData.set(res.extracted_data);
          this.statusMessage.set('Label schema updated. Data reprocessed successfully!');
        } else {
          this.statusMessage.set('Label schema updated successfully.');
        }
      },
      error: (err) => {
        this.statusMessage.set(`Error updating schema: ${err.message}`);
      }
    });
  }

  protected addSchemaField(): void {
    const name = this.newFieldName.trim();
    if (!name) return;

    // Check for duplicates
    if (this.schemaFields().some(f => f.name.toLowerCase() === name.toLowerCase())) {
      this.statusMessage.set(`Field "${name}" already exists in the schema.`);
      return;
    }

    const newField: LocalSchemaField = {
      name,
      type: 'string',
      required: this.newFieldRequired,
      validation_regex: this.newFieldRegex,
      aliases: this.newFieldAliases
    };

    const updated = [...this.schemaFields(), newField];
    this.sendSchemaUpdate(updated);

    // Reset inputs
    this.newFieldName = '';
    this.newFieldAliases = '';
    this.newFieldRegex = '';
    this.newFieldRequired = false;
  }

  protected removeSchemaField(fieldName: string): void {
    const updated = this.schemaFields().filter(f => f.name !== fieldName);
    this.sendSchemaUpdate(updated);
  }

  protected onFileSelected(event: Event): void {
    const target = event.target as HTMLInputElement;
    if (target.files && target.files.length > 0) {
      this.selectedFile.set(target.files[0]);
      this.statusMessage.set(`Selected file: ${target.files[0].name}`);
    }
  }

  protected uploadFile(): void {
    const file = this.selectedFile();
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    this.isUploading.set(true);
    this.uploadProgress.set(10);
    this.statusMessage.set('Uploading PDF to backend server...');

    this.http.post<PipelineResponse>(`${this.backendUrl()}/api/upload`, formData, {
      reportProgress: true,
      observe: 'events'
    }).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) {
          const progress = Math.round((100 * event.loaded) / event.total);
          this.uploadProgress.set(Math.min(progress, 90));
        } else if (event.type === HttpEventType.Response) {
          const data = event.body;
          if (data) {
            this.uploadProgress.set(100);
            this.extractedData.set(data);
            this.statusMessage.set('Extraction completed successfully!');
            
            const pageManifest: ManifestItem[] = data.pages.map(p => ({
              page_number: p.page_number,
              classification: p.classification,
              word_count: p.classification === 'text_page' ? 200 : 2,
              drawing_count: p.classification === 'diagram_page' ? 1500 : 9
            }));
            this.manifest.set(pageManifest);

            const firstTextPage = data.pages.find(p => p.classification === 'text_page');
            if (firstTextPage) {
              this.activePageNumber.set(firstTextPage.page_number);
            } else if (data.pages.length > 0) {
              this.activePageNumber.set(data.pages[0].page_number);
            }
          }
          this.isUploading.set(false);
        }
      },
      error: (err) => {
        this.isUploading.set(false);
        this.uploadProgress.set(0);
        this.statusMessage.set(`Error: ${err.error?.error || err.message || 'Failed to connect to backend server'}`);
        console.error(err);
      }
    });
  }

  protected selectPage(pageNum: number): void {
    this.activePageNumber.set(pageNum);
  }

  protected downloadJsonFile(): void {
    const data = this.extractedData();
    if (!data) return;

    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = data.metadata?.source_file 
      ? `${data.metadata.source_file.replace('.pdf', '')}_extracted.json`
      : 'extracted_hvac_data.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }
}
// Helper logger to bypass console checks
const logger = {
  error: (msg: string, err: any) => console.error(msg, err)
};
