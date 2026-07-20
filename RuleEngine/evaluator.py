import json
from typing import Any, Dict, List, Union

def evaluate_predicate(predicate: Union[None, str, dict, list], features: Dict[str, str]) -> bool:
    """
    Parses and evaluates the conditional rule_predicate_json field and cross-checks it with
    evaluated model features. Supports EQUALS, CONTAINS, and NOT_CONTAINS filters.
    Case-sensitivity is entirely normalized out.
    """
    if predicate is None:
        return True

    # If it is a string representation of JSON, load it
    if isinstance(predicate, str):
        predicate = predicate.strip()
        if not predicate:
            return True
        try:
            predicate = json.loads(predicate)
        except Exception:
            return False

    # Normalize structure to handle 'rules' list or 'conditions' list or flat rule
    logic_group = "AND"
    conditions = []
    
    if isinstance(predicate, list):
        conditions = predicate
    elif isinstance(predicate, dict):
        if "rules" in predicate and isinstance(predicate["rules"], list):
            conditions = predicate["rules"]
            logic_group = predicate.get("condition_group", "AND").upper()
        elif "conditions" in predicate and isinstance(predicate["conditions"], list):
            conditions = predicate["conditions"]
            logic_group = predicate.get("logic", "AND").upper()
        elif "field" in predicate or "document_field" in predicate:
            conditions = [predicate]
        else:
            # Empty or unmapped dictionary structure
            return True
    else:
        return True

    results = []
    # Evaluate all conditions
    for cond in conditions:
        if not isinstance(cond, dict):
            continue
            
        field = cond.get("document_field") or cond.get("field")
        operator = cond.get("operator")
        value = cond.get("value")
        
        if not field or not operator or value is None:
            continue
            
        # Normalize target attribute and filter value
        feat_val = str(features.get(field, "")).strip().lower()
        rule_val = str(value).strip().lower()
        op = str(operator).strip().upper()
        
        if op == "EQUALS":
            results.append(feat_val == rule_val)
        elif op == "CONTAINS":
            results.append(rule_val in feat_val)
        elif op == "NOT_CONTAINS":
            results.append(rule_val not in feat_val)
        else:
            # Unknown operator, condition fails
            results.append(False)

    if not results:
        return True
        
    return all(results) if logic_group == "AND" else any(results)
