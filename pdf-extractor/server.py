import os
import sys
import logging
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import tempfile
import json
import yaml

# Ensure imports work
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from pipeline import ExtractionPipeline

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes (Angular integration)

# Logging configuration
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

# Settings file check
SETTINGS_PATH = "pdf_extractor/config/settings.yaml"
SCHEMA_PATH = "pdf_extractor/config/field_schema.json"

# Track the last processed PDF path for re-processing when schema changes
LAST_UPLOADED_PDF = None

@app.route("/api/upload", methods=["POST"])
def upload_pdf():
    """
    Receives PDF via file upload, runs the extraction pipeline, 
    and returns page classification and extracted key-values.
    """
    global LAST_UPLOADED_PDF
    if "file" not in request.files:
        return jsonify({"error": "No file part in the request"}), 400
        
    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "No file selected for uploading"}), 400
        
    if not file.filename.lower().endswith(".pdf"):
        return jsonify({"error": "Only PDF files are supported"}), 400

    try:
        # Save file to a stable location under output/ to allow re-processing
        output_dir = "output"
        os.makedirs(output_dir, exist_ok=True)
        temp_path = os.path.join(output_dir, "last_uploaded.pdf")
        
        file.save(temp_path)
        LAST_UPLOADED_PDF = temp_path
        logger.info(f"Saved uploaded file to {temp_path}")

        # Instantiate pipeline and override input_pdf
        pipeline = ExtractionPipeline(settings_path=SETTINGS_PATH)
        pipeline.input_pdf = temp_path
        
        # Run extraction
        logger.info("Running extraction pipeline...")
        extracted_data = pipeline.run()
        
        return jsonify(extracted_data)
        
    except Exception as e:
        logger.exception("Pipeline extraction failed")
        return jsonify({"error": str(e)}), 500

@app.route("/api/schema", methods=["GET"])
def get_schema():
    """
    Returns the current field schema configuration.
    """
    try:
        with open(SCHEMA_PATH, "r") as f:
            schema = json.load(f)
        return jsonify(schema)
    except Exception as e:
        return jsonify({"error": f"Failed to load schema: {str(e)}"}), 500

@app.route("/api/schema", methods=["POST"])
def update_schema():
    """
    Updates the field schema configuration and dynamically re-processes
    the last uploaded PDF (if available) with the new schema rules.
    """
    global LAST_UPLOADED_PDF
    data = request.get_json()
    if not data or "fields" not in data:
        return jsonify({"error": "Invalid schema data structure"}), 400
        
    try:
        # Write updated schema configuration to file
        with open(SCHEMA_PATH, "w") as f:
            json.dump(data, f, indent=2)
        logger.info("Field schema updated via API")
        
        response_payload = {
            "schema": data,
            "reprocessed": False
        }
        
        # If a PDF was previously uploaded in the session, re-process it
        if LAST_UPLOADED_PDF and os.path.exists(LAST_UPLOADED_PDF):
            logger.info(f"Re-running extraction pipeline on: {LAST_UPLOADED_PDF}")
            pipeline = ExtractionPipeline(settings_path=SETTINGS_PATH)
            pipeline.input_pdf = LAST_UPLOADED_PDF
            extracted_data = pipeline.run()
            
            response_payload["extracted_data"] = extracted_data
            response_payload["reprocessed"] = True
            
        return jsonify(response_payload)
        
    except Exception as e:
        logger.exception("Failed to update schema or re-run extraction")
        return jsonify({"error": str(e)}), 500

@app.route("/api/download-json", methods=["POST"])
def download_json():
    """
    Saves and sends back a downloadable JSON file containing the posted data.
    """
    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400
        
    try:
        temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=".json", mode="w", encoding="utf-8")
        json.dump(data, temp_file, indent=2)
        temp_file.close()
        
        return send_file(
            temp_file.name,
            as_attachment=True,
            download_name="extracted_hvac_data.json",
            mimetype="application/json"
        )
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    logger.info(f"Starting Flask backend server on port {port}...")
    app.run(host="0.0.0.0", port=port, debug=False)
