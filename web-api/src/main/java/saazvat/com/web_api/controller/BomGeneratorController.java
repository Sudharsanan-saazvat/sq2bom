package saazvat.com.web_api.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import saazvat.com.web_api.dto.BomGenerationDto;
import saazvat.com.web_api.service.MisysPartGenerationEngine;

import java.util.List;

@RestController
@RequestMapping("/api/v1/bom-generator")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class BomGeneratorController {

    private final MisysPartGenerationEngine generationEngine;

    @PostMapping("/resolve")
    public ResponseEntity<List<BomGenerationDto.ResponseLine>> resolveSalesQuoteToBom(
            @RequestBody BomGenerationDto.Request request) {
        
        List<BomGenerationDto.ResponseLine> resolvedBom = generationEngine.processSalesQuoteToBom(request);
        return ResponseEntity.ok(resolvedBom);
    }
}