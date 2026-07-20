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
