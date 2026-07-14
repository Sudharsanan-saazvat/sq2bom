package saazvat.com.web_api.service.bom;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class ExtractionCriteria {
    private String modelFamily;
    private String coolingCapacity;
    private String mainPower;
    private String modelName;
}
