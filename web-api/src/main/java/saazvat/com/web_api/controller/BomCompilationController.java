package saazvat.com.web_api.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import saazvat.com.web_api.dto.BomCompilationDto;
import saazvat.com.web_api.service.BomCompilationService;
import saazvat.com.web_api.service.PythonExtractionService;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

@RestController
@RequestMapping("/api/bom-compile")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class BomCompilationController {

    private final BomCompilationService compilationService;
    private final PythonExtractionService extractionService;
    private final ObjectMapper objectMapper;

    @PostMapping
    public ResponseEntity<BomCompilationDto.Response> compile(
            @RequestBody BomCompilationDto.Request request) {
        BomCompilationDto.Response response = compilationService.compile(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/upload-pdf")
    public ResponseEntity<BomCompilationDto.Response> uploadPdf(
            @RequestParam("file") MultipartFile file) {
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }

        Path tempFile = null;
        try {
            tempFile = Files.createTempFile("bom-upload-", ".pdf");
            file.transferTo(tempFile.toFile());

            Map<String, Object> extracted = extractionService.extract(tempFile);
            BomCompilationDto.Request request = mapSnakeToCamel(extracted);
            BomCompilationDto.Response response = compilationService.compile(request);
            return ResponseEntity.ok(response);

        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(
                    BomCompilationDto.Response.builder()
                            .status("FAILURE")
                            .message("File processing error: " + e.getMessage())
                            .build()
            );
        } finally {
            if (tempFile != null) {
                try { Files.deleteIfExists(tempFile); } catch (IOException ignored) {}
            }
        }
    }

    @SuppressWarnings("unchecked")
    private BomCompilationDto.Request mapSnakeToCamel(Map<String, Object> snake) {
        return BomCompilationDto.Request.builder()
                .jobNumber((String) snake.get("job_number"))
                .unitTag((String) snake.get("unit_tag"))
                .modelNumber((String) snake.get("model_number"))
                .coolingConfiguration((String) snake.get("cooling_configuration"))
                .coolingCapacity((String) snake.get("cooling_capacity"))
                .coolingCapacityControl((String) snake.get("cooling_capacity_control"))
                .mainPower((String) snake.get("main_power"))
                .unitMountedHeatType((String) snake.get("unit_mounted_heat_type"))
                .humidification((String) snake.get("humidification"))
                .headPressureControl((String) snake.get("head_pressure_control"))
                .control((String) snake.get("control"))
                .bms((String) snake.get("bms"))
                .additionalOutputs((String) snake.get("additional_outputs"))
                .additionalInputs((String) snake.get("additional_inputs"))
                .remoteSensors((String) snake.get("remote_sensors"))
                .ahuMainPowerOptions((String) snake.get("ahu_main_power_options"))
                .unitMountedCondensatePump((String) snake.get("unit_mounted_condensate_pump"))
                .filterOptions((String) snake.get("filter_options"))
                .refrigerantType((String) snake.get("refrigerant_type"))
                .airHandlingAirPattern((String) snake.get("air_handling_air_pattern"))
                .pipingConnectionLocation((String) snake.get("piping_connection_location"))
                .supplyAirPlenums((String) snake.get("supply_air_plenums"))
                .floorStands((String) snake.get("floor_stands"))
                .airHandlingSectionVibrationIsolators((String) snake.get("air_handling_section_vibration_isolators"))
                .compressorSoundJackets((String) snake.get("compressor_sound_jackets"))
                .waterLeakDetectors((String) snake.get("water_leak_detectors"))
                .spareFilters((String) snake.get("spare_filters"))
                .chilledWaterControlValve((String) snake.get("chilled_water_control_valve"))
                .dualCoolFreeCool((String) snake.get("dual_cool_free_cool"))
                .fanType((String) snake.get("fan_type"))
                .lifeSafetyOptions((String) snake.get("life_safety_options"))
                .electricalData((Map<String, Object>) snake.get("electrical_data"))
                .build();
    }
}
