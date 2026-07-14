package saazvat.com.web_api.service.bom;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import saazvat.com.web_api.model.BomConfig;
import saazvat.com.web_api.model.BomPattern;
import saazvat.com.web_api.model.Component;
import saazvat.com.web_api.model.Model;
import saazvat.com.web_api.model.PowerSupply;
import saazvat.com.web_api.model.Quantity;
import saazvat.com.web_api.model.Routing;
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

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class BomServiceImplTest {

    @InjectMocks
    private BomServiceImpl service;

    @Mock
    private BomEntryRepository bomEntryRepository;

    @Mock
    private SeriesRepository seriesRepository;

    @Mock
    private SizeRepository sizeRepository;

    @Mock
    private PowerSupplyRepository powerSupplyRepository;

    @Mock
    private ModelRepository modelRepository;

    @Mock
    private UnitFamilyRepository unitFamilyRepository;

    @Mock
    private BomPatternRepository bomPatternRepository;

    @Test
    public void generateBom_parsesPartsArray() throws Exception {
        when(bomEntryRepository.save(any(BomEntry.class))).thenAnswer(invocation -> {
            BomEntry entry = invocation.getArgument(0);
            entry.setId(1L);
            return entry;
        });

        String json = "{\"parts\":[{\"partNumber\":\"P1\",\"description\":\"Desc\",\"quantity\":2}]}";
        List<BomEntry> entries = service.generateBomFromExtraction(1L, json);

        assertEquals(1, entries.size());
        assertEquals("P1", entries.get(0).getPartNumber());
        assertEquals(2, entries.get(0).getQuantity());
    }

    @Test
    public void generateBom_filtersByExtractionCriteria() throws Exception {
        Series series = Series.builder()
                .id(UUID.randomUUID())
                .name("MC")
                .isDeleted(false)
                .build();

        Size size = Size.builder()
                .id(UUID.randomUUID())
                .name("6.0-Ton / 21 kW")
                .isDeleted(false)
                .build();

        PowerSupply powerSupply = PowerSupply.builder()
                .id(UUID.randomUUID())
                .name("208/3/60")
                .isDeleted(false)
                .build();

        Model model = Model.builder()
                .id(UUID.randomUUID())
                .name("XP_-021D1-3")
                .seriesId(series.getId())
                .isDeleted(false)
                .build();

        UnitFamily family = UnitFamily.builder()
                .id(UUID.randomUUID())
                .modelId(model.getId())
                .sizeId(size.getId())
                .powerSupplyId(powerSupply.getId())
                .isDeleted(false)
                .build();

        Component component = Component.builder()
                .id(UUID.randomUUID())
                .categoryId(UUID.randomUUID())
                .name("Compressor")
                .isDeleted(false)
                .build();

        Quantity quantity = Quantity.builder()
                .id(UUID.randomUUID())
                .name("1")
                .isDeleted(false)
                .build();

        Routing routing = Routing.builder()
                .id(UUID.randomUUID())
                .name("Standard")
                .isDeleted(false)
                .build();

        BomConfig config = BomConfig.builder()
                .component(component)
                .quantity(quantity)
                .routing(routing)
                .build();

        BomPattern pattern = BomPattern.builder()
                .id(UUID.randomUUID())
                .unitFamily(family)
                .bomConfig(config)
                .build();

        when(seriesRepository.findByNameIgnoreCaseAndIsDeletedFalse("MC")).thenReturn(Optional.of(series));
        when(sizeRepository.findByNameIgnoreCaseAndIsDeletedFalse("6.0-Ton / 21 kW")).thenReturn(Optional.of(size));
        when(powerSupplyRepository.findByNameIgnoreCaseAndIsDeletedFalse("208/3/60")).thenReturn(Optional.of(powerSupply));
        when(modelRepository.findByNameIgnoreCaseAndSeriesIdAndIsDeletedFalse("XP_-021D1-3", series.getId())).thenReturn(Optional.of(model));
        when(unitFamilyRepository.findByModelIdAndSizeIdAndPowerSupplyIdAndIsDeletedFalse(model.getId(), size.getId(), powerSupply.getId()))
                .thenReturn(Optional.of(family));
        when(bomPatternRepository.findByUnitFamilyIdAndIsDeletedFalse(family.getId())).thenReturn(List.of(pattern));
        when(bomEntryRepository.save(any(BomEntry.class))).thenAnswer(invocation -> {
            BomEntry entry = invocation.getArgument(0);
            entry.setId(1L);
            return entry;
        });

        String json = "{\"Model Family\":\"MC\",\"Cooling Capacity\":\"6.0-Ton / 21 kW\",\"Main Power\":\"208/3/60\",\"Model\":\"XP_-021D1-3\"}";
        List<BomEntry> entries = service.generateBomFromExtraction(1L, json);

        assertEquals(1, entries.size());
        BomEntry entry = entries.get(0);
        assertEquals("Compressor", entry.getPartNumber());
        assertEquals("Compressor - Routing: Standard - Qty: 1", entry.getDescription());
        assertEquals(1, entry.getQuantity());
    }
}
