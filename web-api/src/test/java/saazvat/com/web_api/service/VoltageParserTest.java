package saazvat.com.web_api.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class VoltageParserTest {

    private final VoltageParser parser = new VoltageParser();

    @Test
    void parse_standardInput_returnsNormalized() {
        assertThat(parser.parse("208V / 3-Phase / 60Hz")).isEqualTo("208/3/60");
    }

    @Test
    void parse_nullInput_returnsDefault() {
        assertThat(parser.parse(null)).isEqualTo("208/3/60");
    }

    @Test
    void parse_blankInput_returnsDefault() {
        assertThat(parser.parse("  ")).isEqualTo("208/3/60");
    }

    @Test
    void parse_alreadyNormalized_passesThrough() {
        assertThat(parser.parse("208/3/60")).isEqualTo("208/3/60");
    }

    @Test
    void parse_lowercaseHandling() {
        assertThat(parser.parse("208v / 3-phase / 60hz")).isEqualTo("208/3/60");
    }

    @Test
    void parse_noSpaces() {
        assertThat(parser.parse("208V/3-Phase/60Hz")).isEqualTo("208/3/60");
    }
}
