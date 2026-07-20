## File Structure

### New Java Files (web-api)

| File | Responsibility |
|------|---------------|
| `dto/BomCompilationDto.java` | Request/Response DTOs for compilation endpoint |
| `service/BomCompilationService.java` | Orchestrator: receive extracted data → resolve → filter |
| `service/TonnageParser.java` | Parse "12 kW (3.5 Tons)" → "3.5-Ton / 12 kW" |
| `service/VoltageParser.java` | Parse "208V / 3-Phase / 60Hz" → "208/3/60" |
| `service/BomRuleFilter.java` | All 9 dynamic filter rules (ported _evaluate_level_2_rules) |
| `controller/BomCompilationController.java` | REST endpoint `POST /api/bom-compile` |

### Modified Java Files (web-api)

| File | Change |
|------|--------|
| `repository/UnitFamilyRepository.java` | Add `findBySizeNameAndPowerSupplyName()` query |
| `repository/BomPatternRepository.java` | Add fetch-join query for unit family + all related entities |

### Python (RuleEngine — stays, minor modification)

| File | Change |
|------|--------|
| `main.py` | Add CLI mode: accept PDF path as arg, output JSON to stdout (alongside existing __main__) |

### New Angular Files (web-app)

| File | Responsibility |
|------|---------------|
| `pages/features/rule-bom/components/bom-compile/bom-compile.component.ts` | Upload PDF or paste extracted JSON, call backend, show resolved BOM |
| `pages/features/rule-bom/bom-compile.routes.ts` | Route definition |
| `pages/features/rule-bom/services/bom-compile.service.ts` | HTTP service for compile endpoint |

### Modified Angular Files (web-app)

| File | Change |
|------|--------|
| `app.routes.ts` | Add route to bom-compile page |
| `core/layout/sidebar/sidebar.component.ts` | Add nav item for new BOM compilation page |

---

### Task 1: Add JPA Repository Queries

**Files:**
- Modify: `web-api/src/main/java/saazvat/com/web_api/repository/UnitFamilyRepository.java`
- Modify: `web-api/src/main/java/saazvat/com/web_api/repository/BomPatternRepository.java`

**Interfaces:**
- Produces: `UnitFamilyRepository.findBySizeNameAndPowerSupplyName(name, power)` → `Optional<UnitFamily>`
- Produces: `BomPatternRepository.findByUnitFamilyIdWithDetails(id)` → `List<Object[]>` (or use projection)

- [ ] **Step 1: Add query to UnitFamilyRepository**

```java
// UnitFamilyRepository.java — add:
Optional<UnitFamily> findBySizeNameAndPowerSupplyName(String sizeName, String powerSupplyName);
```

Spring Data derived query matches `UnitFamily.size.name` and `UnitFamily.powerSupply.name` paths.

- [ ] **Step 2: Add fetch query to BomPatternRepository**

The Python query fetches 8 columns across 7 joined tables. Use `@Query` with a projection interface:

```java
// BomPatternRepository.java — add:

public interface BomPatternProjection {
    UUID getBomPatternId();
    String getComponentName();
    String getCategoryName();
    String getQuantityName();
    String getRoutingName();
    UUID getMisysPartId();
    String getMisysPartNumber();
    String getMisysDescription();
}

@Query("""
    SELECT bp.id AS bomPatternId,
           c.name AS componentName,
           cat.name AS categoryName,
           q.name AS quantityName,
           r.name AS routingName,
           mpn.id AS misysPartId,
           mpn.name AS misysPartNumber,
           mpn.description AS misysDescription
    FROM BomPattern bp
    JOIN bp.bomConfig bc
    JOIN bc.component c
    LEFT JOIN c.category cat
    LEFT JOIN bc.quantity q
    LEFT JOIN bc.routing r
    JOIN bp.misysPartNumber mpn
    WHERE bp.unitFamily.id = :unitFamilyId
      AND bp.isActive = true AND bp.isDeleted = false
""")
List<BomPatternProjection> findProjectedByUnitFamilyId(@Param("unitFamilyId") UUID unitFamilyId);
```

Note: `Component` entity has `categoryId` (UUID, not `@ManyToOne`), so the join `c.category cat` won't work directly. Use native query or adjust.

**Option A (native query — simpler, matches Python exactly):**

