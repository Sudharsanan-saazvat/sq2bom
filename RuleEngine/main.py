import os
import sys
import shutil
import tempfile
from typing import List, Optional
from pydantic import BaseModel
from fastapi import FastAPI, File, UploadFile, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import psycopg2

# Add BOMExt directory to system path
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), "BOMExt"))

from orchestrator import BOMOrchestrator
from compiler import UnmappedModelError
from pipeline import run_pipeline
import label_registry
import targeted_extractor

# Override the registry file path dynamically to point to BOMExt folder
label_registry.REGISTRY_FILE = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "BOMExt",
    "label_registry.json"
)

app = FastAPI(
    title="Manufacturing Order BOM Configurator & Generation Engine",
    description="Backend API and Web Client for dynamic BOM configuration.",
    version="1.0.0"
)

# Enable CORS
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

def get_db_connection():
    return psycopg2.connect(
        host="localhost",
        port=5432,
        user="postgres",
        password="Saazvat@123",
        database="masterbom"
    )

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/api/upload")
async def upload_pdf(
    file: UploadFile = File(...),
    base_order_number: str = Query("14713", alias="baseOrderNumber")
):
    """
    Accepts a PDF sales quote/submittal, extracts nomenclature/attributes,
    and returns a structured list of Manufacturing Orders split by routing categories.
    """
    global last_extraction_result
    
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    # Create a temporary file
    temp_dir = tempfile.mkdtemp()
    temp_file_path = os.path.join(temp_dir, file.filename)
    
    try:
        # Save upload to temporary path
        with open(temp_file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        # Connect to DB and process
        conn = get_db_connection()
        try:
            orchestrator = BOMOrchestrator(conn)
            manufacturing_orders = orchestrator.process_pdf(
                pdf_path=temp_file_path,
                base_order_number=base_order_number
            )
            
            # Extract metadata and specs using the original pipeline
            ext_res = run_pipeline(temp_file_path)
            last_extraction_result = ext_res
            
            meta = ext_res.get("final_record", {}).get("metadata", {})
            model_str = meta.get("model_number")
            features = orchestrator.parser.parse(model_str) if model_str else {}
            
            return {
                "success": True,
                "metadata": {
                    "model_string": model_str or "Unknown",
                    "quantity": features.get("quantity", 1),
                    "power_supply": features.get("power_supply_digit", "Unknown"),
                    "size": features.get("nominal_capacity", "Unknown"),
                    "cabinet": features.get("cabinet", "Unknown"),
                    "cooling": features.get("cooling", "Unknown"),
                    "full_metadata": meta
                },
                "manufacturing_orders": manufacturing_orders,
                "final_record": ext_res.get("final_record"),
                "verification": ext_res.get("verification"),
                "classifications": ext_res.get("classifications"),
                "pipeline_meta": ext_res.get("pipeline_meta")
            }
            
        except UnmappedModelError as e:
            raise HTTPException(status_code=422, detail=f"Unmapped Model Error: {str(e)}")
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Engine Processing Error: {str(e)}")
        finally:
            conn.close()
            
    finally:
        # Clean up temporary file
        if os.path.exists(temp_file_path):
            os.remove(temp_file_path)
        shutil.rmtree(temp_dir)

@app.post("/extract")
async def extract(file: UploadFile = File(...)):
    """Original legacy extract endpoint for backward compatibility."""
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

# Label registry endpoints
@app.get("/labels")
def get_labels(category: str = None):
    return {
        "labels": label_registry.list_labels(category),
        "categories": label_registry.get_categories()
    }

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

@app.delete("/labels/{label_id}")
def delete_label(label_id: str):
    found = label_registry.remove_label(label_id)
    if not found:
        raise HTTPException(status_code=404, detail=f"Label with ID {label_id} not found")
    return {"deleted": True}

@app.patch("/labels/{label_id}")
def patch_label(label_id: str, body: LabelUpdate):
    update_data = body.model_dump(exclude_unset=True) if hasattr(body, "model_dump") else body.dict(exclude_unset=True)
    try:
        updated = label_registry.update_label(label_id, **update_data)
        return updated
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@app.post("/labels/{label_id}/aliases")
def create_alias(label_id: str, body: AliasCreate):
    try:
        updated = label_registry.add_alias(label_id, body.alias)
        return updated
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

# Search endpoints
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

@app.get("/labels/categories")
def get_categories_endpoint():
    return {"categories": label_registry.get_categories()}

# Serve Angular static files from the browser distribution folder if it exists
angular_dist_path = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "BOMExt",
    "frontend",
    "dist",
    "frontend",
    "browser"
)

@app.get("/", response_class=HTMLResponse)
async def serve_frontend():
    """Serves the main single-page web app (preferring the Angular build)."""
    angular_index = os.path.join(angular_dist_path, "index.html")
    if os.path.exists(angular_index):
        with open(angular_index, "r", encoding="utf-8") as f:
            return f.read()
            
    index_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "index.html")
    if not os.path.exists(index_path):
        raise HTTPException(status_code=404, detail="index.html not found.")
    with open(index_path, "r", encoding="utf-8") as f:
        return f.read()

if os.path.exists(angular_dist_path):
    app.mount("/", StaticFiles(directory=angular_dist_path, html=True), name="static")

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
