package saazvat.com.web_api.service.bom;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import saazvat.com.web_api.model.BomConfig;
import saazvat.com.web_api.model.Model;
import saazvat.com.web_api.model.PowerSupply;
import saazvat.com.web_api.model.Series;
import saazvat.com.web_api.model.Size;
import saazvat.com.web_api.model.UnitFamily;
import saazvat.com.web_api.model.bom.BomEntry;
import saazvat.com.web_api.repository.BomPatternRepository;
import saazvat.com.web_api.repository.ModelRepository;
import saazvat.com.web_api.repository.PowerSupplyRepository;
import saazvat.com.web_api.repository.SeriesRepository;
import saazvat.com.web_api.repository.SizeRepository;
import saazvat.com.web_api.repository.UnitFamilyRepository;
import saazvat.com.web_api.repository.bom.BomEntryRepository;

import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.Optional;

@Service
public class BomServiceImpl implements BomService {

    @Autowired
    private BomEntryRepository bomEntryRepository;

    @Autowired
    private SeriesRepository seriesRepository;

    @Autowired
    private SizeRepository sizeRepository;

    @Autowired
    private PowerSupplyRepository powerSupplyRepository;

    @Autowired
    private ModelRepository modelRepository;

    @Autowired
    private UnitFamilyRepository unitFamilyRepository;

    @Autowired
    private BomPatternRepository bomPatternRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    @Transactional
    public List<BomEntry> generateBomFromExtraction(Long documentId, String extractedJson) {
        try {
            JsonNode root = objectMapper.readTree(extractedJson);
            ExtractionCriteria criteria = parseExtractionCriteria(root);
            if (criteria != null) {
                return generateBomFromCriteria(documentId, criteria);
            }

            return generateBomFromParts(documentId, root);
        } catch (Exception ex) {
            throw new RuntimeException("Failed to generate BOM from extraction", ex);
        }
    }

    private List<BomEntry> generateBomFromParts(Long documentId, JsonNode root) {
        List<BomEntry> created = new ArrayList<>();
        JsonNode parts = root.path("parts");
        if (parts.isMissingNode() || !parts.isArray()) {
            Iterator<JsonNode> fields = root.elements();
            while (fields.hasNext()) {
                JsonNode n = fields.next();
                if (n.isArray()) {
                    parts = n;
                    break;
                }
            }
        }

        if (parts != null && parts.isArray()) {
            for (JsonNode item : parts) {
                BomEntry e = new BomEntry();
                e.setDocumentId(documentId);
                e.setPartNumber(item.path("partNumber").asText(null));
                e.setDescription(item.path("description").asText(null));
                if (item.has("quantity")) {
                    e.setQuantity(item.path("quantity").asInt(1));
                } else if (item.has("qty")) {
                    e.setQuantity(item.path("qty").asInt(1));
                } else {
                    e.setQuantity(1);
                }
                created.add(bomEntryRepository.save(e));
            }
        }
        return created;
    }

    private ExtractionCriteria parseExtractionCriteria(JsonNode root) {
        String modelFamily = firstNonEmptyText(root, "modelFamily", "Model Family", "series");
        String coolingCapacity = firstNonEmptyText(root, "coolingCapacity", "Cooling Capacity", "size");
        String mainPower = firstNonEmptyText(root, "mainPower", "Main Power", "powerSupply");
        String modelName = firstNonEmptyText(root, "modelName", "Model", "modelNumber");

        if (modelFamily == null && coolingCapacity == null && mainPower == null && modelName == null) {
            return null;
        }

        return ExtractionCriteria.builder()
                .modelFamily(modelFamily)
                .coolingCapacity(coolingCapacity)
                .mainPower(mainPower)
                .modelName(modelName)
                .build();
    }

    private String firstNonEmptyText(JsonNode root, String... keys) {
        for (String key : keys) {
            JsonNode node = root.path(key);
            if (!node.isMissingNode()) {
                String text = node.asText(null);
                if (text != null && !text.isBlank()) {
                    return normalizeValue(text);
                }
            }
        }
        return null;
    }

    private String normalizeValue(String value) {
        return value == null ? null : value.trim().replaceAll("\\n", " ").replaceAll("\\s+", " ");
    }

    private List<BomEntry> generateBomFromCriteria(Long documentId, ExtractionCriteria criteria) {
        Optional<Series> seriesOpt = seriesRepository.findByNameIgnoreCaseAndIsDeletedFalse(criteria.getModelFamily());
        if (seriesOpt.isEmpty()) {
            return List.of();
        }

        Optional<Size> sizeOpt = sizeRepository.findByNameIgnoreCaseAndIsDeletedFalse(criteria.getCoolingCapacity());
        if (sizeOpt.isEmpty()) {
            return List.of();
        }

        Optional<PowerSupply> powerOpt = powerSupplyRepository.findByNameIgnoreCaseAndIsDeletedFalse(criteria.getMainPower());
        if (powerOpt.isEmpty()) {
            return List.of();
        }

        Optional<Model> modelOpt = Optional.empty();
        if (criteria.getModelName() != null) {
            modelOpt = modelRepository.findByNameIgnoreCaseAndSeriesIdAndIsDeletedFalse(criteria.getModelName(), seriesOpt.get().getId());
            if (modelOpt.isEmpty()) {
                return List.of();
            }
        }

        if (modelOpt.isEmpty()) {
            return List.of();
        }

        Optional<UnitFamily> familyOpt = unitFamilyRepository.findByModelIdAndSizeIdAndPowerSupplyIdAndIsDeletedFalse(
                modelOpt.get().getId(),
                sizeOpt.get().getId(),
                powerOpt.get().getId());

        if (familyOpt.isEmpty()) {
            return List.of();
        }

        List<BomEntry> created = new ArrayList<>();
        var patterns = bomPatternRepository.findByUnitFamilyIdAndIsDeletedFalse(familyOpt.get().getId());
        for (var pattern : patterns) {
            BomConfig config = pattern.getBomConfig();
            if (config == null) {
                continue;
            }

            var component = config.getComponent();
            String partNumber = component != null ? component.getName() : null;
            String description = buildDescription(config);
            Integer quantity = 1;
            if (config.getQuantity() != null) {
                try {
                    quantity = Integer.parseInt(config.getQuantity().getName());
                } catch (NumberFormatException ignored) {
                }
            }

            BomEntry entry = new BomEntry();
            entry.setDocumentId(documentId);
            entry.setPartNumber(partNumber);
            entry.setDescription(description);
            entry.setQuantity(quantity);
            created.add(bomEntryRepository.save(entry));
        }
        return created;
    }

    private String buildDescription(BomConfig config) {
        StringBuilder builder = new StringBuilder();
        if (config.getComponent() != null) {
            builder.append(config.getComponent().getName());
        }
        if (config.getRouting() != null) {
            if (builder.length() > 0) builder.append(" - ");
            builder.append("Routing: ").append(config.getRouting().getName());
        }
        if (config.getQuantity() != null) {
            if (builder.length() > 0) builder.append(" - ");
            builder.append("Qty: ").append(config.getQuantity().getName());
        }
        return builder.toString();
    }

    @Override
    public List<BomEntry> getBomForDocument(Long documentId) {
        return bomEntryRepository.findByDocumentId(documentId);
    }
}