```java
@Query(value = """
    SELECT bp.id AS bom_pattern_id, c.name AS component_name,
           cat.name AS category_name, q.name AS quantity_name,
           r.name AS routing_name, mpn.id AS misys_part_id,
           mpn.name AS misys_part_number, mpn.description AS misys_description
    FROM public.bom_patterns bp
    INNER JOIN public.bom_configs bc ON bp.bom_config_id = bc.id
    INNER JOIN public.components c ON bc.component_id = c.id
    LEFT JOIN public.categories cat ON c.category_id = cat.id
    LEFT JOIN public.quantities q ON bc.quantity_id = q.id
    LEFT JOIN public.routings r ON bc.routing_id = r.id
    INNER JOIN public.misys_part_numbers mpn ON bp.misys_part_number_id = mpn.id
    WHERE bp.unit_family_id = :unitFamilyId
      AND bp.is_active = true AND bp.is_deleted = false
""", nativeQuery = true)
List<Object[]> findNativeByUnitFamilyId(@Param("unitFamilyId") UUID unitFamilyId);
```

- [ ] **Step 3: Commit**

```bash
git add web-api/src/main/java/saazvat/com/web_api/repository/UnitFamilyRepository.java web-api/src/main/java/saazvat/com/web_api/repository/BomPatternRepository.java
git commit -m "feat: add repository queries for BOM compilation"
```

---

### Task 2: Create TonnageParser and VoltageParser

**Files:**
- Create: `web-api/src/main/java/saazvat/com/web_api/service/TonnageParser.java`
- Create: `web-api/src/main/java/saazvat/com/web_api/service/VoltageParser.java`

**Interfaces:**
- Produces: `TonnageParser.parse(coolingCapacity)` → `String` ("3.5-Ton / 12 kW")
- Produces: `VoltageParser.parse(mainPower)` → `String` ("208/3/60")

- [ ] **Step 1: Create TonnageParser**

```java
package saazvat.com.web_api.service;

import org.springframework.stereotype.Component;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class TonnageParser {

    private static final Pattern TON_PATTERN = Pattern.compile("(\\d+(?:\\.\\d+)?)\\s*tons?", Pattern.CASE_INSENSITIVE);
    private static final Pattern KW_PATTERN = Pattern.compile("(\\d+)\\s*kW", Pattern.CASE_INSENSITIVE);

    public String parse(String coolingCapacity) {
        if (coolingCapacity == null || coolingCapacity.isBlank()) {
            return "10.0-Ton / 35 kW";
        }

        Matcher tonMatcher = TON_PATTERN.matcher(coolingCapacity);
        Matcher kwMatcher = KW_PATTERN.matcher(coolingCapacity);

        String tons = tonMatcher.find() ? tonMatcher.group(1) : "10.0";
        String kw = kwMatcher.find() ? kwMatcher.group(1) : "35";

        if (!tons.contains(".")) {
            tons = tons + ".0";
        }

        return tons + "-Ton / " + kw + " kW";
    }
}
```

- [ ] **Step 2: Create VoltageParser**

```java
package saazvat.com.web_api.service;

import org.springframework.stereotype.Component;

@Component
public class VoltageParser {

    public String parse(String mainPower) {
        if (mainPower == null || mainPower.isBlank()) {
            return "208/3/60";
        }
        // Normalize: "208V / 3-Phase / 60Hz" → "208/3/60"
        return mainPower
                .replaceAll("(?i)\\s*V\\s*", "/")
                .replaceAll("(?i)\\s*/?\\s*-?\\s*Phase\\s*/?", "/")
                .replaceAll("(?i)\\s*Hz\\s*", "")
                .replaceAll("/+", "/")
                .replaceAll("\\s+", "")
                .trim();
    }
}
```

- [ ] **Step 3: Write tests**

```java
// TonnageParserTest
void parse_standardInput_returnsFormattedString() {
    TonnageParser parser = new TonnageParser();
    assertThat(parser.parse("12 kW (3.5 Tons)")).isEqualTo("3.5-Ton / 12 kW");
}

// VoltageParserTest
void parse_standardInput_returnsNormalized() {
    VoltageParser parser = new VoltageParser();
    assertThat(parser.parse("208V / 3-Phase / 60Hz")).isEqualTo("208/3/60");
}
```

- [ ] **Step 4: Commit**

```bash
git add web-api/src/main/java/saazvat/com/web_api/service/TonnageParser.java web-api/src/main/java/saazvat/com/web_api/service/VoltageParser.java
git commit -m "feat: add tonnage and voltage parsers"
```

---

### Task 3: Create BomCompilationDto

**Files:**
- Create: `web-api/src/main/java/saazvat/com/web_api/dto/BomCompilationDto.java`

**Interfaces:**
- Produces: `BomCompilationDto.Request` — full extracted field set
- Produces: `BomCompilationDto.ResponseLine` — single BOM line
- Produces: `BomCompilationDto.Response` — status + context + lines

- [ ] **Step 1: Create DTO**

