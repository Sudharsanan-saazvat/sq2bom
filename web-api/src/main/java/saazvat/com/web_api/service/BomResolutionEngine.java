package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.BomResolutionDto;
import java.util.List;

public interface BomResolutionEngine {
    List<BomResolutionDto.ComponentLine> resolveFinalBom(BomResolutionDto.Request request);
}