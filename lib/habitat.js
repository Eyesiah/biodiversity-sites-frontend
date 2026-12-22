import path from 'path';
import Papa from 'papaparse';
import { normalizeBodyName, slugify, formatNumber } from '@/lib/format'
import { getHabitatAssignmentData } from '@/lib/sites'
import { HABITAT_UNIT_TYPES } from '@/config'

// Only import fs on the server side
let fs;
try {
  fs = require('fs');
} catch (e) {
  // fs is not available on the client
}

function loadTemporalMultipliers() {
  if (!fs) return new Map();

  const csvPath = path.join(process.cwd(), 'data', 'Temporal-Multipliers.csv');
  const csvData = fs.readFileSync(csvPath, 'utf8');

  const multiplierMap = new Map();

  const results = Papa.parse(csvData, {
    header: true,
    skipEmptyLines: true,
    transformHeader: header => header.trim()
  });

  results.data.forEach(row => {
    const year = row['Year'].trim();
    const multiplier = row['Time to target Multiplier'].trim();

    if (year && multiplier) {
      if (multiplier.toLowerCase() === 'n/a') {
        multiplierMap.set(year, null);
      } else {
        multiplierMap.set(year, parseFloat(multiplier));
      }
    }
  });

  return multiplierMap;
}

function loadEnhancementMultipliers() {
  if (!fs) return new Map();

  const csvPath = path.join(process.cwd(), 'data', 'Temporal-Enhancement-Multipliers.csv');
  const csvData = fs.readFileSync(csvPath, 'utf8');

  const enhancementMap = new Map();

  const results = Papa.parse(csvData, {
    header: true,
    skipEmptyLines: true,
    transformHeader: header => header.trim().toLowerCase()
  });

  results.data.forEach(row => {
    const broadHabitat = row['broad habitat']?.trim();
    const habitat = row['habitat']?.trim();

    if (broadHabitat && habitat) {
      const key = `${broadHabitat}-${habitat}`;
      // Store the entire row for lookup, including distinctiveness from column C
      enhancementMap.set(key.toLowerCase(), row);
    }
  });

  return enhancementMap;
}

function loadHedgerowEnhancementMultipliers() {
  if (!fs) return new Map();

  const csvPath = path.join(process.cwd(), 'data', 'Temporal-Enhancement-Multipliers-Hedgerows.csv');
  const csvData = fs.readFileSync(csvPath, 'utf8');

  const enhancementMap = new Map();

  const results = Papa.parse(csvData, {
    header: true,
    skipEmptyLines: true,
    transformHeader: header => header.trim().toLowerCase()
  });

  results.data.forEach(row => {
    const baselineHabitat = row['baseline habitat']?.trim();

    if (baselineHabitat) {
      // Store the entire row for lookup
      enhancementMap.set(baselineHabitat.toLowerCase(), row);
    }
  });

  return enhancementMap;
}

const temporalMultipliers = loadTemporalMultipliers();
const enhancementMultipliers = loadEnhancementMultipliers();
const hedgerowEnhancementMultipliers = loadHedgerowEnhancementMultipliers();

function loadLPAData() {
  if (!fs) return new Map();

  const jsonPath = path.join(process.cwd(), 'data', 'LPAs.json');
  const jsonData = fs.readFileSync(jsonPath, 'utf-8');
  const rawLpas = JSON.parse(jsonData);

  // Build the map directly — filter, shape, and index in a single pass
    return rawLpas
    .filter((lpa) => lpa.id && lpa.id.startsWith('E'))
    .reduce((map, lpa) => {
      map.set(slugify(normalizeBodyName(lpa.name)), {
        id: lpa.id,
        name: lpa.name,
        adjacents: lpa.adjacents || [],
        size: lpa.size / 10000,
        adjacentsCount: lpa.adjacents ? lpa.adjacents.length : 0,
        planningPortalUrls: lpa.planningPortalUrls || [],
      });
      return map;
    }, new Map());
}

const lpaData = loadLPAData();

export function getLPAData() {
  return lpaData;
}

function loadNCAData() {
  if (!fs) return new Map();

  const jsonPath = path.join(process.cwd(), 'data', 'NCAs.json');
  const jsonData = fs.readFileSync(jsonPath, 'utf-8');
  const rawNcas = JSON.parse(jsonData);

  // Convert size from square meters to hectares
  rawNcas.forEach(nca => {
    nca.size = nca.size / 10000;
    if (nca.adjacents) {
      nca.adjacents.forEach(adj => adj.size = adj.size / 10000);
    }
  });

  const ncaMap = new Map();
  rawNcas.forEach(nca => ncaMap.set(slugify(normalizeBodyName(nca.name)), nca));

  return ncaMap;
}

const ncaData = loadNCAData();

export function getNCAData() {
  return ncaData;
}

function loadLNRSData() {
  if (!fs) return new Map();

  const jsonPath = path.join(process.cwd(), 'data', 'LNRSs.json');
  const jsonData = fs.readFileSync(jsonPath, 'utf-8');
  const rawLnrs = JSON.parse(jsonData);

  // Convert size from square meters to hectares
  rawLnrs.forEach(lnrs => {
    lnrs.size = lnrs.size / 10000;
    if (lnrs.adjacents) {
      lnrs.adjacents.forEach(adj => adj.size = adj.size / 10000);
    }
  });

  const lnrsMap = new Map();
  rawLnrs.forEach(lnrs => lnrsMap.set(slugify(normalizeBodyName(lnrs.name)), lnrs));

  return lnrsMap;
}

const lnrsData = loadLNRSData();

export function getLNRSData() {
  return lnrsData;
}

export const calcSpatialRiskCategory = (alloc, site) => {

  const siteLPA = slugify(normalizeBodyName(site.lpaName));
  const allocLPA = slugify(normalizeBodyName(alloc.localPlanningAuthority));
  const siteLNRS = slugify(normalizeBodyName(site.lnrsName));
  const allocLNRS = slugify(normalizeBodyName(alloc.lnrs));

  if (siteLPA && allocLPA) {
    if (siteLPA == allocLPA) {
      return {
        cat: 'Within',
        from: 'LPA'
      }
    }
  }
  if (siteLNRS && allocLNRS) {
    if (siteLNRS == allocLNRS) {
      return {
        cat: 'Within',
        from: 'LNRS'
      }
    }
  }

  if (siteLPA && allocLPA) {
    const adjacentLPASlugs = new Set(
      (lpaData.get(siteLPA)?.adjacents || []).map(a => slugify(normalizeBodyName(a.name)))
    );
    if (adjacentLPASlugs.has(allocLPA)) {
      return { cat: 'Neighbouring', from: 'LPA' };
    }
  }
  if (siteLNRS && allocLNRS) {
    const adjacentLNRSSlugs = new Set(
      (lnrsData.get(siteLNRS)?.adjacents || []).map(a => slugify(normalizeBodyName(a.name)))
    );
    if (adjacentLNRSSlugs.has(allocLNRS)) {
      return { cat: 'Neighbouring', from: 'LNRS' };
    }
  }

  return { cat: 'Outside' };
}

