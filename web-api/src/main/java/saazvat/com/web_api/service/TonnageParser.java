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
