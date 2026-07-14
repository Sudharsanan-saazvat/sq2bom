package saazvat.com.web_api.service;

public interface ElectricalSizingService {
    String resolveWireSize(double mca);
    String resolveDisconnect(double mop);
}