```java
package saazvat.com.web_api.dto;

import lombok.*;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public class BomCompilationDto {

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class Request {
        private String jobNumber;
        private String unitTag;
        private String modelNumber;
        private String coolingConfiguration;
        private String coolingCapacity;
        private String coolingCapacityControl;
        private String mainPower;
        private String unitMountedHeatType;
        private String humidification;
        private String headPressureControl;
        private String control;
        private String bms;
        private String additionalOutputs;
        private String additionalInputs;
        private String remoteSensors;
        private String ahuMainPowerOptions;
        private String unitMountedCondensatePump;
        private String filterOptions;
        private String refrigerantType;
        private String airHandlingAirPattern;
        private String pipingConnectionLocation;
        private String supplyAirPlenums;
        private String floorStands;
        private String airHandlingSectionVibrationIsolators;
        private String compressorSoundJackets;
        private String waterLeakDetectors;
        private String spareFilters;
        private String chilledWaterControlValve;
        private String dualCoolFreeCool;
        private String fanType;
        private String lifeSafetyOptions;
        private Map<String, Object> electricalData;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class ResponseLine {
        private UUID bomPatternId;
        private String componentName;
        private String category;
        private String quantity;
        private String routing;
        private UUID misysPartId;
        private String misysPartNumber;
        private String misysDescription;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class Response {
        private String status; // "SUCCESS" or "FAILURE"
        private String message;
        private UnitFamilyContext unitFamilyContext;
        private List<ResponseLine> resolvedDatabaseBom;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class UnitFamilyContext {
        private UUID unitFamilyId;
        private String modelName;
        private String sizeName;
        private String powerSupplyName;
        private SearchedCriteria searchedCriteria;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class SearchedCriteria {
        private String tonnageSize;
        private String voltagePhase;
        private String refrigerant;
    }
}
```

- [ ] **Step 2: Commit**

```bash
git add web-api/src/main/java/saazvat/com/web_api/dto/BomCompilationDto.java
git commit -m "feat: add BomCompilationDto with request/response types"
```

---

### Task 4: Create BomRuleFilter (port 9 rules from bom_engine.py)

**Files:**
- Create: `web-api/src/main/java/saazvat/com/web_api/service/BomRuleFilter.java`

**Interfaces:**
- Consumes: `BomCompilationDto.Request`, `List<BomCompilationDto.ResponseLine>`
- Produces: `List<BomCompilationDto.ResponseLine>` — filtered list

- [ ] **Step 1: Create BomRuleFilter with all 9 rules**

