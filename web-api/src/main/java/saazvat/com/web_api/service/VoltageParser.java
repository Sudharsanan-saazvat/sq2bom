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