// Store original habitat names from CSV for display purposes
const originalHabitatNames = new Map();

function loadHabitatData() {
  if (!fs) return new Map();

  const habitatDataPath = path.join(process.cwd(), 'data', 'BNG-Habitat-Data.csv');
  const habitatDataCsv = fs.readFileSync(habitatDataPath, 'utf8');

  const habitatMap = new Map();

  const results = Papa.parse(habitatDataCsv, {
    header: true,
    skipEmptyLines: true,
    transformHeader: header => header.trim()
  });

  results.data.forEach(row => {
    const habitatType = row['Habitat Type']?.trim();
    let distinctiveness = row['Distinctiveness Category']?.trim();
    if (habitatType && distinctiveness) {
      const distinctivenessScore = Number(row['Distinctiveness Score']);
      const difficultyCreationMultiplier = row['Technical Difficulty Creation Multiplier']?.trim();
      const difficultyEnhancementMultiplier = row['Technical Difficulty Enhancement Multiplier']?.trim();
      const group = row['Habitat Group']?.trim();

      // Store the original habitat name for display
      originalHabitatNames.set(habitatType.trim().toLowerCase(), habitatType);

      // extract the time to target for various condition types
      const timeToTargetMap = new Map();
      for (const propName of Object.keys(row)) {
        const lowerName = propName.toLowerCase();
        if (lowerName.endsWith('time to target')) {
          const conditionType = lowerName.replace('time to target', '').trim();
          timeToTargetMap.set(conditionType, row[propName]?.trim());
        }
      }

      habitatMap.set(habitatType.trim().toLowerCase(), {
        distinctiveness: distinctiveness,
        score: distinctivenessScore,
        timeToTarget: timeToTargetMap,
        difficultyCreationMultiplier: difficultyCreationMultiplier,
        difficultyEnhancementMultiplier: difficultyEnhancementMultiplier,
        group: group
      });
    }
  });

  return habitatMap;
}

const habitatMap = loadHabitatData();

/**
 * Get the group type for a particular habitat type
 * @param {string} habitat The habitat type.
 * @returns {string} The broad habitat group.
 */
export function getHabitatGroup(habitat) {
  if (typeof habitat !== 'string') {
    console.error('getHabitatGroup: "habitat" must be a string.');
    return 'N/A';
  }
  return habitatMap.get(habitat.toLowerCase())?.group || 'N/A';
}

/**
 * Get the distinctiveness type for a particular habitat type
 * @param {string} habitat The habitat type.
 * @returns {string} The distinctiveness.
 */
export function getHabitatDistinctiveness(habitat) {
  if (typeof habitat !== 'string') {
    console.error('getHabitatDistinctiveness: "habitat" must be a string.');
    return 'N/A';
  }
  return habitatMap.get(habitat.toLowerCase())?.distinctiveness || null;
}

/**
 * Get the score for a particular habitat.
 * @param {string} habitat The habitat type.
 * @returns {number} The score.
 */
export function getDistinctivenessScore(habitat) {
  if (typeof habitat !== 'string') {
    console.error('getHabitatDistinctiveness: "habitat" must be a string.');
    return 0;
  }
  return habitatMap.get(habitat.toLowerCase())?.score || 0;
}

const conditionScores = {
  'good': 3,
  'fairly good': 2.5,
  'moderate': 2,
  'fairly poor': 1.5,
  'poor': 1,
  'condition assessment n/a': 1,
  'n/a - other': 0,
}

/**
 * Get the score for a particular habitat's condition.
 * @param {string} condition The condition of the habitat parcel.
 * @returns {number} The score.
 */
export function getConditionScore(condition) {
  if (typeof condition !== 'string') {
    console.error('getConditionScore: "condition" must be a string.');
    return 1;
  }

  return conditionScores[condition.toLowerCase().trim()] || 0;
}

/**
 * Calculates the baseline Habitat Units (HU).
 * @param {number} size The area or length of the habitat parcel.
 * @param {string} habitat The type of habitat.
 * @param {string} condition The condition of the habitat parcel.
 * @param {number} strategicSignificanceScore the Strategic significance score (defaults to 1 which is Low)
 * @returns {number} The calculated baseline Habitat Units.
 */
export function calculateBaselineHU(size, habitat, condition, strategicSignificanceScore = 1.0) {
  if (typeof size !== 'number' || isNaN(size) ||
    typeof strategicSignificanceScore !== 'number' || isNaN(strategicSignificanceScore) ||
    typeof habitat !== 'string' ||
    typeof condition !== 'string') {
    console.error('calculateBaselineHU: Invalid parameter type.', { size, habitat, condition, strategicSignificanceScore });
    return 0;
  }

  //Baseline parcels is as per the standard formula
  // HU = Habitat area/length (of parcel) x Distinctiveness (of Habitat) x Condition (of parcel) x Strategic Significance (where SS is set to Low).
  return size * getDistinctivenessScore(habitat) * getConditionScore(condition) * strategicSignificanceScore;
}

function tryConvertToNumber(value) {
  const numberValue = Number(value);
  if (isNaN(numberValue)) {
    return value;
  } else {
    return numberValue;
  }
}

export function getTimeToTarget(habitat, condition) {

  const timeToTargetData = habitatMap.get(habitat.toLowerCase())?.timeToTarget;
  const timeToTarget = timeToTargetData?.get(condition.toLowerCase().trim());
  return tryConvertToNumber(timeToTarget);
}

export function getEffectiveTimeToTarget(timeToTarget, timeToTargetOffset = 0) {
  let effectiveTimeToTarget = timeToTarget;

  if (timeToTargetOffset !== 0) {
    if (typeof timeToTarget === 'string' && !isNaN(Number(timeToTarget))) {
      // Apply offset to numeric time to target: Base TtoT + Offset = Net TtoT
      const baseYears = Number(timeToTarget);
      effectiveTimeToTarget = Math.max(0, baseYears + timeToTargetOffset);
    } else if (timeToTarget === "30+") {
      // For 30+, apply offset but don't go below 0
      effectiveTimeToTarget = Math.max(0, 30 + timeToTargetOffset);
    } else if (typeof timeToTarget === 'number') {
      // If timeToTarget is already a number, apply offset directly
      effectiveTimeToTarget = Math.max(0, timeToTarget + timeToTargetOffset);
    } else {
      // For other cases (Not Possible, null, etc.), don't apply offset
    }
  }
  return effectiveTimeToTarget;
}