```java
package saazvat.com.web_api.service;

import org.springframework.stereotype.Component;
import saazvat.com.web_api.dto.BomCompilationDto;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class BomRuleFilter {

    public List<BomCompilationDto.ResponseLine> filter(BomCompilationDto.Request request,
                                                        List<BomCompilationDto.ResponseLine> allItems) {
        List<BomCompilationDto.ResponseLine> result = new ArrayList<>();

        String coolingConfig = nullSafe(request.getCoolingConfiguration()).toLowerCase();
        String capacityControl = nullSafe(request.getCoolingCapacityControl()).toLowerCase();
        String fanType = nullSafe(request.getFanType()).toLowerCase();
        String filterOptions = nullSafe(request.getFilterOptions()).toLowerCase();
        String airPattern = nullSafe(request.getAirHandlingAirPattern()).toLowerCase();
        String humidification = nullSafe(request.getHumidification()).toLowerCase();
        String condensatePump = nullSafe(request.getUnitMountedCondensatePump()).toLowerCase();
        String leakDetector = nullSafe(request.getWaterLeakDetectors()).toLowerCase();
        String spareFilters = nullSafe(request.getSpareFilters()).toLowerCase();
        String lifeSafety = nullSafe(request.getLifeSafetyOptions()).toLowerCase();
        String floorStandOption = nullSafe(request.getFloorStands()).toLowerCase();

        for (BomCompilationDto.ResponseLine item : allItems) {
            String compName = nullSafe(item.getComponentName());
            String compLower = compName.toLowerCase();
            String category = nullSafe(item.getCategory()).toLowerCase();

            boolean keep = false;
            String reason = "";

            // RULE 1: Chilled Water Coil
            boolean isCoolingCoil = (compLower.contains("chilled water") && compLower.contains("coil"))
                    || (compLower.contains("cooling") && compLower.contains("coil"));
            if (isCoolingCoil && !compLower.contains("hot water") && !compLower.contains("reheat")
                    && !compLower.contains("freecooling") && !compLower.contains("electrical")) {
                boolean isStandardChwCat = category.contains("chilled water")
                        && !category.contains("dual cool") && !category.contains("free cool");
                if (coolingConfig.contains("chilled water") && isStandardChwCat) {
                    keep = true;
                    reason = "Matched Chilled Water Cooling Coil";
                }
            }

            // RULE 2: Chilled Water Valve
            if (!keep && compLower.contains("valve")) {
                boolean isStandardChwValve = category.contains("chilled water")
                        && !category.contains("condenser") && !category.contains("freecooling")
                        && !category.contains("heat");
                if (isStandardChwValve) {
                    if (compLower.contains("3-way") && capacityControl.contains("3-way")) {
                        keep = true;
                        reason = "Selected Chilled Water 3-Way Valve";
                    } else if ((compLower.contains("2-way") && capacityControl.contains("2-way"))
                            || (!compLower.contains("3-way") && capacityControl.contains("chilled water valve"))) {
                        keep = true;
                        reason = "Selected Chilled Water 2-Way Valve";
                    }
                }
            }

            // RULE 3: Supply Fan Assembly
            if (!keep && (compLower.contains("fan") || compLower.contains("motor")
                    || compLower.contains("impeller") || compLower.contains("wheel") || compLower.contains("cone"))) {
                boolean isFanCandidate = compLower.contains("supply")
                        || category.contains("air-handling") || compLower.contains("ec fan");
                if (isFanCandidate) {
                    if (fanType.contains("ec") || fanType.contains("backward-inclined") || fanType.contains("backward inclined")) {
                        if (compLower.contains("ec") || compLower.contains("backward")
                                || compLower.contains("impeller") || compLower.contains("cone")
                                || compLower.contains("fan") || compLower.contains("contactor")) {
                            keep = true;
                            reason = "Selected EC Fan Assembly";
                        }
                    }
                }
            }

            // RULE 4: Air Filter
            if (!keep && (compLower.startsWith("merv") || category.contains("filter"))) {
                if (!compLower.contains("spare") && !compLower.contains("drier") && !compLower.contains("switch")) {
                    String targetMerv = null;
                    if (filterOptions.contains("merv 13") || filterOptions.contains("merv-13")) {
                        targetMerv = "merv 13";
                    } else if (filterOptions.contains("merv 8") || filterOptions.contains("merv-8")) {
                        targetMerv = "merv 8";
                    }
                    String airPatternClean = airPattern.replace("-", "").replace(":", "");
                    String targetAirflow = null;
                    if (airPatternClean.contains("downflow") || airPatternClean.contains("down flow")) {
                        targetAirflow = "downflow";
                    } else if (airPatternClean.contains("upflow") && airPatternClean.contains("front")) {
                        targetAirflow = "ufr";
                    } else if (airPatternClean.contains("upflow") && airPatternClean.contains("rear")) {
                        targetAirflow = "urr";
                    }

                    if (targetMerv != null && targetAirflow != null) {
                        boolean mervMatch = compLower.contains(targetMerv);
                        boolean airflowMatch = compLower.contains(targetAirflow)
                                || (targetAirflow.equals("downflow") && compLower.contains("downflow"));
                        if (mervMatch && airflowMatch) {
                            keep = true;
                            reason = "Selected filter: " + compName;
                        }
                    }
                }
            }

            // RULE 5: Condensate Pump
            if (!keep && (compLower.contains("pump") || compLower.contains("condensate") || compLower.contains(" cp"))) {
                boolean isAuxSwitch = compLower.contains("switch") || compLower.contains("float");
                boolean isLargeProfile = condensatePump.contains("large profile") || condensatePump.contains("large");
                boolean hasHumidifier = !humidification.contains("no humidifier")
                        && (humidification.contains("humidifier") || humidification.contains("steam"));
                boolean isPlenumRated = condensatePump.contains("plenum");

                if (isAuxSwitch && isLargeProfile) {
                    keep = true;
                    reason = "Selected Condensate Float Switch";
                } else if (!isAuxSwitch && isLargeProfile) {
                    boolean isHighTemp = compLower.contains("high temp") || compLower.contains("hi temp");
                    boolean isPlenum = compLower.contains("plenum");
                    if (hasHumidifier && isPlenumRated && isHighTemp && isPlenum) {
                        keep = true;
                        reason = "Selected Large Profile Plenum High Temp Pump";
                    } else if (hasHumidifier && !isPlenumRated && isHighTemp && !isPlenum) {
                        keep = true;
                        reason = "Selected Large Profile High Temp Pump";
                    } else if (!hasHumidifier && !isHighTemp && !isPlenum) {
                        keep = true;
                        reason = "Selected Standard Large Profile Pump";
                    }
                }
            }

            // RULE 6: Water Leak Detector
            if (!keep && (compLower.contains("leak") || compLower.contains("water detector")
                    || compLower.contains("leak detection"))) {
                boolean isLeakRequested = leakDetector.length() > 0 && !leakDetector.equals("none");
                if (isLeakRequested) {
                    boolean isProbeType = leakDetector.contains("probe") || leakDetector.contains("spot");
                    boolean isCableType = leakDetector.contains("cable") || leakDetector.contains("25ft")
                            || leakDetector.contains("rope");
                    boolean compProbe = compLower.contains("probe") || compLower.contains("spot");
                    boolean compCable = compLower.contains("cable") || compLower.contains("25ft") || compLower.contains("rope");

                    if (isProbeType && compProbe && !compCable) {
                        keep = true;
                        reason = "Selected Probe/Spot Leak Detector";
                    } else if (isCableType && compCable && !compProbe) {
                        keep = true;
                        reason = "Selected Cable Type Leak Detector";
                    } else if (!isProbeType && !isCableType) {
                        keep = true;
                        reason = "Selected General Leak Detector";
                    }
                }
            }

            // RULE 7: Spare Filters
            if (!keep && (compLower.contains("spare") || compLower.contains("extra filter"))) {
                boolean hasSpare = spareFilters.length() > 0 && !spareFilters.equals("none")
                        && !spareFilters.contains("no spare");
                if (hasSpare) {
                    String targetMerv = spareFilters.contains("merv 13") ? "merv 13"
                            : filterOptions.contains("merv 13") ? "merv 13"
                            : spareFilters.contains("merv 8") ? "merv 8"
                            : filterOptions.contains("merv 8") ? "merv 8" : null;
                    if (targetMerv != null && compLower.contains(targetMerv)) {
                        keep = true;
                        reason = "Selected Spare Filter: " + targetMerv;
                    } else if (targetMerv == null) {
                        keep = true;
                        reason = "Selected Spare Filter (generic)";
                    }
                }
            }

            // RULE 8: Firestat
            if (!keep && (compLower.contains("firestat") || compLower.contains("fire stat"))) {
                if (lifeSafety.contains("firestat") || lifeSafety.contains("fire stat")) {
                    keep = true;
                    reason = "Selected Firestat";
                }
            }

            // RULE 9: Floor Stand
            if (!keep && (compLower.contains("floor stand") || compLower.contains("base stand"))) {
                boolean hasStand = floorStandOption.length() > 0 && !floorStandOption.equals("none")
                        && !floorStandOption.contains("no floor stand");
                if (hasStand) {
                    Matcher heightMatcher = Pattern.compile("(\\d+)\\s*(?:\"|in|inch|H)", Pattern.CASE_INSENSITIVE)
                            .matcher(floorStandOption);
                    String targetHeight = heightMatcher.find() ? heightMatcher.group(1) + "\"" : null;
                    boolean hasTurningVane = floorStandOption.contains("turning vane")
                            || floorStandOption.contains("vane") || floorStandOption.contains("tv");
                    boolean compHasVane = compLower.contains("vane") || compLower.contains("tv");

                    if (targetHeight != null && compName.contains(targetHeight)) {
                        if (hasTurningVane == compHasVane) {
                            keep = true;
                            reason = "Selected Floor Stand: " + targetHeight;
                        }
                    }
                }
            }

            if (keep) {
                result.add(item);
            }
        }

        return result;
    }

    private String nullSafe(String s) {
        return s != null ? s : "";
    }
}
```

