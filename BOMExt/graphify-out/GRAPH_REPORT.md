# Graph Report - BOMExt  (2026-06-15)

## Corpus Check
- 31 files · ~15,592 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 259 nodes · 321 edges · 22 communities (16 shown, 6 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]

## God Nodes (most connected - your core abstractions)
1. `AppComponent` - 24 edges
2. `ExtractorComponent` - 20 edges
3. `ExtractorComponent` - 19 edges
4. `classify_line()` - 13 edges
5. `options` - 13 edges
6. `parse_column_text()` - 12 edges
7. `check_section_header()` - 10 edges
8. `is_bullet_prefix()` - 8 edges
9. `classify_page()` - 8 edges
10. `words_to_lines()` - 7 edges

## Surprising Connections (you probably didn't know these)
- `extract_metadata()` --calls--> `classify_line()`  [EXTRACTED]
  metadata_extractor.py → line_classifier.py
- `classify_page()` --calls--> `classify_line()`  [EXTRACTED]
  page_classifier.py → line_classifier.py
- `classify_page()` --calls--> `detect_columns()`  [EXTRACTED]
  page_classifier.py → column_detector.py
- `extract_metadata()` --calls--> `words_to_lines()`  [EXTRACTED]
  metadata_extractor.py → column_detector.py
- `classify_page()` --calls--> `words_to_lines()`  [EXTRACTED]
  page_classifier.py → column_detector.py

## Communities (22 total, 6 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.23
Nodes (20): is_bullet_line(), is_noise_line(), is_section_header(), parse_column_text(), parse_label_value_line(), check_section_header(), classify_line(), get_noise_signals() (+12 more)

### Community 2 - "Community 2"
Cohesion: 0.11
Nodes (20): build, extract-i18n, serve, builder, configurations, defaultConfiguration, development, production (+12 more)

### Community 4 - "Community 4"
Cohesion: 0.14
Nodes (18): test, options, assets, browser, index, outputMode, outputPath, polyfills (+10 more)

### Community 5 - "Community 5"
Cohesion: 0.16
Nodes (14): adaptive_min_gap(), assign_words_to_columns(), detect_columns(), words_to_lines(), extract_metadata(), classify_page(), float, int (+6 more)

### Community 6 - "Community 6"
Cohesion: 0.07
Nodes (10): AppComponent, entries, query, res, compiled, fixture, appConfig, config (+2 more)

### Community 7 - "Community 7"
Cohesion: 0.14
Nodes (14): dependencies, @angular/common, @angular/compiler, @angular/core, @angular/forms, @angular/platform-browser, @angular/platform-browser-dynamic, @angular/platform-server (+6 more)

### Community 8 - "Community 8"
Cohesion: 0.08
Nodes (24): devDependencies, @angular/cli, @angular/compiler-cli, @angular-devkit/build-angular, jasmine-core, karma, karma-chrome-launcher, karma-coverage (+16 more)

### Community 9 - "Community 9"
Cohesion: 0.14
Nodes (13): Additional Resources, Building, Code scaffolding, code:bash (ng serve), code:bash (ng generate component component-name), code:bash (ng generate --help), code:bash (ng build), code:bash (ng test) (+5 more)

### Community 10 - "Community 10"
Cohesion: 0.18
Nodes (10): prefix, projectType, root, schematics, sourceRoot, newProjectRoot, projects, frontend (+2 more)

### Community 12 - "Community 12"
Cohesion: 0.31
Nodes (8): detect_columns(), extract_page_text(), extract_words_with_positions(), split_words_by_columns(), words_to_lines(), float, int, str

### Community 13 - "Community 13"
Cohesion: 0.33
Nodes (4): extract(), run_pipeline(), str, UploadFile

### Community 14 - "Community 14"
Cohesion: 0.33
Nodes (5): angularApp, app, browserDistFolder, reqHandler, serverDistFolder

## Knowledge Gaps
- **99 isolated node(s):** `int`, `int`, `str`, `int`, `float` (+94 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `ExtractorComponent` connect `Community 3` to `Community 6`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Why does `architect` connect `Community 2` to `Community 10`, `Community 4`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **What connects `int`, `int`, `str` to the rest of the system?**
  _99 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.11052631578947368 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.11052631578947368 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.11695906432748537 - nodes in this community are weakly interconnected._
- **Should `Community 4` be split into smaller, more focused modules?**
  _Cohesion score 0.13725490196078433 - nodes in this community are weakly interconnected._