function calcTemporalRisk(habitat, condition, timeToTarget, timeToTargetOffset = 0) {

  // first find the "time-to-target condition" for this habitat and condition
  // then if its a valid time, look it up in the pre-calculated Temporal Multipliers from CSV

  let effectiveTimeToTarget = getEffectiveTimeToTarget(timeToTarget, timeToTargetOffset);

  if (effectiveTimeToTarget == "Not Possible") {
    const multiplier = temporalMultipliers.get("Not Possible") || 0;
    return multiplier;
  }
  else if (effectiveTimeToTarget == null) {
    if (condition == "Unable to Map") {
      return 1;
    }
    else {
      console.error(`No time to target found for habitat '${habitat}' and condition '${condition}'`);
      return 0;
    }
  }
  else if (effectiveTimeToTarget == "30+") {
    const multiplier = temporalMultipliers.get("30+") || 0;
    return multiplier;
  }
  else {
    const timeToTargetYears = Number(effectiveTimeToTarget);
    if (!isNaN(timeToTargetYears)) {
      // Try to get the multiplier for the exact year
      const exactYearKey = String(timeToTargetYears);
      const multiplier = temporalMultipliers.get(exactYearKey);

      if (multiplier !== null && multiplier !== undefined) {
        return multiplier;
      }
      else {
        // Check if we have a "31+" entry for years beyond 31
        if (timeToTargetYears > 31) {
          const fallbackMultiplier = temporalMultipliers.get("31+");
          if (fallbackMultiplier !== null && fallbackMultiplier !== undefined) {
            return fallbackMultiplier;
          }
        }
        // For years 32+ without 31+ entry, or any other case, use 30+
        const fallbackMultiplier = temporalMultipliers.get("30+");
        return fallbackMultiplier !== null && fallbackMultiplier !== undefined ? fallbackMultiplier : 0;
      }
    }
    else {
      console.error(`Unknown time to target type ${effectiveTimeToTarget}`);
      return 0;
    }
  }
}

function calcEnhancedTimeToTarget(baselineHabitat, baselineCondition, enhancedHabitat, enhancedCondition) {

  const broadHabitat = getHabitatGroup(enhancedHabitat);

  if (broadHabitat === 'Hedgerow') {
    // hedgerows have special handling with a different datatable
    const enhancedRow = hedgerowEnhancementMultipliers.get(baselineHabitat.toLowerCase());
    if (enhancedRow == null) {
      return null;
    }
    if (baselineHabitat == enhancedHabitat) {
      // if habitat doesn't change, look up by condition
      // 'fairly X' just becomes 'X'
      let baselineConditionLower = baselineCondition.toLowerCase();
      let enhancedConditionLower = enhancedCondition.toLowerCase();

      if (baselineConditionLower == 'Fairly Poor') {
        baselineConditionLower = 'poor';
      }
      if (baselineConditionLower == 'Fairly Good') {
        baselineConditionLower = 'good';
      }
      if (enhancedConditionLower == 'Fairly Poor') {
        enhancedConditionLower = 'poor';
      }
      if (enhancedConditionLower == 'Fairly Good') {
        enhancedConditionLower = 'good';
      }
      const conditionKey = `${baselineConditionLower} - ${enhancedConditionLower}`;
      return tryConvertToNumber(enhancedRow[conditionKey]);
    } else {
      return tryConvertToNumber(enhancedRow[enhancedHabitat.toLowerCase()]);
    }
  }

  const enhancedKey = `${broadHabitat}-${enhancedHabitat}`;
  const enhancedRow = enhancementMultipliers.get(enhancedKey.toLowerCase());

  if (!enhancedRow) {
    return null;
  }

  if (baselineCondition.toLowerCase().includes('n/a')) {
    // Columns J-M for condition assessment N/A upgrades
    const columnName = `condition assessment n/a - ${enhancedCondition?.toLowerCase()}`;
    return tryConvertToNumber(enhancedRow[columnName]);
  } else if (baselineHabitat == enhancedHabitat) {
    // Columns N-X for condition improvements within same habitat
    const columnName = `${baselineCondition?.toLowerCase()} - ${enhancedCondition?.toLowerCase()}`;
    return tryConvertToNumber(enhancedRow[columnName]);
  } else {
    // Columns C-I for lower distinctiveness habitat upgrades
    // Find the column based on the improvement condition
    const columnName = `lower distinctiveness habitat - ${enhancedCondition?.toLowerCase()}`;
    return tryConvertToNumber(enhancedRow[columnName]);
  }
}

export function getDifficultyCreationMultiplier(habitat) {
  return tryConvertToNumber(habitatMap.get(habitat.toLowerCase())?.difficultyCreationMultiplier ?? 1);
}

export function getEnhancementDifficultyFactor(habitat) {
  return tryConvertToNumber(habitatMap.get(habitat.toLowerCase())?.difficultyEnhancementMultiplier ?? 1);
}

/**
 * Get the trading rules for a habitat based on its distinctiveness
 * @param {string} habitat The habitat type
 * @returns {string} The trading rule based on distinctiveness score
 */
export function getTradingRules(habitat) {
  if (typeof habitat !== 'string') {
    console.error('getTradingRules: "habitat" must be a string.');
    return 'same distinctiveness band or better';
  }

  const distinctivenessScore = getDistinctivenessScore(habitat);

  // V.High (score 8) - Same habitat required
  if (distinctivenessScore >= 8) {
    return 'same habitat';
  }
  // High (score 6) - Same habitat only (no trading to higher distinctiveness)
  if (distinctivenessScore === 6) {
    return 'same habitat only';
  }
  // Medium (score 4) - Same broad habitat type OR higher distinctiveness
  if (distinctivenessScore === 4) {
    return 'same broad habitat or better';
  }
  // Low (score 2) - Same distinctiveness band or better
  if (distinctivenessScore === 2) {
    return 'same distinctiveness band or better';
  }
  // V.Low (score 1 or 0) - Can be replaced with Low or higher distinctiveness
  return 'low or better';
}

/**
 * Check if an enhancement complies with trading rules
 * @param {string} baselineHabitat The baseline habitat type
 * @param {string} targetHabitat The target (enhanced) habitat type
 * @returns {object} { allowed: boolean, reason: string }
 */