- [ ] **Step 2: Commit**

```bash
git add web-api/src/main/java/saazvat/com/web_api/service/BomRuleFilter.java
git commit -m "feat: port 9 dynamic filter rules from Python bom_engine.py"
```

---

### Task 5: Create BomCompilationService

**Files:**
- Create: `web-api/src/main/java/saazvat/com/web_api/service/BomCompilationService.java`

**Interfaces:**
- Consumes: `BomCompilationDto.Request`, `UnitFamilyRepository`, `BomPatternRepository`, `TonnageParser`, `VoltageParser`, `BomRuleFilter`
- Produces: `BomCompilationDto.Response`

- [ ] **Step 1: Create service class**

```java
package saazvat.com.web_api.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import saazvat.com.web_api.dto.BomCompilationDto;
import saazvat.com.web_api.model.UnitFamily;
import saazvat.com.web_api.repository.BomPatternRepository;
import saazvat.com.web_api.repository.UnitFamilyRepository;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class BomCompilationService {

    private final UnitFamilyRepository unitFamilyRepository;
    private final BomPatternRepository bomPatternRepository;
    private final TonnageParser tonnageParser;
    private final VoltageParser voltageParser;
    private final BomRuleFilter bomRuleFilter;

    public BomCompilationDto.Response compile(BomCompilationDto.Request request) {
        // 1. Parse tonnage and voltage
        String tonnageSize = tonnageParser.parse(request.getCoolingCapacity());
        String voltagePhase = voltageParser.parse(request.getMainPower());

        // 2. Find unit family
        Optional<UnitFamily> familyOpt = unitFamilyRepository
                .findBySize_NameAndPowerSupply_Name(tonnageSize, voltagePhase);

        if (familyOpt.isEmpty()) {
            return BomCompilationDto.Response.builder()
                    .status("FAILURE")
                    .message("No matching unit family for Size: '" + tonnageSize
                            + "' and Power: '" + voltagePhase + "'")
                    .build();
        }

        UnitFamily family = familyOpt.get();

        // 3. Fetch all BOM patterns for this unit family
        List<Object[]> rows = bomPatternRepository
                .findNativeByUnitFamilyId(family.getId());

        List<BomCompilationDto.ResponseLine> allItems = new ArrayList<>();
        for (Object[] row : rows) {
            allItems.add(BomCompilationDto.ResponseLine.builder()
                    .bomPatternId(toUUID(row[0]))
                    .componentName((String) row[1])
                    .category((String) row[2])
                    .quantity((String) row[3])
                    .routing((String) row[4])
                    .misysPartId(toUUID(row[5]))
                    .misysPartNumber((String) row[6])
                    .misysDescription((String) row[7])
                    .build());
        }

        // 4. Apply dynamic filter rules
        List<BomCompilationDto.ResponseLine> filtered = bomRuleFilter.filter(request, allItems);

        // 5. Build response
        return BomCompilationDto.Response.builder()
                .status("SUCCESS")
                .unitFamilyContext(BomCompilationDto.UnitFamilyContext.builder()
                        .unitFamilyId(family.getId())
                        .modelName(family.getModel() != null ? family.getModel().getName() : null)
                        .sizeName(family.getSize() != null ? family.getSize().getName() : null)
                        .powerSupplyName(family.getPowerSupply() != null ? family.getPowerSupply().getName() : null)
                        .searchedCriteria(BomCompilationDto.SearchedCriteria.builder()
                                .tonnageSize(tonnageSize)
                                .voltagePhase(voltagePhase)
                                .refrigerant(request.getRefrigerantType())
                                .build())
                        .build())
                .resolvedDatabaseBom(filtered)
                .build();
    }

    private UUID toUUID(Object obj) {
        if (obj instanceof UUID) return (UUID) obj;
        if (obj instanceof String) return UUID.fromString((String) obj);
        return null;
    }
}
```

