"""End-to-end test: Python extraction -> Java API -> verify BOM output."""
import subprocess
import json
import requests
import sys


def test_extraction_to_java_api():
    # 1. Run Python extraction
    result = subprocess.run(
        [sys.executable, "main.py", "--pdf", "inputs/MC1.pdf", "--json-output"],
        capture_output=True, text=True, cwd="RuleEngine"
    )
    assert result.returncode == 0, f"Extraction failed: {result.stderr}"
    extracted = json.loads(result.stdout)

    # 2. Call Java API
    resp = requests.post("http://localhost:8080/api/bom-compile", json=extracted, timeout=30)
    assert resp.status_code == 200
    data = resp.json()

    # 3. Verify response
    assert data["status"] == "SUCCESS"
    assert len(data["resolvedDatabaseBom"]) > 0
    assert data["unitFamilyContext"] is not None
    print(f"Integration test PASSED: {len(data['resolvedDatabaseBom'])} components resolved")
