package saazvat.com.web_api.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import saazvat.com.web_api.dto.NomenclatureRuleDto;
import saazvat.com.web_api.service.NomenclatureRuleService;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/nomenclature-rules")
@RequiredArgsConstructor
public class NomenclatureRuleController {

    private final NomenclatureRuleService ruleService;

    @PostMapping
    public ResponseEntity<NomenclatureRuleDto.Response> createRule(@RequestBody NomenclatureRuleDto.Request request,
            @RequestHeader("X-User") String username) {
        return new ResponseEntity<>(ruleService.createRule(request, username), HttpStatus.CREATED);
    }

    @GetMapping("/{type}")
    public ResponseEntity<NomenclatureRuleDto.Response> getRuleByType(@PathVariable String type) {
        return ResponseEntity.ok(ruleService.getRuleByType(type));
    }

    @GetMapping
    public ResponseEntity<List<NomenclatureRuleDto.Response>> getAllActiveRules() {
        return ResponseEntity.ok(ruleService.getAllActiveRules());
    }

    @PutMapping("/{id}")
    public ResponseEntity<NomenclatureRuleDto.Response> updateRule(@PathVariable UUID id,
            @RequestBody NomenclatureRuleDto.Request request,
            @RequestHeader("X-User") String username) {
        return ResponseEntity.ok(ruleService.updateRule(id, request, username));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRule(@PathVariable UUID id,
            @RequestHeader("X-User") String username) {
        ruleService.deleteRule(id, username);
        return ResponseEntity.noContent().build();
    }
}