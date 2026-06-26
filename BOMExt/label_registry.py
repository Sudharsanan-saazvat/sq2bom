import json
import os
import uuid
from datetime import datetime

REGISTRY_FILE = "label_registry.json"

def load_registry() -> dict:
    """Load registry from label_registry.json. Create with empty structure if not exists."""
    if not os.path.exists(REGISTRY_FILE):
        empty_structure = {
            "labels": [],
            "categories": [],
            "last_updated": datetime.now().isoformat()
        }
        with open(REGISTRY_FILE, "w", encoding="utf-8") as f:
            json.dump(empty_structure, f, indent=2)
        return empty_structure
    
    with open(REGISTRY_FILE, "r", encoding="utf-8") as f:
        try:
            return json.load(f)
        except json.JSONDecodeError:
            empty_structure = {
                "labels": [],
                "categories": [],
                "last_updated": datetime.now().isoformat()
            }
            with open(REGISTRY_FILE, "w", encoding="utf-8") as fw:
                json.dump(empty_structure, fw, indent=2)
            return empty_structure

def save_registry(registry: dict) -> None:
    """Save registry to label_registry.json with indent=2."""
    registry["last_updated"] = datetime.now().isoformat()
    with open(REGISTRY_FILE, "w", encoding="utf-8") as f:
        json.dump(registry, f, indent=2)

def add_label(label: str, aliases: list[str] = None,
              category: str = None,
              match_strategy: str = "fuzzy",
              case_sensitive: bool = False) -> dict:
    """Validate, add and save new label."""
    if aliases is None:
        aliases = []
    
    if not isinstance(label, str) or not label.strip():
        raise ValueError("Label must be a non-empty string.")
    
    valid_strategies = {"exact", "fuzzy", "contains"}
    if match_strategy not in valid_strategies:
        raise ValueError(f"Match strategy must be one of {valid_strategies}")
    
    registry = load_registry()
    
    # Check duplicate case-insensitive
    target_lower = label.strip().lower()
    for l in registry.get("labels", []):
        if l["label"].strip().lower() == target_lower:
            raise ValueError(f"Label already exists: {label}")
            
    new_label = {
        "id": str(uuid.uuid4()),
        "label": label,
        "aliases": list(aliases),
        "category": category,
        "created_at": datetime.now().isoformat(),
        "match_strategy": match_strategy,
        "case_sensitive": case_sensitive
    }
    
    registry.setdefault("labels", []).append(new_label)
    
    if category:
        categories = registry.setdefault("categories", [])
        if category not in categories:
            categories.append(category)
            
    save_registry(registry)
    return new_label

def remove_label(label_id: str) -> bool:
    """Remove label by id."""
    registry = load_registry()
    labels = registry.get("labels", [])
    initial_len = len(labels)
    registry["labels"] = [l for l in labels if l["id"] != label_id]
    
    if len(registry["labels"]) < initial_len:
        save_registry(registry)
        return True
    return False

def update_label(label_id: str, **kwargs) -> dict:
    """Update existing label fields."""
    allowed_keys = {"label", "aliases", "category", "match_strategy", "case_sensitive"}
    invalid_keys = set(kwargs.keys()) - allowed_keys
    if invalid_keys:
        raise ValueError(f"Invalid fields to update: {invalid_keys}")
        
    registry = load_registry()
    labels = registry.get("labels", [])
    
    target_label = None
    for l in labels:
        if l["id"] == label_id:
            target_label = l
            break
            
    if not target_label:
        raise ValueError(f"Label with ID {label_id} not found.")
        
    if "label" in kwargs:
        val = kwargs["label"]
        if not isinstance(val, str) or not val.strip():
            raise ValueError("Label must be a non-empty string.")
        # Check duplicate case-insensitive (excluding itself)
        val_lower = val.strip().lower()
        for l in labels:
            if l["id"] != label_id and l["label"].strip().lower() == val_lower:
                raise ValueError(f"Label already exists: {val}")
        target_label["label"] = val
        
    if "aliases" in kwargs:
        target_label["aliases"] = list(kwargs["aliases"])
        
    if "category" in kwargs:
        cat = kwargs["category"]
        target_label["category"] = cat
        if cat:
            categories = registry.setdefault("categories", [])
            if cat not in categories:
                categories.append(cat)
                
    if "match_strategy" in kwargs:
        strat = kwargs["match_strategy"]
        valid_strategies = {"exact", "fuzzy", "contains"}
        if strat not in valid_strategies:
            raise ValueError(f"Match strategy must be one of {valid_strategies}")
        target_label["match_strategy"] = strat
        
    if "case_sensitive" in kwargs:
        target_label["case_sensitive"] = bool(kwargs["case_sensitive"])
        
    save_registry(registry)
    return target_label

def list_labels(category: str = None) -> list[dict]:
    """Return all labels, optionally filtered by category, sorted by category then label."""
    registry = load_registry()
    labels = registry.get("labels", [])
    
    if category is not None:
        labels = [l for l in labels if l["category"] == category]
        
    return sorted(labels, key=lambda x: (x.get("category") or "", x.get("label") or ""))

def add_alias(label_id: str, alias: str) -> dict:
    """Add alias to label's aliases if not present."""
    registry = load_registry()
    labels = registry.get("labels", [])
    
    target_label = None
    for l in labels:
        if l["id"] == label_id:
            target_label = l
            break
            
    if not target_label:
        raise ValueError(f"Label with ID {label_id} not found.")
        
    aliases = target_label.setdefault("aliases", [])
    if alias not in aliases:
        aliases.append(alias)
        save_registry(registry)
        
    return target_label

def get_categories() -> list[str]:
    """Return sorted list of all categories."""
    registry = load_registry()
    return sorted(registry.get("categories", []))