- [ ] **Step 2: Commit**

```bash
git add web-api/src/main/java/saazvat/com/web_api/service/BomCompilationService.java
git commit -m "feat: add BomCompilationService orchestrating resolve+filter"
```

---

### Task 6: Create BomCompilationController

**Files:**
- Create: `web-api/src/main/java/saazvat/com/web_api/controller/BomCompilationController.java`

**Interfaces:**
- Consumes: `BomCompilationService`
- Produces: `POST /api/bom-compile` endpoint

- [ ] **Step 1: Create controller**

```java
package saazvat.com.web_api.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import saazvat.com.web_api.dto.BomCompilationDto;
import saazvat.com.web_api.service.BomCompilationService;

@RestController
@RequestMapping("/api/bom-compile")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class BomCompilationController {

    private final BomCompilationService compilationService;

    @PostMapping
    public ResponseEntity<BomCompilationDto.Response> compile(
            @RequestBody BomCompilationDto.Request request) {
        BomCompilationDto.Response response = compilationService.compile(request);
        return ResponseEntity.ok(response);
    }
}
```

- [ ] **Step 2: Commit**

```bash
git add web-api/src/main/java/saazvat/com/web_api/controller/BomCompilationController.java
git commit -m "feat: add POST /api/bom-compile endpoint"
```

---

### Task 7: Update Python Extraction for CLI Mode

**Files:**
- Modify: `RuleEngine/main.py`

**Interfaces:**
- Produces: When run as CLI with `--pdf <path>`, outputs JSON to stdout matching `BomCompilationDto.Request` fields

- [ ] **Step 1: Add CLI argument parsing and JSON output to main.py**

Add before the `if __name__ == "__main__":` block:

```python
import sys
import json
import argparse

def cli_extract(pdf_path: str) -> dict:
    """Extract fields from PDF, return dict matching Java BomCompilationDto.Request."""
    raw_content = extract_pdf_text_natively(pdf_path)
    extracted_matrix = run_dynamic_extraction_pipeline(raw_content)
    validated = DynamicSalesQuoteSchema.model_validate(extracted_matrix)
    clean = validated.model_dump()
    # Add electrical_data container
    clean["electrical_data"] = {}
    return clean
```

Then modify `if __name__ == "__main__":` to support both modes:

```python
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Extract HVAC specs from PDF")
    parser.add_argument("--pdf", help="Path to PDF file")
    parser.add_argument("--json-output", action="store_true",
                        help="Output JSON to stdout instead of running full pipeline")
    args = parser.parse_args()

    if args.pdf and args.json_output:
        result = cli_extract(args.pdf)
        print(json.dumps(result, indent=2))
        sys.exit(0)

    # ... existing pipeline code below ...
```

