package saazvat.com.web_api.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

@Service
public class PythonExtractionService {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${python.executable:python}")
    private String pythonExec;

    @Value("${python.script-path:../RuleEngine/main.py}")
    private String scriptPath;

    @SuppressWarnings("unchecked")
    public Map<String, Object> extract(Path pdfPath) {
        try {
            ProcessBuilder pb = new ProcessBuilder(
                    pythonExec, scriptPath, "--pdf", pdfPath.toString(), "--json-output"
            );
            pb.redirectErrorStream(true);
            Process process = pb.start();

            String output = new String(process.getInputStream().readAllBytes());
            int exitCode = process.waitFor();

            if (exitCode != 0) {
                throw new RuntimeException("Python extraction failed (exit " + exitCode + "): " + output);
            }

            return objectMapper.readValue(output, Map.class);
        } catch (IOException e) {
            throw new RuntimeException("Failed to run Python extraction: " + e.getMessage(), e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new RuntimeException("Python extraction interrupted", e);
        }
    }
}