export function checkTradingRules(baselineHabitat, targetHabitat) {
  if (!baselineHabitat || !targetHabitat) {
    return { allowed: true, reason: 'No baseline or target habitat' };
  }

  const baselineDistinctiveness = getDistinctivenessScore(baselineHabitat);
  const targetDistinctiveness = getDistinctivenessScore(targetHabitat);
  const baselineGroup = getHabitatGroup(baselineHabitat);
  const targetGroup = getHabitatGroup(targetHabitat);

  // Define incompatible habitat groups
  const hedgerowGroup = 'Hedgerow';
  const watercourseGroup = 'Watercourse';

  // Check based on specific trading rules by distinctiveness score
  if (baselineDistinctiveness >= 8) {
    // Very High distinctiveness (score 8+) - Same habitat required
    if (baselineHabitat.toLowerCase() !== targetHabitat.toLowerCase()) {
      return {
        allowed: false,
        reason: `Trading rules violated: ${baselineHabitat} is Very High distinctiveness and requires same habitat. Cannot enhance to ${targetHabitat}.`
      };
    }
    return { allowed: true, reason: 'Same habitat - trading rules satisfied' };
  }

  if (baselineDistinctiveness === 6) {
    // High distinctiveness (score 6) - Same habitat only (no trading to higher distinctiveness)
    if (baselineHabitat.toLowerCase() !== targetHabitat.toLowerCase()) {
      return {
        allowed: false,
        reason: `Trading rules violated: ${baselineHabitat} is High distinctiveness and requires same habitat only. Cannot enhance to ${targetHabitat}.`
      };
    }
    return { allowed: true, reason: 'Same habitat - trading rules satisfied' };
  }

  if (baselineDistinctiveness === 4) {
    // Medium distinctiveness (score 4) - Same broad habitat type OR higher distinctiveness
    if (baselineHabitat.toLowerCase() === targetHabitat.toLowerCase()) {
      return { allowed: true, reason: 'Same habitat - trading rules satisfied' };
    }
    
    // Must be same broad habitat type OR higher distinctiveness
    // If different group, must have higher distinctiveness
    if (baselineGroup !== targetGroup && targetDistinctiveness <= baselineDistinctiveness) {
      return {
        allowed: false,
        reason: `Trading rules violated: ${baselineHabitat} requires same broad habitat type or higher distinctiveness. Cannot enhance from ${baselineGroup} to ${targetGroup} with same or lower distinctiveness.`
      };
    }
    
    // If same group but lower distinctiveness, also fail
    if (baselineGroup === targetGroup && targetDistinctiveness < baselineDistinctiveness) {
      return {
        allowed: false,
        reason: `Trading rules violated: ${baselineHabitat} requires same broad habitat type or higher distinctiveness. Cannot enhance to lower distinctiveness ${targetHabitat}.`
      };
    }
  }

  if (baselineDistinctiveness === 2) {
    // Low distinctiveness (score 2) - Same distinctiveness band or better
    if (baselineHabitat.toLowerCase() === targetHabitat.toLowerCase()) {
      return { allowed: true, reason: 'Same habitat - trading rules satisfied' };
    }
    
    if (targetDistinctiveness < baselineDistinctiveness) {
      return {
        allowed: false,
        reason: `Trading rules violated: ${baselineHabitat} requires same or higher distinctiveness. Cannot enhance to lower distinctiveness ${targetHabitat}.`
      };
    }
  }

  if (baselineDistinctiveness <= 1) {
    // Very Low distinctiveness (score 1 or 0) - Can be replaced with Low or higher distinctiveness
    if (baselineHabitat.toLowerCase() === targetHabitat.toLowerCase()) {
      // Same V.Low habitat should fail
      return {
        allowed: false,
        reason: `Trading rules violated: ${baselineHabitat} is Very Low distinctiveness and cannot be replaced with the same habitat type.`
      };
    }
    
    if (targetDistinctiveness < 2) {
      return {
        allowed: false,
        reason: `Trading rules violated: ${baselineHabitat} is Very Low distinctiveness and can only be replaced with Low or higher distinctiveness habitats.`
      };
    }
    
    // For Very Low distinctiveness, allow trading to any Low or higher distinctiveness habitat
    // regardless of group (this is the "can be replaced with Low or higher" rule)
    return { allowed: true, reason: 'Trading rules satisfied' };
  }

  // Check habitat type compatibility (Hedgerow, Watercourse, Area)
  // This check should come AFTER distinctiveness checks to allow valid trades
  // Only apply habitat group restrictions for certain distinctiveness levels

  // For other distinctiveness levels, apply habitat group compatibility
  if (baselineGroup === hedgerowGroup && targetGroup !== hedgerowGroup) {
    return {
      allowed: false,
      reason: `Trading rules violated: Cannot enhance from ${hedgerowGroup} to ${targetGroup || targetHabitat}. ${hedgerowGroup} habitats can only enhance to other ${hedgerowGroup} habitats.`
    };
  }

  if (targetGroup === hedgerowGroup && baselineGroup !== hedgerowGroup) {
    return {
      allowed: false,
      reason: `Trading rules violated: Cannot enhance from ${baselineGroup || baselineHabitat} to ${hedgerowGroup}. ${hedgerowGroup} habitats can only be enhanced from other ${hedgerowGroup} habitats.`
    };
  }

  // Check for Watercourse compatibility
  if (baselineGroup === watercourseGroup && targetGroup !== watercourseGroup) {
    return {
      allowed: false,
      reason: `Trading rules violated: Cannot enhance from ${watercourseGroup} to ${targetGroup || targetHabitat}. ${watercourseGroup} habitats can only enhance to other ${watercourseGroup} habitats.`
    };
  }

  if (targetGroup === watercourseGroup && baselineGroup !== watercourseGroup) {
    return {
      allowed: false,
      reason: `Trading rules violated: Cannot enhance from ${baselineGroup || baselineHabitat} to ${watercourseGroup}. ${watercourseGroup} habitats can only be enhanced from other ${watercourseGroup} habitats.`
    };
  }

  return { allowed: true, reason: 'Trading rules satisfied' };
}

function calculateCreationHU(size, habitat, condition, timeToTarget, timeToTargetOffset, strategicSignificanceScore, spatialRisk) {
  const HUData = {};
  HUData.timeToTarget = timeToTarget;
  HUData.temporalRisk = calcTemporalRisk(habitat, condition, HUData.timeToTarget, timeToTargetOffset);
  HUData.difficultyFactor = getDifficultyCreationMultiplier(habitat);
  HUData.spatialRisk = spatialRisk;
  
  // HU = Habitat area/length (of parcel) x Distinctiveness (of Habitat) x Condition (of parcel) x Strategic Significance (of parcel- low) x Temporal Risk (of Habitat and Condition) x Difficulty factor (of the Habitat) x Spatial Risk (1 as this site is being used by an off-site provider)
  HUData.HUs = size * getDistinctivenessScore(habitat) * getConditionScore(condition) * strategicSignificanceScore * HUData.temporalRisk * HUData.difficultyFactor * HUData.spatialRisk;
  return HUData;
}