Leave the existing pipeline code untouched — it still runs when no CLI args given.

- [ ] **Step 2: Test CLI mode**

```bash
cd RuleEngine
python main.py --pdf inputs/MC1.pdf --json-output > extracted.json
# Verify output matches BomCompilationDto.Request structure
python -c "import json; d=json.load(open('extracted.json')); print(d.keys())"
```

- [ ] **Step 3: Commit**

```bash
git add RuleEngine/main.py
git commit -m "feat: add CLI extraction mode for Java integration"
```

---

### Task 8: Create Angular BomCompileService

**Files:**
- Create: `web-app/src/app/pages/features/rule-bom/services/bom-compile.service.ts`

**Interfaces:**
- Consumes: `POST /api/bom-compile` with `BomCompilationDto.Request`
- Produces: HTTP call method returning `BomCompilationDto.Response`

- [ ] **Step 1: Create service**

```typescript
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface BomCompileRequest {
  jobNumber?: string;
  unitTag?: string;
  modelNumber?: string;
  coolingConfiguration?: string;
  coolingCapacity?: string;
  coolingCapacityControl?: string;
  mainPower?: string;
  unitMountedHeatType?: string;
  humidification?: string;
  headPressureControl?: string;
  control?: string;
  bms?: string;
  additionalOutputs?: string;
  additionalInputs?: string;
  remoteSensors?: string;
  ahuMainPowerOptions?: string;
  unitMountedCondensatePump?: string;
  filterOptions?: string;
  refrigerantType?: string;
  airHandlingAirPattern?: string;
  pipingConnectionLocation?: string;
  supplyAirPlenums?: string;
  floorStands?: string;
  airHandlingSectionVibrationIsolators?: string;
  compressorSoundJackets?: string;
  waterLeakDetectors?: string;
  spareFilters?: string;
  chilledWaterControlValve?: string;
  dualCoolFreeCool?: string;
  fanType?: string;
  lifeSafetyOptions?: string;
  electricalData?: Record<string, any>;
}

export interface BomCompileLine {
  bomPatternId: string;
  componentName: string;
  category: string;
  quantity: string;
  routing: string;
  misysPartId: string;
  misysPartNumber: string;
  misysDescription: string;
}

export interface BomCompileResponse {
  status: string;
  message?: string;
  unitFamilyContext?: {
    unitFamilyId: string;
    modelName: string;
    sizeName: string;
    powerSupplyName: string;
    searchedCriteria: { tonnageSize: string; voltagePhase: string; refrigerant: string };
  };
  resolvedDatabaseBom: BomCompileLine[];
}

@Injectable({ providedIn: 'root' })
export class BomCompileService {
  private http = inject(HttpClient);

  compile(data: BomCompileRequest): Observable<BomCompileResponse> {
    return this.http.post<BomCompileResponse>('/api/bom-compile', data);
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add web-app/src/app/pages/features/rule-bom/services/bom-compile.service.ts
git commit -m "feat: add Angular BomCompileService"
```

---

### Task 9: Create Angular BomCompileComponent

**Files:**
- Create: `web-app/src/app/pages/features/rule-bom/components/bom-compile/bom-compile.component.ts`
- Create: `web-app/src/app/pages/features/rule-bom/components/bom-compile/bom-compile.component.html`

**Interfaces:**
- Consumes: `BomCompileService`
- Two modes: paste extracted JSON directly, or upload PDF (future)

- [ ] **Step 1: Create component TS**

```typescript
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BomCompileService, BomCompileRequest, BomCompileResponse } from '../../services/bom-compile.service';

@Component({
  selector: 'app-bom-compile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './bom-compile.component.html'
})
export class BomCompileComponent {
  private service = inject(BomCompileService);

  jsonInput = signal('');
  result = signal<BomCompileResponse | null>(null);
  error = signal('');
  loading = signal(false);

  onSubmit(): void {
    this.error.set('');
    this.result.set(null);

    let request: BomCompileRequest;
    try {
      request = JSON.parse(this.jsonInput());
    } catch {
      this.error.set('Invalid JSON input');
      return;
    }

    this.loading.set(true);
    this.service.compile(request).subscribe({
      next: res => {
        this.result.set(res);
        this.loading.set(false);
      },
      error: err => {
        this.error.set('API error: ' + (err.message || 'Unknown'));
        this.loading.set(false);
      }
    });
  }
}
```

- [ ] **Step 2: Create component HTML**

