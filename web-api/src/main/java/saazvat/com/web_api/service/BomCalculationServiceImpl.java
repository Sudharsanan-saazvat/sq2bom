package saazvat.com.web_api.service;

import org.springframework.stereotype.Service;
import saazvat.com.web_api.service.BomCalculationService;

@Service
public class BomCalculationServiceImpl implements BomCalculationService {

    @Override
    public double calculateMca(double rla) {
        return rla * 1.25;
    }

    @Override
    public double calculateMop(double rla) {
        return rla * 1.75;
    }

    @Override
    public double calculateHeaterFla(double kw, double voltage, int phase) {
        if (phase == 3) {
            return (kw * 1000) / (voltage * Math.sqrt(3));
        }
        return (kw * 1000) / voltage;
    }
}