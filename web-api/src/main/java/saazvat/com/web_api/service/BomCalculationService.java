package saazvat.com.web_api.service;

public interface BomCalculationService {
    double calculateMca(double rla);
    double calculateMop(double rla);
    double calculateHeaterFla(double kw, double voltage, int phase);
}