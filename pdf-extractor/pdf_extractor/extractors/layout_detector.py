import os
import re
import yaml

class LayoutDetector:
    def __init__(self, settings_path="pdf_extractor/config/settings.yaml"):
        # Resolve settings path
        if not os.path.exists(settings_path):
            settings_path = os.path.join(
                os.path.dirname(os.path.dirname(os.path.dirname(__file__))), 
                "pdf_extractor", "config", "settings.yaml"
            )
            
        with open(settings_path, "r", encoding="utf-8") as f:
            self.settings = yaml.safe_load(f)
            
        layout = self.settings.get("layout", {})
        self.gap_threshold = layout.get("column_gap_threshold", 50)
        self.min_gap = layout.get("label_value_min_gap", 15)
        self.bullet_markers = self.settings.get("bullet_markers", ["●", "•", "-", "*"])

    def detect_column_split(self, page, gap_threshold=None) -> float | None:
        """
        Finds the X-coordinate gap that separates left/right columns, if any.
        Uses a vertical projection histogram (valley detection) to locate vertical empty gutters.
        """
        words = page.get_text("words")
        if not words:
            return None
            
        page_width = int(page.rect.width)
        bins = [0] * page_width
        
        page_height = page.rect.height
        y_min = page_height * 0.1
        y_max = page_height * 0.9
        
        for w in words:
            y_center = (w[1] + w[3]) / 2
            if not (y_min < y_center < y_max):
                continue
            x0 = max(0, min(page_width - 1, int(w[0])))
            x1 = max(0, min(page_width - 1, int(w[2])))
            for x in range(x0, x1 + 1):
                bins[x] += 1
                
        # Look for the minimum overlap in the middle 30% to 70% of the page width
        mid_min = int(page_width * 0.3)
        mid_max = int(page_width * 0.7)
        
        min_overlap = min(bins[mid_min:mid_max])
        
        # A valid column split gutter must have a low overlap count (<= 6)
        if min_overlap > 6:
            return None
            
        # Find the segment of bins with overlap close to the minimum
        matching_indices = [x for x in range(mid_min, mid_max) if bins[x] <= min_overlap + 1]
        
        segments = []
        if matching_indices:
            start = matching_indices[0]
            prev = matching_indices[0]
            for x in matching_indices[1:]:
                if x == prev + 1:
                    prev = x
                else:
                    segments.append((prev - start + 1, start, prev))
                    start = x
                    prev = x
            segments.append((prev - start + 1, start, prev))
            
            # Pick the longest gutter segment
            best_segment = max(segments, key=lambda s: s[0])
            gutter_width = best_segment[0]
            gutter_start = best_segment[1]
            
            # The split point is the center of this gutter
            return gutter_start + (gutter_width / 2)
            
        return None  # single-column page

    def split_label_value(self, row_words, min_gap=None) -> tuple[str, str | None]:
        """
        Splits row words into a label and a value using X-gap analysis.
        """
        if min_gap is None:
            min_gap = self.min_gap
            
        sorted_words = sorted(row_words, key=lambda w: w[0])
        if not sorted_words:
            return "", None
            
        for i in range(len(sorted_words) - 1):
            gap = sorted_words[i+1][0] - sorted_words[i][2]
            if gap > min_gap:
                label = " ".join(w[4] for w in sorted_words[:i+1])
                value = " ".join(w[4] for w in sorted_words[i+1:])
                return label.strip(), value.strip()
                
        return " ".join(w[4] for w in sorted_words), None

    def is_bullet_section(self, rows_text, bullet_markers=None) -> bool:
        """
        Classifies if a section is a bullet list based on fraction of bullet lines.
        """
        if bullet_markers is None:
            bullet_markers = self.bullet_markers
            
        if not rows_text:
            return False
            
        bullet_count = 0
        for line in rows_text:
            s_line = line.strip()
            if any(s_line.startswith(m) for m in bullet_markers):
                bullet_count += 1
                
        return (bullet_count / len(rows_text)) > 0.5

    def extract_bullet_list(self, rows_text, bullet_markers=None) -> list[str]:
        """
        Extracts clean text lines from a bullet list section.
        """
        if bullet_markers is None:
            bullet_markers = self.bullet_markers
            
        cleaned_lines = []
        for line in rows_text:
            s_line = line.strip()
            for m in bullet_markers:
                if s_line.startswith(m):
                    s_line = s_line[len(m):].strip()
                    break
            cleaned_lines.append(s_line)
        return cleaned_lines
