import os
import sys
import logging
import json
import yaml
import requests
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import tempfile
import hmac
import hashlib

# Ensure imports work
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from pipeline import ExtractionPipeline

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Logging configuration
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

# Settings file check
SETTINGS_PATH = "pdf_extractor/config/settings.yaml"

@app.route("/api/upload", methods=["POST"])
def upload_pdf():
    """
    Receives PDF via file upload or file_path, runs the extraction pipeline,
    and POSTs results to webhook_url if provided.
    """
    try:
        # Check if file is uploaded directly
        if "file" in request.files:
            file = request.files["file"]
            if file.filename == "" or not file.filename.lower().endswith(".pdf"):
                return jsonify({"error": "Invalid PDF file"}), 400
            
            # Save uploaded file
            output_dir = "output"
            os.makedirs(output_dir, exist_ok=True)
            temp_path = os.path.join(output_dir, "last_uploaded.pdf")
            file.save(temp_path)
            input_pdf = temp_path
            document_id = request.form.get("document_id")
            
        # Check if file_path is provided
        elif request.json and "file_path" in request.json:
            input_pdf = request.json["file_path"]
            document_id = request.json.get("document_id")
        else:
            return jsonify({"error": "No file or file_path provided"}), 400

        # Get webhook URL and schema version
        webhook_url = request.form.get("webhook_url") or (request.json.get("webhook_url") if request.json else None)
        schema_version = request.form.get("schema_version") or (request.json.get("schema_version") if request.json else "1.0")

        logger.info(f"Processing PDF: {input_pdf}")

        # Instantiate pipeline and override input_pdf
        # Accept optional in-memory schema from JSON payload or form data
        schema_payload = None
        if request.json and "schema" in request.json:
            schema_payload = request.json.get("schema")
        elif request.form and request.form.get("schema"):
            try:
                schema_payload = json.loads(request.form.get("schema"))
            except Exception:
                schema_payload = request.form.get("schema")

        pipeline = ExtractionPipeline(settings_path=SETTINGS_PATH, schema=schema_payload)
        pipeline.input_pdf = input_pdf
        
        # Run extraction
        logger.info("Running extraction pipeline...")
        extracted_data = pipeline.run()
        
        # Prepare webhook payload - convert to JSON strings for Java
        webhook_payload = {
            "documentId": int(document_id) if document_id else None,
            "manifest": json.dumps(extracted_data.get("manifest", [])),
            "extractedData": json.dumps(extracted_data),
            "schemaVersion": schema_version,
            "processedAt": extracted_data.get("metadata", {}).get("extraction_timestamp"),
            "status": "SUCCESS",
            "errorMessage": None
        }

        # Send to webhook if URL provided
        if webhook_url:
            try:
                logger.info(f"Sending extraction results to webhook: {webhook_url}")
                # Sign payload if secret present
                secret = os.environ.get("EXTRACTOR_WEBHOOK_SECRET")
                payload_bytes = json.dumps(webhook_payload, separators=(",", ":")).encode("utf-8")
                headers = {"Content-Type": "application/json"}
                if secret:
                    sig = hmac.new(secret.encode("utf-8"), payload_bytes, hashlib.sha256).hexdigest()
                    headers["X-Hub-Signature-256"] = f"sha256={sig}"

                response = requests.post(
                    webhook_url,
                    data=payload_bytes,
                    headers=headers,
                    timeout=30
                )

                if response.status_code in [200, 202]:
                    logger.info(f"Webhook call successful for document: {document_id}")
                else:
                    logger.error(f"Webhook returned status {response.status_code}: {response.text}")
                    
            except requests.exceptions.RequestException as e:
                logger.error(f"Failed to call webhook: {e}")
        
        # Return extraction data
        return jsonify(extracted_data)
        
    except Exception as e:
        logger.exception("Pipeline extraction failed")
        
        # Send error to webhook if provided
        webhook_url = request.form.get("webhook_url") or (request.json.get("webhook_url") if request.json else None)
        document_id = request.form.get("document_id") or (request.json.get("document_id") if request.json else None)
        
        if webhook_url and document_id:
            try:
                error_payload = {
                    "documentId": int(document_id),
                    "manifest": [],
                    "extractedData": None,
                    "schemaVersion": "1.0",
                    "processedAt": None,
                    "status": "FAILED",
                    "errorMessage": str(e)
                }
                requests.post(webhook_url, json=error_payload, timeout=10)
            except:
                pass
        
        return jsonify({"error": str(e)}), 500

@app.route("/api/schema", methods=["GET"])
def get_schema():
    """Returns the current field schema configuration."""
    try:
        schema_path = "pdf_extractor/config/field_schema.json"
        with open(schema_path, "r", encoding="utf-8") as f:
            schema = json.load(f)
        return jsonify(schema)
    except Exception as e:
        logger.error(f"Failed to load schema: {e}")
        return jsonify({"error": f"Failed to load schema: {str(e)}"}), 500

@app.route("/api/schema", methods=["POST"])
def update_schema():
    """Updates the field schema configuration and optionally reprocesses a file."""
    try:
        data = request.get_json()
        if not data or "fields" not in data:
            return jsonify({"error": "Invalid schema data structure"}), 400
        
        # Write updated schema to file
        schema_path = "pdf_extractor/config/field_schema.json"
        with open(schema_path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
        
        logger.info("Schema updated via API")
        
        # Check if a file was provided for reprocessing
        file_path = request.form.get("file_path") or request.json.get("file_path") if request.json else None
        
        if file_path:
            logger.info(f"Re-processing file: {file_path}")
            pipeline = ExtractionPipeline(settings_path=SETTINGS_PATH)
            pipeline.input_pdf = file_path
            extracted_data = pipeline.run()
            
            return jsonify({
                "schema": data,
                "reprocessed": True,
                "extracted_data": extracted_data
            })
        
        return jsonify({"schema": data, "reprocessed": False})
        
    except Exception as e:
        logger.exception("Failed to update schema")
        return jsonify({"error": str(e)}), 500

@app.route("/api/health", methods=["GET"])
def health_check():
    return jsonify({"status": "ok", "service": "pdf-extractor"})

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    logger.info(f"Starting Flask server on port {port}...")
    app.run(host="0.0.0.0", port=port, debug=False)