export function calculateImprovementHU(size, habitat, condition, improvementType, baselineHabitat = null, baselineCondition = null, timeToTargetOffset = 0, strategicSignificanceScore = 1.0, spatialRisk = 1.0) {
  if (typeof size !== 'number' || isNaN(size) ||
    typeof strategicSignificanceScore !== 'number' || isNaN(strategicSignificanceScore) ||
    typeof spatialRisk !== 'number' || isNaN(spatialRisk) ||
    typeof timeToTargetOffset !== 'number' || isNaN(timeToTargetOffset) ||
    typeof habitat !== 'string' ||
    typeof condition !== 'string' ||
    typeof improvementType !== 'string') {
    console.error('calculateImprovementHU: Invalid parameter type.', { size, habitat, condition, improvementType, baselineHabitat, timeToTargetOffset, strategicSignificanceScore, spatialRisk });
    return { HUs: 0 };
  }

  if (habitatMap.get(habitat.toLowerCase()) == null) {
    //console.warn(`calculateImprovementHU: Unknown habitat type '${habitat}'`);
    return { HUs: 0 };
  }

  if (improvementType.toLowerCase() == 'creation') {
    const HUData = calculateCreationHU(size, habitat, condition, getTimeToTarget(habitat, condition), timeToTargetOffset, strategicSignificanceScore, spatialRisk);
    HUData.baselineHUs = baselineHabitat != '[CREATION]' ? calculateBaselineHU(size, baselineHabitat, baselineCondition, strategicSignificanceScore) : 0;
    return HUData;
  }
  else if (improvementType.toLowerCase() == 'enhanced') {
    // Enhanced improvements require a baseline parcel
    if (baselineHabitat == null || baselineCondition == null) {
      return { HUs: 0 };
    }

    // Check trading rules before calculating
    const tradingCheck = checkTradingRules(baselineHabitat, habitat);
    if (!tradingCheck.allowed) {
      return {
        HUs: 0,
        tradingRuleViolation: true,
        tradingRuleReason: tradingCheck.reason
      };
    }

    // Check if baseline habitat has zero distinctiveness and target has higher distinctiveness
    // In this case, treat as creation scenario since we're effectively creating new habitat
    const baselineDistinctiveness = getDistinctivenessScore(baselineHabitat);
    const targetDistinctiveness = getDistinctivenessScore(habitat);

    if (baselineDistinctiveness === 0 && targetDistinctiveness > 0) {
      // Treat as creation scenario for zero distinctiveness baseline habitats
      // Use the target habitat in the enhancement table to locate the TtoT
      let timeToTarget;

      // Look up the target habitat in the enhancement table to get time-to-target
      const broadHabitat = getHabitatGroup(habitat);
      const enhancedKey = `${broadHabitat}-${habitat}`;
      const enhancedRow = enhancementMultipliers.get(enhancedKey.toLowerCase());

      if (enhancedRow) {
        // For zero distinctiveness baseline, we're effectively creating the target habitat
        // Use the "Lower Distinctiveness Habitat - Poor to Good" columns based on target habitat condition
        const columnName = `lower distinctiveness habitat - ${condition?.toLowerCase()}`;
        const timeToTargetValue = enhancedRow[columnName];
        timeToTarget = tryConvertToNumber(timeToTargetValue);
      } else {
        // Fallback to baseline habitat data if enhancement table doesn't have the habitat
        timeToTarget = getTimeToTarget(habitat, condition);
      }

      if (timeToTarget == null || timeToTarget == 'Error' || timeToTarget == 'Not Possible') {
        return { HUs: 0 };
      }

      const HUData = calculateCreationHU(size, habitat, condition, timeToTarget, timeToTargetOffset, strategicSignificanceScore, spatialRisk);
      HUData.baselineHUs = 0; // No meaningful baseline for zero distinctiveness habitat
      return HUData;
    }

    const HUData = {};
    HUData.timeToTarget = calcEnhancedTimeToTarget(baselineHabitat, baselineCondition, habitat, condition);
    if (HUData.timeToTarget == null || HUData.timeToTarget == 'Error' || HUData.timeToTarget == 'Not Possible') {
      HUData.HUs = 0;
      return HUData;
    }

    // Apply timeToTargetOffset for enhancement using calcTemporalRisk
    HUData.temporalRisk = calcTemporalRisk(habitat, condition, HUData.timeToTarget, timeToTargetOffset);
    HUData.difficultyFactor = getEnhancementDifficultyFactor(habitat);
    HUData.spatialRisk = spatialRisk;
    // HU = (((Enhanced Size × Enhanced Distinctiveness × Enhanced Condition) -
    //        (Enhanced Size × Baseline Distinctiveness × Effective Baseline Condition)) ×
    //       (Temporal Risk Multiplier × Difficulty Factor) +
    //       (Enhanced Size × Baseline Distinctiveness × Effective Baseline Condition)) x
    //      Enhanced Strategic Significance Multiplier x Spatial Risk Multiplier

    const enhancedQuality = size * getDistinctivenessScore(habitat) * getConditionScore(condition);

    // Use the lower of baseline or target condition score for baseline quality calculation
    const baselineConditionScore = getConditionScore(baselineCondition);
    const targetConditionScore = getConditionScore(condition);
    const effectiveBaselineConditionScore = Math.min(baselineConditionScore, targetConditionScore);

    const baselineQuality = size * getDistinctivenessScore(baselineHabitat) * effectiveBaselineConditionScore;
    const qualityImprovement = enhancedQuality - baselineQuality;
    const temporalDifficultyMultiplier = HUData.temporalRisk * HUData.difficultyFactor;
    const result = (qualityImprovement * temporalDifficultyMultiplier) + baselineQuality;
    HUData.HUs = result * strategicSignificanceScore * spatialRisk;
    HUData.baselineHUs = calculateBaselineHU(size, baselineHabitat, baselineCondition, strategicSignificanceScore);
    return HUData;
  }
  else {
    console.warn(`Unknown improvement type '${improvementType}'`);
    return { HUs: 0 };
  }
}

export const processHabitatConditions = (habitats) => {
  // fix for https://github.com/Eyesiah/biodiversity-sites-frontend/issues/3
  habitats.forEach(habitat => {
    if (habitat.condition == null || habitat.condition == "") {
      habitat.condition = "N/A - Other"
    }
  });
}

// Correct known BGS Register data errors before further processing.
// Call AFTER processHabitatSubTypes has run on areas (so broadHabitat is set).
const correctHabitatMisclassifications = (habitatGroups) => {
  // Fix typo: 'rivers and steams' → 'rivers and streams'
  for (const unit of ['areas', 'hedgerows', 'watercourses']) {
    (habitatGroups[unit] || []).forEach(h => {
      if (h.type) h.type = h.type.replace(/rivers and steams/gi, 'rivers and streams');
    });
  }

  // Move hedgerow habitats that the BGS Register incorrectly placed in the area module
  if (habitatGroups.areas) {
    const isHedgerow = h => h.broadHabitat === 'Hedgerows' || /hedgerow/i.test(h.type);
    const misplaced = habitatGroups.areas.filter(isHedgerow);
    if (misplaced.length > 0) {
      misplaced.forEach(h => { h.module = 'Hedgerow'; });
      habitatGroups.hedgerows = [...(habitatGroups.hedgerows || []), ...misplaced];
      habitatGroups.areas = habitatGroups.areas.filter(h => !isHedgerow(h));
    }
  }
};

export const processHabitatSubTypes = (habitats) => {
  habitats.forEach(habitat => {
    const typeParts = habitat.type.split(' - ');
    if (typeParts.length > 1) {
      habitat.broadHabitat = typeParts[0].trim();
      habitat.type = typeParts[1].trim();
    } else {
      habitat.broadHabitat = habitat.module || null;
    }
  });
}

const processHabitatDistinctiveness = (habitats) => {
  // baseline habitats need their distinctiveness rating gathered and HUs calculated
  habitats.forEach(habitat => {
    habitat.distinctiveness = getHabitatDistinctiveness(habitat.type);
  });
}