```html
<div class="min-h-screen bg-slate-50 p-6">
  <div class="mx-auto max-w-7xl">
    <h1 class="text-2xl font-bold text-slate-900 mb-2">BOM Compilation Engine</h1>
    <p class="text-sm text-slate-500 mb-6">Paste extracted JSON from Python PDF extractor, then compile.</p>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Input panel -->
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 class="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">Extracted Data</h2>
        <textarea
          [(ngModel)]="jsonInput"
          rows="20"
          class="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-xs font-mono text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          placeholder='Paste JSON from "python main.py --pdf file.pdf --json-output"'
        ></textarea>
        @if (error()) {
          <p class="mt-2 text-sm text-red-600">{{ error() }}</p>
        }
        <button
          (click)="onSubmit()"
          [disabled]="loading()"
          class="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
        >
          @if (loading()) { Compiling... } @else { Compile BOM }
        </button>
      </div>

      <!-- Results panel -->
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 class="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">Resolved BOM</h2>
        @if (result(); as r) {
          @if (r.status === 'FAILURE') {
            <p class="text-red-600 text-sm">{{ r.message }}</p>
          } @else {
            <div class="mb-4 grid grid-cols-3 gap-3 text-xs">
              <div class="rounded bg-slate-50 p-2"><span class="font-semibold text-slate-400">Model</span><br/>{{ r.unitFamilyContext?.modelName }}</div>
              <div class="rounded bg-slate-50 p-2"><span class="font-semibold text-slate-400">Size</span><br/>{{ r.unitFamilyContext?.sizeName }}</div>
              <div class="rounded bg-slate-50 p-2"><span class="font-semibold text-slate-400">Power</span><br/>{{ r.unitFamilyContext?.powerSupplyName }}</div>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-xs">
                <thead class="bg-slate-50 text-left">
                  <tr>
                    <th class="px-3 py-2 font-semibold text-slate-500">Component</th>
                    <th class="px-3 py-2 font-semibold text-slate-500">Category</th>
                    <th class="px-3 py-2 font-semibold text-slate-500">Part #</th>
                    <th class="px-3 py-2 font-semibold text-slate-500">Qty</th>
                    <th class="px-3 py-2 font-semibold text-slate-500">Routing</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (line of r.resolvedDatabaseBom; track line.bomPatternId) {
                    <tr class="hover:bg-slate-50">
                      <td class="px-3 py-2 font-medium">{{ line.componentName }}</td>
                      <td class="px-3 py-2 text-slate-500">{{ line.category }}</td>
                      <td class="px-3 py-2 font-mono text-blue-600">{{ line.misysPartNumber }}</td>
                      <td class="px-3 py-2">{{ line.quantity }}</td>
                      <td class="px-3 py-2 text-slate-500">{{ line.routing }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <p class="mt-3 text-xs text-slate-400">{{ r.resolvedDatabaseBom.length }} components resolved</p>
          }
        } @else {
          <p class="text-sm text-slate-400 italic">No result yet. Paste extracted JSON and click Compile.</p>
        }
      </div>
    </div>
  </div>
</div>
```

- [ ] **Step 3: Create routes file**

```typescript
import { Routes } from '@angular/router';

export const BOM_COMPILE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./components/bom-compile/bom-compile.component').then(m => m.BomCompileComponent),
    data: { title: 'BOM Compilation' }
  }
];
```

- [ ] **Step 4: Commit**

```bash
git add web-app/src/app/pages/features/rule-bom/
git commit -m "feat: add Angular BOM compilation component"
```

---

### Task 10: Wire New Route into Main App

**Files:**
- Modify: `web-app/src/app/app.routes.ts`
- Modify: `web-app/src/app/core/layout/sidebar/sidebar.component.ts`

- [ ] **Step 1: Add route to app.routes.ts**

```typescript
// Add to route children:
{
  path: 'bom-compile',
  loadChildren: () => import('./pages/features/rule-bom/bom-compile.routes').then(m => m.BOM_COMPILE_ROUTES)
},
```

- [ ] **Step 2: Add nav item to sidebar**

```typescript
// Add to navItems array:
{ label: 'BOM Compilation', icon: 'bom', route: '/bom-compile' },
```

Place after existing "BOM Generation" or "MISYS Lookup" entries.

- [ ] **Step 3: Commit**

```bash
git add web-app/src/app/app.routes.ts web-app/src/app/core/layout/sidebar/sidebar.component.ts
git commit -m "feat: wire BOM compilation route and sidebar nav"
```

---

### Task 11: Integration Test — End-to-End

**Files:**
- Create: `RuleEngine/test_integration.py`

- [ ] **Step 1: Create integration test that runs extraction → calls Java API**

```python
"""End-to-end test: Python extraction → Java API → verify BOM output."""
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
```

- [ ] **Step 2: Commit**

```bash
git add RuleEngine/test_integration.py
git commit -m "test: add end-to-end integration test script"
```
