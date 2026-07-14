package saazvat.com.web_api.service;
import org.springframework.stereotype.Service;

@Service
public class BomElectricalSizingServiceImpl implements ElectricalSizingService {

    @Override
    public String resolveWireSize(double mca) {
        if (mca <= 15) return "WIR-14AWG-CU-BLK"; // 14 AWG
        if (mca <= 20) return "WIR-12AWG-CU-BLK"; // 12 AWG
        if (mca <= 30) return "WIR-10AWG-CU-BLK"; // 10 AWG
        if (mca <= 50) return "WIR-08AWG-CU-BLK"; // 8 AWG
        return "WIR-06AWG-CU-BLK";                 // 6 AWG
    }

    @Override
    public String resolveDisconnect(double mop) {
        if (mop <= 20) return "DISC-TD-NF-600/3-020A";
        if (mop <= 25) return "DISC-TD-NF-600/3-025A";
        if (mop <= 45) return "DISC-TD-NF-600/3-045A";
        if (mop <= 63) return "DISC-TD-NF-600/3-063A";
        return "DISC-TD-NF-600/3-100A";
    }
}