export function getAllHabitats() {
  return Array.from(habitatMap.keys());
}

/**
 * Get all habitats with their original case as they appear in the CSV file
 * @returns {string[]} Array of habitat names with original case
 */
export function getAllHabitatsWithOriginalCase() {
  return Array.from(originalHabitatNames.values()).sort();
}

/**
 * Get the original habitat names map for client-side use
 * @returns {Map} Map of lowercase habitat names to original case
 */
export function getOriginalHabitatNamesMap() {
  return originalHabitatNames;
}

/**
 * Get the distinctiveness scores map for client-side use
 * @returns {Map} Map of lowercase habitat names to distinctiveness scores
 */
export function getDistinctivenessScoresMap() {
  const scoresMap = new Map();
  habitatMap.forEach((data, key) => {
    scoresMap.set(key, data.score);
  });
  return scoresMap;
}

/**
 * Get the set of habitats where the only valid baseline condition is 'Condition Assessment N/A'.
 * These are habitats that have a numeric value in the 
 * 'Lower Distinctiveness Habitat - Condition Assessment N/A' column of the enhancement
 * multipliers CSV (i.e. the value is not 'Not Possible').
 * @returns {Set<string>} Set of lowercase habitat names
 */
export function getConditionAssessmentNAHabitats() {
  const result = new Set();
  enhancementMultipliers.forEach((row) => {
    const value = row['lower distinctiveness habitat - condition assessment n/a'];
    if (value && value.trim() !== 'Not Possible' && !isNaN(Number(value.trim()))) {
      const habitat = row['habitat']?.trim();
      if (habitat) {
        result.add(habitat.toLowerCase());
      }
    }
  });
  return result;
}

export function getAllConditions() {
  return Object.keys(conditionScores).map(cond => cond.replace(/\b[a-z]/g, l => l.toUpperCase()));
}

export function getAllHabitatGroups() {
  const groups = new Set();
  habitatMap.forEach((data) => {
    if (data.group) {
      groups.add(data.group);
    }
  });
  return Array.from(groups).sort();
}

export function getHabitatsByGroup(group) {
  const habitats = [];
  habitatMap.forEach((data, key) => {
    if (data.group === group) {
      habitats.push(key);
    }
  });
  return habitats.sort();
}

/**
 * Get habitats that are compatible for enhancement based on the baseline habitat's broad category
 * Linear habitats (Hedgerow, Watercourse) can only enhance to same linear type
 * Area habitats can only enhance to other Area habitats
 * @param {string} baselineHabitat The baseline habitat type
 * @returns {string[]} Array of compatible target habitat names
 */
export function getCompatibleHabitatsForEnhancement(baselineHabitat) {
  if (!baselineHabitat) {
    // If no baseline, return all habitats
    return Array.from(habitatMap.keys()).sort();
  }

  const baselineGroup = getHabitatGroup(baselineHabitat);

  // Define linear habitat groups
  const linearGroups = ['Hedgerow', 'Watercourse'];

  // Get all habitats that are in the same category (linear or area)
  const compatibleHabitats = [];
  habitatMap.forEach((data, key) => {
    const targetGroup = data.group;
    const isLinearBaseline = linearGroups.includes(baselineGroup);
    const isLinearTarget = linearGroups.includes(targetGroup);

    // Both must be linear OR both must be area
    if (isLinearBaseline === isLinearTarget) {
      compatibleHabitats.push(key);
    }
  });

  return compatibleHabitats.sort();
}

/**
 * Get the original case habitat name as it appears in the CSV file
 * @param {string} habitat The habitat type (case-insensitive)
 * @returns {string} The original case habitat name from CSV, or the input if not found
 */
export function getOriginalCaseHabitatName(habitat) {
  if (typeof habitat !== 'string') {
    return habitat;
  }
  return originalHabitatNames.get(habitat.toLowerCase()) || habitat;
}

/**
 * Get broad habitat groups that are compatible for enhancement based on the baseline habitat's broad category
 * Linear habitats (Hedgerow, Watercourse) can only enhance to same linear type
 * Area habitats can only enhance to other Area habitats
 * @param {string} baselineHabitat The baseline habitat type
 * @returns {string[]} Array of compatible broad habitat group names
 */
export function getCompatibleBroadHabitatsForEnhancement(baselineHabitat) {
  if (!baselineHabitat) {
    // If no baseline, return all broad habitat groups
    return getAllHabitatGroups();
  }

  const baselineGroup = getHabitatGroup(baselineHabitat);

  // Define linear habitat groups
  const linearGroups = ['Hedgerow', 'Watercourse'];
  const isLinearBaseline = linearGroups.includes(baselineGroup);

  // Get all broad groups that are in the same category (linear or area)
  const allGroups = getAllHabitatGroups();
  const compatibleGroups = allGroups.filter(group => {
    const isLinearGroup = linearGroups.includes(group);
    // Both must be linear OR both must be area
    return isLinearBaseline === isLinearGroup;
  });

  return compatibleGroups;
}

const isIndividualTree = (habitat) => 
  habitat._isIndividualTree === true || getHabitatGroup(habitat.type) == 'Individual trees';

export const preProcessSiteHabitatData = (site) => {

  // The register occasionally contains placeholder parcels with no habitat type (e.g. an
  // 'Unable to Map' improvement with type and size both null). They carry no area and can't be
  // classified, so drop them before processing rather than crashing on the missing type.
  for (const group of [site.habitats, site.improvements]) {
    if (!group) continue;
    for (const unit of ['areas', 'hedgerows', 'watercourses']) {
      if (Array.isArray(group[unit])) {
        group[unit] = group[unit].filter(h => {
          if (h?.type) return true;
          console.warn(`${site.referenceNumber}: ignoring ${unit} parcel ${h?.habitatReference ?? ''} with no habitat type`);
          return false;
        });
      }
    }
  }

  // PRE-PROCESSING
  if (site.habitats) {
    if (site.habitats.areas) {
      // Mark individual trees BEFORE stripping type prefixes, so habitats whose
      // stripped type isn't in BNG-Habitat-Data.csv are still identified correctly
      site.habitats.areas.forEach(h => {
        if (h.type?.toLowerCase().includes('individual tree')) {
          h._isIndividualTree = true;
        }
      });
      // areas first need their sub-type processed out
      processHabitatSubTypes(site.habitats.areas)
      correctHabitatMisclassifications(site.habitats);
      processHabitatConditions(site.habitats.areas);
      processHabitatDistinctiveness(site.habitats.areas);
    }
    if (site.habitats.hedgerows) {
      processHabitatConditions(site.habitats.hedgerows);
      processHabitatDistinctiveness(site.habitats.hedgerows);
    }
    if (site.habitats.watercourses) {
      processHabitatConditions(site.habitats.watercourses);
      processHabitatDistinctiveness(site.habitats.watercourses);
    }
  }
  if (site.improvements) {
    if (site.improvements?.areas) {
      // Mark individual trees before stripping type prefixes
      site.improvements.areas.forEach(h => {
        if (h.type?.toLowerCase().includes('individual tree')) {
          h._isIndividualTree = true;
        }
      });
      // areas need their sub-type processed out
      processHabitatSubTypes(site.improvements.areas);
      correctHabitatMisclassifications(site.improvements);
      processHabitatConditions(site.improvements.areas);
      processHabitatDistinctiveness(site.improvements.areas);
    }
    if (site.improvements?.hedgerows) {
      processHabitatConditions(site.improvements.hedgerows);
      processHabitatDistinctiveness(site.improvements.hedgerows);
    }
    if (site.improvements?.watercourses) {
      processHabitatConditions(site.improvements.watercourses);
      processHabitatDistinctiveness(site.improvements.watercourses);
    }
  }

  /// COLLATE HABITATS & SPLIT OUT TREES
  site.habitats = collateAllHabitats(site.habitats, false);
  site.improvements = collateAllHabitats(site.improvements, true);

  site.habitats.trees = site.habitats.areas.filter(h => isIndividualTree(h));
  site.improvements.trees = site.improvements.areas.filter(h => isIndividualTree(h));
  site.habitats.areas = site.habitats.areas.filter(h => !isIndividualTree(h));
  site.improvements.areas = site.improvements.areas.filter(h => !isIndividualTree(h));

  site.habitats.trees.forEach(h => h.module = 'Tree');
  site.improvements.trees.forEach(h => h.module = 'Tree');
}

