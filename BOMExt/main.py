import os
import shutil
import tempfile
from typing import List, Optional
from fastapi import FastAPI, File, UploadFile, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from pipeline import run_pipeline
import label_registry
import targeted_extractor

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global in-memory store for the last successful extraction result
last_extraction_result: Optional[dict] = None

# Pydantic Schemas for Requests
class LabelCreate(BaseModel):
    label: str
    aliases: Optional[List[str]] = []
    category: Optional[str] = None
    match_strategy: Optional[str] = "fuzzy"
    case_sensitive: Optional[bool] = False

class LabelUpdate(BaseModel):
    label: Optional[str] = None
    aliases: Optional[List[str]] = None
    category: Optional[str] = None
    match_strategy: Optional[str] = None
    case_sensitive: Optional[bool] = None

class AliasCreate(BaseModel):
    alias: str

class SearchRequest(BaseModel):
    label_ids: Optional[List[str]] = None
    extraction_result: Optional[dict] = None

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/extract")
async def extract(file: UploadFile = File(...)):
    global last_extraction_result
    if not file.filename.lower().endswith(".pdf") and file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are accepted")
    temp_dir = tempfile.mkdtemp()
    try:
        pdf_path = os.path.join(temp_dir, file.filename)
        with open(pdf_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        try:
            result = run_pipeline(pdf_path)
            last_extraction_result = result
            return result
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
    finally:
        shutil.rmtree(temp_dir)

# ENDPOINT 1: GET /labels
@app.get("/labels")
def get_labels(category: str = None):
    return {
        "labels": label_registry.list_labels(category),
        "categories": label_registry.get_categories()
    }

# ENDPOINT 2: POST /labels
@app.post("/labels")
def create_label(body: LabelCreate):
    try:
        new_label = label_registry.add_label(
            label=body.label,
            aliases=body.aliases,
            category=body.category,
            match_strategy=body.match_strategy,
            case_sensitive=body.case_sensitive
        )
        return new_label
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e))

# ENDPOINT 3: DELETE /labels/{label_id}
@app.delete("/labels/{label_id}")
def delete_label(label_id: str):
    found = label_registry.remove_label(label_id)
    if not found:
        raise HTTPException(status_code=404, detail=f"Label with ID {label_id} not found")
    return {"deleted": True}

# ENDPOINT 4: PATCH /labels/{label_id}
@app.patch("/labels/{label_id}")
def patch_label(label_id: str, body: LabelUpdate):
    # Get only the fields explicitly provided in the request body
    update_data = body.model_dump(exclude_unset=True) if hasattr(body, "model_dump") else body.dict(exclude_unset=True)
    try:
        updated = label_registry.update_label(label_id, **update_data)
        return updated
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

# ENDPOINT 5: POST /labels/{label_id}/aliases
@app.post("/labels/{label_id}/aliases")
def create_alias(label_id: str, body: AliasCreate):
    try:
        updated = label_registry.add_alias(label_id, body.alias)
        return updated
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

# ENDPOINT 6: POST /search
@app.post("/search")
def search(body: SearchRequest):
    global last_extraction_result
    
    if body.extraction_result is not None:
        record = body.extraction_result
    elif last_extraction_result is not None:
        record = last_extraction_result
    else:
        raise HTTPException(
            status_code=400,
            detail="No extraction result available. Please run /extract first or provide extraction_result."
        )
        
    final_record = record.get("final_record")
    if not final_record:
        raise HTTPException(status_code=400, detail="Invalid extraction result: missing final_record.")
        
    return targeted_extractor.search_in_record(
        final_record=final_record,
        label_ids=body.label_ids
    )

# ENDPOINT 7: GET /search/export
@app.get("/search/export")
def search_export(format: str = "flat", label_ids: list[str] = Query(None)):
    global last_extraction_result
    
    if last_extraction_result is None:
        raise HTTPException(
            status_code=400,
            detail="No extraction result available. Please run /extract first."
        )
        
    final_record = last_extraction_result.get("final_record")
    if not final_record:
        raise HTTPException(status_code=400, detail="Invalid extraction result: missing final_record.")
        
    search_results = targeted_extractor.search_in_record(
        final_record=final_record,
        label_ids=label_ids
    )
    
    return targeted_extractor.export_results(search_results, format=format)

# ENDPOINT 8: GET /labels/categories
@app.get("/labels/categories")
def get_categories_endpoint():
    return {"categories": label_registry.get_categories()}
