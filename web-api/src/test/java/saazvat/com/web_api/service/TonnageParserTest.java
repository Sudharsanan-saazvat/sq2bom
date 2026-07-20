package saazvat.com.web_api.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class TonnageParserTest {

    private final TonnageParser parser = new TonnageParser();

    @Test
    void parse_standardInput_returnsFormattedString() {
        assertThat(parser.parse("12 kW (3.5 Tons)")).isEqualTo("3.5-Ton / 12 kW");
    }

    @Test
    void parse_nullInput_returnsDefault() {
        assertThat(parser.parse(null)).isEqualTo("10.0-Ton / 35 kW");
    }

    @Test
    void parse_blankInput_returnsDefault() {
        assertThat(parser.parse("  ")).isEqualTo("10.0-Ton / 35 kW");
    }

    @Test
    void parse_kwOnly_usesDefaultTonnage() {
        assertThat(parser.parse("12 kW")).isEqualTo("10.0-Ton / 12 kW");
    }

    @Test
    void parse_tonOnly_usesDefaultKw() {
        assertThat(parser.parse("3.5 Tons")).isEqualTo("3.5-Ton / 35 kW");
    }

    @Test
    void parse_tonWithoutDecimal_appendsDotZero() {
        assertThat(parser.parse("3 Tons / 12 kW")).isEqualTo("3.0-Ton / 12 kW");
    }
}