export const processSiteHabitatData = (site, habData) => {

  /// CALCULATE HUs

  for (const unit of HABITAT_UNIT_TYPES) {
    const assignmentData = habData && habData[unit] ? habData[unit] : getHabitatAssignmentData(site, unit);

    // Align baseline sizes with the improvements they were matched to within the rounding
    // tolerance (the heuristic treats them as the same parcel recorded to different precision),
    // so baseline HUs agree with the baseline HUs used in the HU gain calculation.
    assignmentData?.baselineSizeAdjustments?.forEach((delta, key) => {
      const [type, condition] = key.split('|');
      const habitat = site.habitats[unit].find(h => h.type == type);
      const subRow = habitat?.subRows.find(s => s.condition == condition);
      if (subRow) {
        subRow.size += delta;
        habitat.size += delta;
      }
    });

    site.habitats[unit].forEach(habitat => {
      habitat.HUs = 0;
      habitat.subRows.forEach(parcel => {
        parcel.HUs = calculateBaselineHU(parcel.size, habitat.type, parcel.condition)
        habitat.HUs += parcel.HUs;
      });
    })
    site.improvements[unit].forEach(habitat => {
      habitat.HUs = 0;
      habitat.baselineHUs = 0;
      // Reset created/enhanced HUs — will be re-accumulated below once subRow HUs are known
      habitat.createdHUs = 0;
      habitat.enhancedHUs = 0;
      habitat.subRows.forEach(parcel => {

        // look up in the assignmentData what parcels were allocated to this
        const linkData = Array.from(assignmentData?.aggregatedLinks?.entries() || []);
        const matchingLinks = linkData.filter(([linkKey,]) => {
          const [, , improvement] = linkKey.split('_');
          const [habType, condition, improvementType] = improvement.split('|');
          return habType == habitat.type && condition == parcel.condition && improvementType == parcel.interventionType;
        });

        if (matchingLinks.length == 0) {
          // fall back to just a single [CREATION]
          matchingLinks.push(['_[CREATION]', parcel.size]);
        }

        const difficultyFactor = new Set();
        const spatialRisk = new Set();
        const temporalRisk = new Set();
        const timeToTarget = new Set()

        parcel.HUs = 0;
        parcel.baselineHUs = 0;
        matchingLinks.forEach(([linkKey, linkValue]) => {
          const [, baseline] = linkKey.split('_');
          const [baselineHabitat, baselineCondition] = baseline.split('|');

          // if no enhancement could be found, just treat it like a creation
          const interventionType = baselineHabitat == '[CREATION]' ? 'creation' : parcel.interventionType;

          const huData = calculateImprovementHU(linkValue, habitat.type, parcel.condition, interventionType, baselineHabitat, baselineCondition);
          if (huData.HUs > 0) {
            parcel.HUs += huData.HUs;
            parcel.baselineHUs += huData.baselineHUs;
            difficultyFactor.add(huData.difficultyFactor);
            spatialRisk.add(huData.spatialRisk);
            temporalRisk.add(huData.temporalRisk);
            timeToTarget.add(huData.timeToTarget);
          }
        });

        // collapse down the assignments info
        parcel.difficultyFactor = Array.from(difficultyFactor).join('; ');
        parcel.spatialRisk = Array.from(spatialRisk).join('; ');
        parcel.temporalRisk = Array.from(temporalRisk).map(t => formatNumber(t, 3)).join('; ');
        parcel.timeToTarget = Array.from(timeToTarget).join('; ');

        habitat.HUs += parcel.HUs;
        habitat.baselineHUs += parcel.baselineHUs;
        // Re-accumulate created/enhanced HUs now that subRow HUs are computed
        if (parcel.interventionType === 'Creation') {
          habitat.createdHUs += parcel.HUs;
        } else if (parcel.interventionType === 'Enhanced') {
          habitat.enhancedHUs += parcel.HUs;
        }
      });
    })
  }

  /// PROCESS ALLOCATIONS

  if (site.allocations) {
    site.allocations.forEach(alloc => {
      // areas need subtypes processed out
      processHabitatSubTypes(alloc.habitats.areas);
      correctHabitatMisclassifications(alloc.habitats);

      // trees moved to their own module
      alloc.habitats.trees = alloc.habitats.areas.filter(h => isIndividualTree(h));
      alloc.habitats.areas = alloc.habitats.areas.filter(h => !isIndividualTree(h));
      alloc.habitats.trees.forEach(h => h.module = 'Tree');

      const allHabitats = [
        ...(alloc.habitats.areas || []),
        ...(alloc.habitats.hedgerows || []),
        ...(alloc.habitats.watercourses || []),
        ...(alloc.habitats.trees || [])
      ];
      processHabitatConditions(allHabitats);

      allHabitats.forEach(habitat => {
        habitat.distinctiveness = getHabitatDistinctiveness(habitat.type);
        const unit = habitat.module == 'Area' ? 'areas' : habitat.module == 'Hedgerow' ? 'hedgerows' : habitat.module == 'Tree' ? 'trees' : 'watercourses';
        const improvements = site.improvements[unit];
        const improvementHab = improvements?.find(h => h.type == habitat.type);
        if (improvementHab) {
          improvementHab.allocatedSize = (improvementHab.allocatedSize || 0) + habitat.size;
        }
      });
    });

    // After all allocations are processed, set the area-fraction (% Allocated) and the
    // allocated HU gain. Only the HU gain (improvement HUs - baseline HUs) can be allocated;
    // the register's allocation units are gain, and gain/ha × allocated area matches them.
    for (const unit of HABITAT_UNIT_TYPES) {
      site.improvements[unit].forEach(h => {
        h.allocated = (h.allocatedSize && h.allocatedSize > 0 && h.size > 0) ? h.allocatedSize / h.size : 0;
        h.allocatedHUs = calcAllocatedHUGain(h);
      });
    }
  }
}

