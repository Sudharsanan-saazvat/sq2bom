package saazvat.com.web_api.service;

import org.springframework.stereotype.Component;
import saazvat.com.web_api.dto.BomCompilationDto;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class BomRuleFilter {

    public List<BomCompilationDto.ResponseLine> filter(BomCompilationDto.Request request,
                                                        List<BomCompilationDto.ResponseLine> allItems) {
        List<BomCompilationDto.ResponseLine> result = new ArrayList<>();

        String coolingConfig = nullSafe(request.getCoolingConfiguration()).toLowerCase();
        String capacityControl = nullSafe(request.getCoolingCapacityControl()).toLowerCase();
        String fanType = nullSafe(request.getFanType()).toLowerCase();
        String filterOptions = nullSafe(request.getFilterOptions()).toLowerCase();
        String airPattern = nullSafe(request.getAirHandlingAirPattern()).toLowerCase();
        String humidification = nullSafe(request.getHumidification()).toLowerCase();
        String condensatePump = nullSafe(request.getUnitMountedCondensatePump()).toLowerCase();
        String leakDetector = nullSafe(request.getWaterLeakDetectors()).toLowerCase();
        String spareFilters = nullSafe(request.getSpareFilters()).toLowerCase();
        String lifeSafety = nullSafe(request.getLifeSafetyOptions()).toLowerCase();
        String floorStandOption = nullSafe(request.getFloorStands()).toLowerCase();

        for (BomCompilationDto.ResponseLine item : allItems) {
            String compName = nullSafe(item.getComponentName());
            String compLower = compName.toLowerCase();
            String category = nullSafe(item.getCategory()).toLowerCase();

            boolean keep = false;
            String reason = "";

            // RULE 1: Chilled Water Coil
            boolean isCoolingCoil = (compLower.contains("chilled water") && compLower.contains("coil"))
                    || (compLower.contains("cooling") && compLower.contains("coil"));
            if (isCoolingCoil && !compLower.contains("hot water") && !compLower.contains("reheat")
                    && !compLower.contains("freecooling") && !compLower.contains("electrical")
                    && !compLower.contains("stator") && !compLower.contains("dc coil")) {
                boolean isStandardChwCat = category.contains("chilled water")
                        && !category.contains("dual cool") && !category.contains("free cool")
                        && !category.contains("freecooling");
                if (coolingConfig.contains("chilled water") && isStandardChwCat) {
                    keep = true;
                    reason = "Matched Chilled Water Cooling Coil";
                }
            }

            // RULE 2: Chilled Water Valve
            if (!keep && compLower.contains("valve")) {
                boolean isStandardChwValve = category.contains("chilled water")
                        && !category.contains("condenser") && !category.contains("freecooling")
                        && !category.contains("heating") && !category.contains("dual cool")
                        && !category.contains("free cool")
                        && !compLower.contains("fc valve") && !compLower.contains("dc valve")
                        && !compLower.contains("hot water");

                if (isStandardChwValve) {
                    boolean isGenericValveRequested = capacityControl.contains("chilled water valve")
                            || capacityControl.contains("control valve");

                    boolean compHas3Way = compLower.contains("3-way") || compLower.contains("3 way");
                    boolean capHas3Way = capacityControl.contains("3-way") || capacityControl.contains("3 way");
                    boolean capHas2Way = capacityControl.contains("2-way") || capacityControl.contains("2 way");

                    if (compHas3Way) {
                        if (capHas3Way) {
                            keep = true;
                            reason = "Selected Chilled Water 3-Way Control Valve";
                        }
                    } else {
                        if (capHas2Way || (isGenericValveRequested && !capHas3Way)) {
                            keep = true;
                            reason = "Selected Chilled Water 2-Way Control Valve (Direct Match/Fallback)";
                        }
                    }
                }
            }

            // RULE 3: Supply Fan Assembly
            if (!keep && (compLower.contains("fan") || compLower.contains("motor")
                    || compLower.contains("impeller") || compLower.contains("wheel") || compLower.contains("cone"))) {
                boolean isFanCandidate = compLower.contains("supply")
                        || category.contains("air-handling") || compLower.contains("ec fan");
                if (isFanCandidate) {
                    boolean isEcBackwardFanType = fanType.contains("ec dd backward-inclined")
                            || fanType.contains("backward-inclined")
                            || fanType.contains("backward inclined")
                            || fanType.contains("ec dd backward");
                    if (isEcBackwardFanType) {
                        if (compLower.contains("ec") || compLower.contains("backward")
                                || compLower.contains("impeller") || compLower.contains("cone")
                                || compLower.contains("fan") || compLower.contains("contactor")) {
                            keep = true;
                            reason = "Selected EC Backward-Inclined Fan Component Assembly";
                        }
                    }
                }
            }

            // RULE 4: Air Filter
            if (!keep && (compLower.startsWith("merv") || category.contains("filter"))) {
                if (!compLower.contains("spare") && !compLower.contains("drier") && !compLower.contains("switch")) {
                    String targetMerv = null;
                    if (filterOptions.contains("merv 8") || filterOptions.contains("merv-8")) {
                        targetMerv = "merv 8";
                    } else if (filterOptions.contains("merv 13") || filterOptions.contains("merv-13")) {
                        targetMerv = "merv 13";
                    }
                    String airPatternClean = airPattern.replace("-", "").replace(":", "");
                    String targetAirflow = null;
                    if (airPatternClean.contains("downflow") || airPatternClean.contains("down flow")) {
                        targetAirflow = "downflow";
                    } else if (airPatternClean.contains("upflow") && airPatternClean.contains("front")) {
                        targetAirflow = "upflow front return";
                    } else if (airPatternClean.contains("upflow") && airPatternClean.contains("rear")) {
                        targetAirflow = "upflow rear return";
                    }

                    if (targetMerv != null && targetAirflow != null) {
                        String expectedMervPrefix = "merv 8".equals(targetMerv) ? "merv 8" : "merv 13";
                        boolean mervMatch = compLower.contains(expectedMervPrefix);

                        boolean airflowMatch;
                        if (targetAirflow.contains("downflow")) {
                            airflowMatch = compLower.contains("downflow") || compLower.contains("down flow");
                        } else if (targetAirflow.contains("front")) {
                            airflowMatch = compLower.contains("front") || compLower.contains("ufr");
                        } else if (targetAirflow.contains("rear")) {
                            airflowMatch = compLower.contains("rear") || compLower.contains("urr");
                        } else {
                            airflowMatch = false;
                        }

                        if (mervMatch && airflowMatch) {
                            keep = true;
                            reason = "Selected precise functional filter variant: " + compName;
                        }
                    }
                }
            }

            // RULE 5: Condensate Pump
            if (!keep && (compLower.contains("pump") || compLower.contains("condensate") || compLower.contains(" cp"))) {
                boolean isAuxSwitch = compLower.contains("switch") || compLower.contains("float");
                boolean isLargeProfile = condensatePump.contains("large profile") || condensatePump.contains("large");
                boolean hasHumidifier = !humidification.contains("no humidifier")
                        && (humidification.contains("humidifier") || humidification.contains("steam"));
                boolean isPlenumRated = condensatePump.contains("plenum");

                if (isAuxSwitch) {
                    if (isLargeProfile) {
                        keep = true;
                        reason = "Selected Condensate Pan Safety Float Switch";
                    }
                } else if (isLargeProfile) {
                    boolean isHighTemp = compLower.contains("high temp") || compLower.contains("hi temp")
                            || compLower.contains("hi-temp") || compLower.contains("hight temp");
                    boolean isPlenum = compLower.contains("plenum");

                    if (hasHumidifier && isPlenumRated && isHighTemp && isPlenum) {
                        keep = true;
                        reason = "Selected Large Profile, Plenum Rated, High Temp Condensate Pump";
                    } else if (hasHumidifier && !isPlenumRated && isHighTemp && !isPlenum) {
                        keep = true;
                        reason = "Selected Large Profile, High Temp Condensate Pump";
                    } else if (!hasHumidifier && !isHighTemp && !isPlenum) {
                        keep = true;
                        reason = "Selected Standard Large Profile Condensate Pump";
                    }
                }
            }

            // RULE 6: Water Leak Detector
            if (!keep && (compLower.contains("leak") || compLower.contains("water detector")
                    || compLower.contains("leak detection"))) {
                boolean isLeakRequested = leakDetector.length() > 0 && !leakDetector.equals("none");
                if (isLeakRequested) {
                    boolean isProbeType = leakDetector.contains("probe") || leakDetector.contains("spot");
                    boolean isCableType = leakDetector.contains("cable") || leakDetector.contains("25ft")
                            || leakDetector.contains("rope") || leakDetector.contains("25' lift");
                    boolean compProbe = compLower.contains("probe") || compLower.contains("spot");
                    boolean compCable = compLower.contains("cable") || compLower.contains("25ft") || compLower.contains("rope");

                    if (isProbeType && compProbe && !compCable) {
                        keep = true;
                        reason = "Selected Probe/Spot Type Water Leak Detector";
                    } else if (isCableType && compCable && !compProbe) {
                        keep = true;
                        reason = "Selected 25FT Cable Type Water Leak Detector";
                    } else if (!isProbeType && !isCableType) {
                        keep = true;
                        reason = "Selected General Water Leak Detection Component";
                    }
                }
            }

            // RULE 7: Spare Filters
            if (!keep && (compLower.contains("spare") || compLower.contains("extra filter"))) {
                boolean hasSpare = spareFilters.length() > 0 && !spareFilters.equals("none")
                        && !spareFilters.contains("no spare");
                if (hasSpare) {
                    String targetMerv = null;
                    if (spareFilters.contains("merv 8") || filterOptions.contains("merv 8")) {
                        targetMerv = "merv 8";
                    } else if (spareFilters.contains("merv 13") || filterOptions.contains("merv 13")) {
                        targetMerv = "merv 13";
                    }

                    if (targetMerv != null) {
                        String mervLabel = "merv 8".equals(targetMerv) ? "merv 8" : "merv 13";
                        if (compLower.contains(mervLabel)) {
                            keep = true;
                            reason = "Selected dynamic Spare Filter media pack matching: " + compName;
                        }
                    } else {
                        keep = true;
                        reason = "Selected baseline customized Spare Filter kit";
                    }
                }
            }

            // RULE 8: Firestat
            if (!keep && (compLower.contains("firestat") || compLower.contains("fire stat"))) {
                if (lifeSafety.contains("firestat") || lifeSafety.contains("fire stat")) {
                    keep = true;
                    reason = "Selected Life Safety Firestat Switch Assembly";
                }
            }

            // RULE 9: Floor Stand
            if (!keep && (compLower.contains("floor stand") || compLower.contains("base stand"))) {
                boolean hasStand = floorStandOption.length() > 0 && !floorStandOption.equals("none")
                        && !floorStandOption.contains("no floor stand");
                if (hasStand) {
                    Matcher heightMatcher = Pattern.compile("(\\d+)\\s*(?:\"|in|inch|H)", Pattern.CASE_INSENSITIVE)
                            .matcher(floorStandOption);
                    String targetHeight = heightMatcher.find() ? heightMatcher.group(1) + "\"" : null;
                    boolean hasTurningVane = floorStandOption.contains("turning vane")
                            || floorStandOption.contains(" vane") || floorStandOption.contains("tv");
                    boolean compHasVane = compLower.contains("vane") || compLower.contains("tv");

                    if (targetHeight != null && compName.contains(targetHeight)) {
                        if (hasTurningVane == compHasVane) {
                            keep = true;
                            reason = "Selected exact matching Floor Stand Height + Turning Vane package: " + compName;
                        }
                    }
                }
            }

            if (keep) {
                result.add(item);
            }
        }

        return result;
    }

    private String nullSafe(String s) {
        return s != null ? s : "";
    }
}