// Allocated HU gain for an improvement habitat: its HU gain × the fraction of its area allocated
const calcAllocatedHUGain = (h) =>
  h.allocated > 0 ? Math.max(0, (h.HUs || 0) - (h.baselineHUs || 0)) * h.allocated : 0;

// Helper function to collate habitat data
export const collateHabitats = (habitats, isImprovement) => {
  if (!habitats) return [];

  // Object.create(null) avoids prototype-chain collisions for habitat-type keys
  const collated = habitats.reduce((acc, habitat) => {
    const key = slugify(habitat.type);
    if (!acc[key]) {
      acc[key] = {
        type: habitat.type,
        broadHabitat: habitat.broadHabitat,
        distinctiveness: habitat.distinctiveness,
        module: habitat.module,
        parcels: 0,
        size: 0,
        allocatedArea: 0,
        HUs: 0,
        subRows: {},
      };
      if (isImprovement) {
        acc[key].baselineHUs = 0;
        acc[key].createdSize = 0;
        acc[key].enhancedSize = 0;
        acc[key].createdHUs = 0;
        acc[key].enhancedHUs = 0;
        acc[key].createdParcels = 0;
        acc[key].enhancedParcels = 0;
        acc[key].createdSites = [];
        acc[key].enhancedSites = [];
      }
    }
    acc[key].parcels += habitat.parcels || 1;
    acc[key].size += habitat.size;
    acc[key].allocatedArea += habitat.allocatedSize || 0;
    acc[key].HUs += habitat.HUs;
      if (isImprovement) {
      acc[key].baselineHUs += habitat.baselineHUs || 0;
      if (habitat.interventionType === 'Creation') {
        // Case 1: raw parcel (site details page) — interventionType set directly on parcel
        acc[key].createdSize += habitat.size || 0;
        acc[key].createdHUs += habitat.HUs || 0;
        acc[key].createdParcels += habitat.parcels || 1;
      } else if (habitat.interventionType === 'Enhanced') {
        acc[key].enhancedSize += habitat.size || 0;
        acc[key].enhancedHUs += habitat.HUs || 0;
        acc[key].enhancedParcels += habitat.parcels || 1;
      } else if (habitat.subRows) {
        // Case 2: pre-collated DB habitat (Habitat Finder page) — interventionType lives on subRows
        const subRowsArr = Array.isArray(habitat.subRows) ? habitat.subRows : Object.values(habitat.subRows);
        subRowsArr.forEach(sub => {
          if (sub.interventionType === 'Creation') {
            acc[key].createdSize += sub.size || 0;
            acc[key].createdHUs += sub.HUs || 0;
            acc[key].createdParcels += sub.parcels || 1;
          } else if (sub.interventionType === 'Enhanced') {
            acc[key].enhancedSize += sub.size || 0;
            acc[key].enhancedHUs += sub.HUs || 0;
            acc[key].enhancedParcels += sub.parcels || 1;
          }
        });
      }
    }

    if (habitat.site) {
      if (acc[key].sites == null) {
        acc[key].sites = []
      }
      let existing = acc[key].sites.find(s => s.r == habitat.site.r);
      if (existing) {
        existing.ta += habitat.site.ta;
        if (habitat.site.c != null) existing.c = (existing.c || 0) + habitat.site.c;
        if (habitat.site.e != null) existing.e = (existing.e || 0) + habitat.site.e;
        if (existing.aa) {
          existing.aa += habitat.site.aa || 0;
        }
      } else {
        acc[key].sites.push(habitat.site);
      }

      // Track sites separately by intervention type for the # Sites breakdown
      if (isImprovement) {
        const siteRef = habitat.site.r;
        if (habitat.interventionType === 'Creation') {
          // Case 1: raw parcel — interventionType set directly
          if (!acc[key].createdSites.find(s => s.r == siteRef)) {
            acc[key].createdSites.push({ r: siteRef });
          }
        } else if (habitat.interventionType === 'Enhanced') {
          if (!acc[key].enhancedSites.find(s => s.r == siteRef)) {
            acc[key].enhancedSites.push({ r: siteRef });
          }
        } else if (habitat.subRows) {
          // Case 2: pre-collated habitat — check subRows for intervention types
          const subRowsArr = Array.isArray(habitat.subRows) ? habitat.subRows : Object.values(habitat.subRows);
          const hasCreation = subRowsArr.some(sub => sub.interventionType === 'Creation');
          const hasEnhanced = subRowsArr.some(sub => sub.interventionType === 'Enhanced');
          if (hasCreation && !acc[key].createdSites.find(s => s.r == siteRef)) {
            acc[key].createdSites.push({ r: siteRef });
          }
          if (hasEnhanced && !acc[key].enhancedSites.find(s => s.r == siteRef)) {
            acc[key].enhancedSites.push({ r: siteRef });
          }
        }
      }
    }

    const subKey = isImprovement ? `${habitat.interventionType}-${habitat.condition}-${habitat.type}` : `${habitat.condition}-${habitat.type}`;
    if (!acc[key].subRows[subKey]) {
      acc[key].subRows[subKey] = {
        condition: habitat.condition,
        interventionType: habitat.interventionType,
        type: habitat.type,
        timeToTarget: habitat.timeToTarget,
        temporalRisk: habitat.temporalRisk,
        difficultyFactor: habitat.difficultyFactor,
        spatialRisk: habitat.spatialRisk,
        parcels: 0,
        size: 0,
        HUs: 0,
      };
      if (isImprovement) {
        acc[key].subRows[subKey].baselineHUs = 0;
      }
    }
    acc[key].subRows[subKey].parcels += habitat.parcels || 1;
    acc[key].subRows[subKey].size += habitat.size;
    acc[key].subRows[subKey].HUs += habitat.HUs;
    if (isImprovement) {
      acc[key].subRows[subKey].baselineHUs += habitat.baselineHUs || 0;
    }

    return acc;
  }, {});

  // calc allocation percentages and proportional allocated HU gain
  Object.values(collated).forEach(h => {
    if (h.allocatedArea && h.allocatedArea > 0 && h.size > 0) {
      h.allocated = h.allocatedArea / h.size;
      h.allocatedHUs = calcAllocatedHUGain(h);
    } else {
      h.allocated = 0;
      h.allocatedHUs = 0;
    }
  });

  return Object.values(collated).map(habitat => ({
    ...habitat,
    subRows: Object.values(habitat.subRows),
  }));
};

export const collateAllHabitats = (habObj, isImprovement) => {
  const collated = {};
  for (const unit of HABITAT_UNIT_TYPES) {
    collated[unit] = collateHabitats(habObj[unit], isImprovement);
  }
  return collated;
}
