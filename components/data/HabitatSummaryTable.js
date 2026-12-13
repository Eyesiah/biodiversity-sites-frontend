import { formatNumber } from '@/lib/format';
import { formatAreaWithTreeCount, formatTreeCountWithTooltipData } from '@/lib/tree-utils';
import { DataTable } from '@/components/styles/DataTable';
import { Box } from '@chakra-ui/react';
import GlossaryTooltip from '../ui/GlossaryTooltip';
import Tooltip from '../ui/Tooltip';
import { useIsMobile } from '@/lib/hooks';
import { FiAlertTriangle } from 'react-icons/fi';

const OVER_ALLOCATED_TOOLTIP = "The register records more allocated units than our estimate of this habitat's HU gain. Our estimate is calculated from the register's habitat types, conditions and sizes using standard metric values. The developer's metric may have used settings the register doesn't record, such as habitat created or enhanced in advance, which shortens the time to target and increases the gain.";

// HU % Allocated: allocated HUs (register units on site pages) ÷ our estimated HU gain.
// Values above 100% are shown as-is but flagged, since they mean the register's units exceed our estimate.
const renderHUAllocatedPct = (allocated, gain) => {
  if (!(gain > 0)) return 'N/A';
  const pct = (allocated / gain) * 100;
  const text = formatNumber(pct, 2) + '%';
  if (pct <= 100.005) return text;
  return (
    <Tooltip text={OVER_ALLOCATED_TOOLTIP}>
      <Box as="span" display="inline-flex" alignItems="center" gap="0.25rem" color="orange.600">
        <FiAlertTriangle aria-label="Exceeds estimated HU gain" />{text}
      </Box>
    </Tooltip>
  );
};

// Helper function to format tree count with tooltip
const formatTreeCountWithTooltip = (area) => {
  const { display, tooltipText } = formatTreeCountWithTooltipData(area);
  return <Tooltip text={tooltipText}>{display}</Tooltip>;
};

export const HabitatSummaryTable = ({ site, showSites = false }) => {
  const isMobile = useIsMobile();

  const habitats = site.habitats || {};
  const improvements = site.improvements || {};
  const allocations = site.allocations || [];

  const baselineArea = habitats.areas.reduce((acc, h) => acc + h.size, 0);
  const baselineIndividualTrees = (habitats.trees || []).reduce((acc, h) => acc + h.size, 0);
  const baselineHedgerow = (habitats.hedgerows || []).reduce((acc, h) => acc + h.size, 0);
  const baselineWatercourse = (habitats.watercourses || []).reduce((acc, h) => acc + h.size, 0);

  const baselineAreaParcels = habitats.areas.reduce((acc, h) => acc + (h.parcels || 1), 0);
  const baselineIndividualTreesParcels = (habitats.trees || []).reduce((acc, h) => acc + (h.parcels || 1), 0);
  const baselineHedgerowParcels = (habitats.hedgerows || []).reduce((acc, h) => acc + (h.parcels || 1), 0);
  const baselineWatercourseParcels = (habitats.watercourses || []).reduce((acc, h) => acc + (h.parcels || 1), 0);

  const createdAreaParcels = (improvements.areas || []).reduce((acc, h) => acc + (h.createdParcels || 0), 0);
  const createdIndividualTreesParcels = (improvements.trees || []).reduce((acc, h) => acc + (h.createdParcels || 0), 0);
  const createdHedgerowParcels = (improvements.hedgerows || []).reduce((acc, h) => acc + (h.createdParcels || 0), 0);
  const createdWatercourseParcels = (improvements.watercourses || []).reduce((acc, h) => acc + (h.createdParcels || 0), 0);

  const enhancedAreaParcels = (improvements.areas || []).reduce((acc, h) => acc + (h.enhancedParcels || 0), 0);
  const enhancedIndividualTreesParcels = (improvements.trees || []).reduce((acc, h) => acc + (h.enhancedParcels || 0), 0);
  const enhancedHedgerowParcels = (improvements.hedgerows || []).reduce((acc, h) => acc + (h.enhancedParcels || 0), 0);
  const enhancedWatercourseParcels = (improvements.watercourses || []).reduce((acc, h) => acc + (h.enhancedParcels || 0), 0);

  // Unique site counts per module
  const baselineAreaSites = new Set(habitats.areas.flatMap(h => (h.sites || []).map(s => s.r))).size;
  const baselineTreesSites = new Set((habitats.trees || []).flatMap(h => (h.sites || []).map(s => s.r))).size;
  const baselineHedgerowSites = new Set((habitats.hedgerows || []).flatMap(h => (h.sites || []).map(s => s.r))).size;
  const baselineWatercourseSites = new Set((habitats.watercourses || []).flatMap(h => (h.sites || []).map(s => s.r))).size;

  const createdAreaSites = new Set((improvements.areas || []).flatMap(h => (h.createdSites || []).map(s => s.r))).size;
  const createdTreesSites = new Set((improvements.trees || []).flatMap(h => (h.createdSites || []).map(s => s.r))).size;
  const createdHedgerowSites = new Set((improvements.hedgerows || []).flatMap(h => (h.createdSites || []).map(s => s.r))).size;
  const createdWatercourseSites = new Set((improvements.watercourses || []).flatMap(h => (h.createdSites || []).map(s => s.r))).size;

  const enhancedAreaSites = new Set((improvements.areas || []).flatMap(h => (h.enhancedSites || []).map(s => s.r))).size;
  const enhancedTreesSites = new Set((improvements.trees || []).flatMap(h => (h.enhancedSites || []).map(s => s.r))).size;
  const enhancedHedgerowSites = new Set((improvements.hedgerows || []).flatMap(h => (h.enhancedSites || []).map(s => s.r))).size;
  const enhancedWatercourseSites = new Set((improvements.watercourses || []).flatMap(h => (h.enhancedSites || []).map(s => s.r))).size;

  const totalBaselineSites = new Set([
    ...habitats.areas.flatMap(h => (h.sites || []).map(s => s.r)),
    ...(habitats.trees || []).flatMap(h => (h.sites || []).map(s => s.r)),
    ...(habitats.hedgerows || []).flatMap(h => (h.sites || []).map(s => s.r)),
    ...(habitats.watercourses || []).flatMap(h => (h.sites || []).map(s => s.r)),
  ]).size;

  const totalCreatedSites = new Set([
    ...(improvements.areas || []).flatMap(h => (h.createdSites || []).map(s => s.r)),
    ...(improvements.trees || []).flatMap(h => (h.createdSites || []).map(s => s.r)),
    ...(improvements.hedgerows || []).flatMap(h => (h.createdSites || []).map(s => s.r)),
    ...(improvements.watercourses || []).flatMap(h => (h.createdSites || []).map(s => s.r)),
  ]).size;

  const totalEnhancedSites = new Set([
    ...(improvements.areas || []).flatMap(h => (h.enhancedSites || []).map(s => s.r)),
    ...(improvements.trees || []).flatMap(h => (h.enhancedSites || []).map(s => s.r)),
    ...(improvements.hedgerows || []).flatMap(h => (h.enhancedSites || []).map(s => s.r)),
    ...(improvements.watercourses || []).flatMap(h => (h.enhancedSites || []).map(s => s.r)),
  ]).size;

  const baselineAreaHUs = habitats.areas.reduce((acc, h) => acc + h.HUs, 0);
  const baselineIndividualTreesHUs = (habitats.trees || []).reduce((acc, h) => acc + h.HUs, 0);
  const baselineHedgerowHUs = (habitats.hedgerows || []).reduce((acc, h) => acc + h.HUs, 0);
  const baselineWatercourseHUs = (habitats.watercourses || []).reduce((acc, h) => acc + h.HUs, 0);

  const improvementArea = (improvements.areas || []).reduce((acc, h) => acc + h.size, 0);
  const improvementTrees = (improvements.trees || []).reduce((acc, h) => acc + h.size, 0);
  const improvementHedgerow = (improvements.hedgerows || []).reduce((acc, h) => acc + h.size, 0);
  const improvementWatercourse = (improvements.watercourses || []).reduce((acc, h) => acc + h.size, 0);

  const createdArea = (improvements.areas || []).reduce((acc, h) => acc + (h.createdSize || 0), 0);
  const createdTrees = (improvements.trees || []).reduce((acc, h) => acc + (h.createdSize || 0), 0);
  const createdHedgerow = (improvements.hedgerows || []).reduce((acc, h) => acc + (h.createdSize || 0), 0);
  const createdWatercourse = (improvements.watercourses || []).reduce((acc, h) => acc + (h.createdSize || 0), 0);

  const enhancedArea = (improvements.areas || []).reduce((acc, h) => acc + (h.enhancedSize || 0), 0);
  const enhancedTrees = (improvements.trees || []).reduce((acc, h) => acc + (h.enhancedSize || 0), 0);
  const enhancedHedgerow = (improvements.hedgerows || []).reduce((acc, h) => acc + (h.enhancedSize || 0), 0);
  const enhancedWatercourse = (improvements.watercourses || []).reduce((acc, h) => acc + (h.enhancedSize || 0), 0);

  const createdAreaHUs = (improvements.areas || []).reduce((acc, h) => acc + (h.createdHUs || 0), 0);
  const createdTreesHUs = (improvements.trees || []).reduce((acc, h) => acc + (h.createdHUs || 0), 0);
  const createdHedgerowHUs = (improvements.hedgerows || []).reduce((acc, h) => acc + (h.createdHUs || 0), 0);
  const createdWatercourseHUs = (improvements.watercourses || []).reduce((acc, h) => acc + (h.createdHUs || 0), 0);

  const enhancedAreaHUs = (improvements.areas || []).reduce((acc, h) => acc + (h.enhancedHUs || 0), 0);
  const enhancedTreesHUs = (improvements.trees || []).reduce((acc, h) => acc + (h.enhancedHUs || 0), 0);
  const enhancedHedgerowHUs = (improvements.hedgerows || []).reduce((acc, h) => acc + (h.enhancedHUs || 0), 0);
  const enhancedWatercourseHUs = (improvements.watercourses || []).reduce((acc, h) => acc + (h.enhancedHUs || 0), 0);

  const improvementAreaHUs = (improvements.areas || []).reduce((acc, h) => acc + h.HUs, 0);
  const improvementTreesHUs = (improvements.trees || []).reduce((acc, h) => acc + h.HUs, 0);
  const improvementHedgerowHUs = (improvements.hedgerows || []).reduce((acc, h) => acc + h.HUs, 0);
  const improvementWatercourseHUs = (improvements.watercourses || []).reduce((acc, h) => acc + h.HUs, 0);

  const improvementAreaHUGain = (improvements.areas || []).reduce((acc, h) => acc + h.HUs - h.baselineHUs, 0);
  const improvementTreesHUGain = (improvements.trees || []).reduce((acc, h) => acc + h.HUs - h.baselineHUs, 0);
  const improvementHedgerowHUGain = (improvements.hedgerows || []).reduce((acc, h) => acc + h.HUs - h.baselineHUs, 0);
  const improvementWatercourseHUGain = (improvements.watercourses || []).reduce((acc, h) => acc + h.HUs - h.baselineHUs, 0);

  let allocationArea = 0;
  let allocationHedgerow = 0;
  let allocationWatercourse = 0;
  let allocationIndividualTrees = 0;
  let allocationAreaHUs = 0;
  let allocationHedgerowHUs = 0;
  let allocationWatercourseHUs = 0;
  // Individual trees allocation size and HUs are always derived from improvement trees' allocated data,
  // since processSiteHabitatData populates allocatedSize on improvement trees and there is no separate
  // treeUnits field on the allocation API object.
  // On a site page the allocated area is in allocatedSize (allocatedArea is set during collation, before
  // allocations are processed, so it is 0 there); collated cross-site habitats only carry allocatedArea.
  allocationIndividualTrees = (improvements.trees || []).reduce((acc, h) => acc + (h.allocatedSize || h.allocatedArea || 0), 0);
  const allocationTreesHUs = (improvements.trees || []).reduce((acc, h) => acc + (h.allocatedHUs || 0), 0);

  if (site.allocations != null) {
    // use the allocations themselves
    allocationArea = allocations.reduce((acc, a) => {
      return acc + (a.habitats?.areas?.reduce((acc, ha) => acc + ha.size, 0) || 0);
    }, 0);
    allocationHedgerow = allocations.reduce((acc, a) => {
      return acc + (a.habitats?.hedgerows?.reduce((acc, ha) => acc + ha.size, 0) || 0);
    }, 0);
    allocationWatercourse = allocations.reduce((acc, a) => {
      return acc + (a.habitats?.watercourses?.reduce((acc, ha) => acc + ha.size, 0) || 0);
    }, 0);

    // The register lists individual trees in the area module, so each allocation's official
    // areaUnits include the trees' units. Subtract our estimate of the allocated tree HU gain
    // so the Area and Trees rows aren't double counted and still sum to the official total.
    const officialAreaUnits = allocations.reduce((acc, a) => acc + (a.areaUnits || 0), 0);
    allocationAreaHUs = Math.max(0, officialAreaUnits - allocationTreesHUs);
    allocationHedgerowHUs = allocations.reduce((acc, a) => acc + a.hedgerowUnits, 0);
    allocationWatercourseHUs = allocations.reduce((acc, a) => acc + a.watercoursesUnits, 0);
  } else {
    // fall back to the improvement habitats' allocated data
    allocationArea = (improvements.areas || []).reduce((acc, h) => acc + (h.allocatedArea || 0), 0);
    allocationHedgerow = (improvements.hedgerows || []).reduce((acc, h) => acc + (h.allocatedArea || 0), 0);
    allocationWatercourse = (improvements.watercourses || []).reduce((acc, h) => acc + (h.allocatedArea || 0), 0);
    // Use proportional allocated HU gain (allocatedHUs = (HUs - baselineHUs) × allocated fraction, see calcAllocatedHUGain)
    allocationAreaHUs = (improvements.areas || []).reduce((acc, h) => acc + (h.allocatedHUs || 0), 0);
    allocationHedgerowHUs = (improvements.hedgerows || []).reduce((acc, h) => acc + (h.allocatedHUs || 0), 0);
    allocationWatercourseHUs = (improvements.watercourses || []).reduce((acc, h) => acc + (h.allocatedHUs || 0), 0);
  }

  const hasAllocs = allocationArea > 0 || allocationHedgerow > 0 || allocationWatercourse > 0 || allocationIndividualTrees > 0 || site.allocations != null;
  const hasAllocHUs = allocationAreaHUs > 0 || allocationHedgerowHUs > 0 || allocationWatercourseHUs > 0 || allocationTreesHUs > 0;
  const hasIndividualTrees = baselineIndividualTrees > 0 || improvementTrees > 0 || allocationIndividualTrees > 0;
  const hasArea = baselineArea > 0 || improvementArea > 0 || allocationArea > 0;
  const hasHedgerow = baselineHedgerow > 0 || improvementHedgerow > 0 || allocationHedgerow > 0;
  const hasWatercourse = baselineWatercourse > 0 || improvementWatercourse > 0 || allocationWatercourse > 0;

  // Totals (only summing rows that are actually rendered)
  const totalBaselineParcels = (hasArea ? baselineAreaParcels : 0) + (hasIndividualTrees ? baselineIndividualTreesParcels : 0) + (hasHedgerow ? baselineHedgerowParcels : 0) + (hasWatercourse ? baselineWatercourseParcels : 0);
  const totalCreatedParcels = (hasArea ? createdAreaParcels : 0) + (hasIndividualTrees ? createdIndividualTreesParcels : 0) + (hasHedgerow ? createdHedgerowParcels : 0) + (hasWatercourse ? createdWatercourseParcels : 0);
  const totalEnhancedParcels = (hasArea ? enhancedAreaParcels : 0) + (hasIndividualTrees ? enhancedIndividualTreesParcels : 0) + (hasHedgerow ? enhancedHedgerowParcels : 0) + (hasWatercourse ? enhancedWatercourseParcels : 0);
  const totalBaselineHUs = (hasArea ? baselineAreaHUs : 0) + (hasIndividualTrees ? baselineIndividualTreesHUs : 0) + (hasHedgerow ? baselineHedgerowHUs : 0) + (hasWatercourse ? baselineWatercourseHUs : 0);
  const totalCreatedHUs = (hasArea ? createdAreaHUs : 0) + (hasIndividualTrees ? createdTreesHUs : 0) + (hasHedgerow ? createdHedgerowHUs : 0) + (hasWatercourse ? createdWatercourseHUs : 0);
  const totalEnhancedHUs = (hasArea ? enhancedAreaHUs : 0) + (hasIndividualTrees ? enhancedTreesHUs : 0) + (hasHedgerow ? enhancedHedgerowHUs : 0) + (hasWatercourse ? enhancedWatercourseHUs : 0);
  const totalHUGain = (hasArea ? improvementAreaHUGain : 0) + (hasIndividualTrees ? improvementTreesHUGain : 0) + (hasHedgerow ? improvementHedgerowHUGain : 0) + (hasWatercourse ? improvementWatercourseHUGain : 0);
  const totalAllocationHUs = (hasAllocHUs && hasArea ? allocationAreaHUs : 0) + (hasAllocHUs && hasIndividualTrees ? allocationTreesHUs : 0) + (hasAllocHUs && hasHedgerow ? allocationHedgerowHUs : 0) + (hasAllocHUs && hasWatercourse ? allocationWatercourseHUs : 0);

  const headerFontSize = '14px';

  return (
    <Box overflowX="auto" display="flex" justifyContent="center">
      <DataTable.Root width="auto" margin="0" style={{ border: "2px solid #878080" }}>
        <DataTable.Header>
          <DataTable.Row>
            <DataTable.ColumnHeader fontSize={headerFontSize} rowSpan={2} position="sticky" left="0" zIndex="2"><GlossaryTooltip term='Habitat'>Habitat</GlossaryTooltip></DataTable.ColumnHeader>
            {showSites && <DataTable.ColumnHeader fontSize={headerFontSize} colSpan={3} textAlign="center" style={{ borderLeft: "2px solid #878080" }}># Sites</DataTable.ColumnHeader>}
            {!isMobile && <DataTable.ColumnHeader fontSize={headerFontSize} colSpan={3} textAlign="center" style={{ borderLeft: "2px solid #878080" }}># <GlossaryTooltip term='Parcel'>Parcels</GlossaryTooltip></DataTable.ColumnHeader>}
            {!isMobile && <DataTable.ColumnHeader fontSize={headerFontSize} colSpan={3 + (hasAllocs ? 2 : 0)} textAlign="center" style={{ borderLeft: "2px solid #878080" }}>Size</DataTable.ColumnHeader>}
            <DataTable.ColumnHeader fontSize={headerFontSize} colSpan={4 + (hasAllocHUs ? 2 : 0)} textAlign="center" style={{ borderLeft: "2px solid #878080" }}>Habitat Units</DataTable.ColumnHeader>
          </DataTable.Row>
          <DataTable.Row>
            {showSites && <DataTable.ColumnHeader fontSize={headerFontSize} style={{ borderLeft: "2px solid #878080" }}><GlossaryTooltip term='Baseline habitat'>Baseline</GlossaryTooltip></DataTable.ColumnHeader>}
            {showSites && <DataTable.ColumnHeader fontSize={headerFontSize}><GlossaryTooltip term='Improvement habitat'>Created</GlossaryTooltip></DataTable.ColumnHeader>}
            {showSites && <DataTable.ColumnHeader fontSize={headerFontSize}><GlossaryTooltip term='Improvement habitat'>Enhanced</GlossaryTooltip></DataTable.ColumnHeader>}
            {!isMobile && <DataTable.ColumnHeader fontSize={headerFontSize} style={{ borderLeft: "2px solid #878080" }}><GlossaryTooltip term='Baseline habitat'>Baseline</GlossaryTooltip></DataTable.ColumnHeader>}
            {!isMobile && <DataTable.ColumnHeader fontSize={headerFontSize}><GlossaryTooltip term='Improvement habitat'>Created</GlossaryTooltip></DataTable.ColumnHeader>}
            {!isMobile && <DataTable.ColumnHeader fontSize={headerFontSize}><GlossaryTooltip term='Improvement habitat'>Enhanced</GlossaryTooltip></DataTable.ColumnHeader>}
            {!isMobile && <DataTable.ColumnHeader fontSize={headerFontSize} style={{ borderLeft: "2px solid #878080" }}><GlossaryTooltip term='Baseline habitat'>Baseline</GlossaryTooltip></DataTable.ColumnHeader>}
            {!isMobile && <DataTable.ColumnHeader fontSize={headerFontSize}><GlossaryTooltip term='Improvement habitat'>Created</GlossaryTooltip></DataTable.ColumnHeader>}
            {!isMobile && <DataTable.ColumnHeader fontSize={headerFontSize}><GlossaryTooltip term='Improvement habitat'>Enhanced</GlossaryTooltip></DataTable.ColumnHeader>}
            {!isMobile && hasAllocs && <DataTable.ColumnHeader fontSize={headerFontSize}><GlossaryTooltip term='Allocations'>Allocations</GlossaryTooltip></DataTable.ColumnHeader>}
            {!isMobile && hasAllocs && <DataTable.ColumnHeader fontSize={headerFontSize}><Tooltip text="The percentage of the improved (created and enhanced) habitat's size that has been allocated to developments: allocated size divided by improvement size.">% Allocated</Tooltip></DataTable.ColumnHeader>}
            <DataTable.ColumnHeader fontSize={headerFontSize} style={{ borderLeft: "2px solid #878080" }}><GlossaryTooltip term='Baseline habitat'>Baseline</GlossaryTooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader fontSize={headerFontSize}><GlossaryTooltip term='Improvement habitat'>Created</GlossaryTooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader fontSize={headerFontSize}><GlossaryTooltip term='Improvement habitat'>Enhanced</GlossaryTooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader fontSize={headerFontSize}><GlossaryTooltip term='HU Gain'>HU Gain</GlossaryTooltip></DataTable.ColumnHeader>
            {hasAllocHUs && <DataTable.ColumnHeader fontSize={headerFontSize}><GlossaryTooltip term='Allocations'>Allocations</GlossaryTooltip></DataTable.ColumnHeader>}
            {hasAllocHUs && <DataTable.ColumnHeader fontSize={headerFontSize}><Tooltip text="The percentage of the HU gain that has been allocated to developments: allocated HUs divided by HU gain. Only the gain (improvement HUs minus the baseline HUs they replace) can be allocated, so a fully allocated habitat shows 100%.">% Allocated</Tooltip></DataTable.ColumnHeader>}
          </DataTable.Row>
        </DataTable.Header>
        <DataTable.Body>
          {hasArea && <DataTable.Row>
            <DataTable.Cell position="sticky" left="0" bg="tableBg">Areas</DataTable.Cell>
            {showSites && <DataTable.NumericCell style={{ borderLeft: "2px solid #878080" }}>{formatNumber(baselineAreaSites, 0)}</DataTable.NumericCell>}
            {showSites && <DataTable.NumericCell>{formatNumber(createdAreaSites, 0)}</DataTable.NumericCell>}
            {showSites && <DataTable.NumericCell>{formatNumber(enhancedAreaSites, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell style={{ borderLeft: "2px solid #878080" }}>{formatNumber(baselineAreaParcels, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell>{formatNumber(createdAreaParcels, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell>{formatNumber(enhancedAreaParcels, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell style={{ borderLeft: "2px solid #878080" }}>{formatNumber(baselineArea, 2)} ha</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell>{formatNumber(createdArea, 2)} ha</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell>{formatNumber(enhancedArea, 2)} ha</DataTable.NumericCell>}
            {!isMobile && hasAllocs && <DataTable.NumericCell>{formatNumber(allocationArea, 2)} ha</DataTable.NumericCell>}
            {!isMobile && hasAllocs && <DataTable.NumericCell>{improvementArea > 0 ? formatNumber((allocationArea / improvementArea) * 100, 2) + '%' : 'N/A'}</DataTable.NumericCell>}
            <DataTable.NumericCell style={{ borderLeft: "2px solid #878080" }}>{formatNumber(baselineAreaHUs)}</DataTable.NumericCell>
            <DataTable.NumericCell>{formatNumber(createdAreaHUs, 2)}</DataTable.NumericCell>
            <DataTable.NumericCell>{formatNumber(enhancedAreaHUs, 2)}</DataTable.NumericCell>
            <DataTable.NumericCell>{formatNumber(improvementAreaHUGain, 2)}</DataTable.NumericCell>
            {hasAllocHUs && <DataTable.NumericCell>{formatNumber(allocationAreaHUs)}</DataTable.NumericCell>}
            {hasAllocHUs && <DataTable.NumericCell>{renderHUAllocatedPct(allocationAreaHUs, improvementAreaHUGain)}</DataTable.NumericCell>}
          </DataTable.Row>}
          {hasIndividualTrees && <DataTable.Row>
            <DataTable.Cell position="sticky" left="0" bg="tableBg">Individual trees</DataTable.Cell>
            {showSites && <DataTable.NumericCell style={{ borderLeft: "2px solid #878080" }}>{formatNumber(baselineTreesSites, 0)}</DataTable.NumericCell>}
            {showSites && <DataTable.NumericCell>{formatNumber(createdTreesSites, 0)}</DataTable.NumericCell>}
            {showSites && <DataTable.NumericCell>{formatNumber(enhancedTreesSites, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell style={{ borderLeft: "2px solid #878080" }}>{formatNumber(baselineIndividualTreesParcels, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell>{formatNumber(createdIndividualTreesParcels, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell>{formatNumber(enhancedIndividualTreesParcels, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell style={{ borderLeft: "2px solid #878080" }}>
              {formatTreeCountWithTooltip(baselineIndividualTrees)}
            </DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell>
              {formatTreeCountWithTooltip(createdTrees)}
            </DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell>
              {formatTreeCountWithTooltip(enhancedTrees)}
            </DataTable.NumericCell>}
            {!isMobile && hasAllocs && (
              <DataTable.NumericCell>
                {formatTreeCountWithTooltip(allocationIndividualTrees)}
              </DataTable.NumericCell>
            )}
            {!isMobile && hasAllocs && <DataTable.NumericCell>{improvementTrees > 0 ? formatNumber((allocationIndividualTrees / improvementTrees) * 100, 2) + '%' : 'N/A'}</DataTable.NumericCell>}
            <DataTable.NumericCell style={{ borderLeft: "2px solid #878080" }}>{formatNumber(baselineIndividualTreesHUs)}</DataTable.NumericCell>
            <DataTable.NumericCell>{formatNumber(createdTreesHUs, 2)}</DataTable.NumericCell>
            <DataTable.NumericCell>{formatNumber(enhancedTreesHUs, 2)}</DataTable.NumericCell>
            <DataTable.NumericCell>{formatNumber(improvementTreesHUGain, 2)}</DataTable.NumericCell>
            {hasAllocHUs && <DataTable.NumericCell>{formatNumber(allocationTreesHUs)}</DataTable.NumericCell>}
            {hasAllocHUs && <DataTable.NumericCell>{renderHUAllocatedPct(allocationTreesHUs, improvementTreesHUGain)}</DataTable.NumericCell>}
          </DataTable.Row>}
          {hasHedgerow && <DataTable.Row>
            <DataTable.Cell position="sticky" left="0" bg="tableBg">Hedgerows</DataTable.Cell>
            {showSites && <DataTable.NumericCell style={{ borderLeft: "2px solid #878080" }}>{formatNumber(baselineHedgerowSites, 0)}</DataTable.NumericCell>}
            {showSites && <DataTable.NumericCell>{formatNumber(createdHedgerowSites, 0)}</DataTable.NumericCell>}
            {showSites && <DataTable.NumericCell>{formatNumber(enhancedHedgerowSites, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell style={{ borderLeft: "2px solid #878080" }}>{formatNumber(baselineHedgerowParcels, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell>{formatNumber(createdHedgerowParcels, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell>{formatNumber(enhancedHedgerowParcels, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell style={{ borderLeft: "2px solid #878080" }}>{formatNumber(baselineHedgerow, 2)} km</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell>{formatNumber(createdHedgerow, 2)} km</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell>{formatNumber(enhancedHedgerow, 2)} km</DataTable.NumericCell>}
            {!isMobile && hasAllocs && <DataTable.NumericCell>{formatNumber(allocationHedgerow, 2)} km</DataTable.NumericCell>}
            {!isMobile && hasAllocs && <DataTable.NumericCell>{improvementHedgerow > 0 ? formatNumber((allocationHedgerow / improvementHedgerow) * 100, 2) + '%' : 'N/A'}</DataTable.NumericCell>}
            <DataTable.NumericCell style={{ borderLeft: "2px solid #878080" }}>{formatNumber(baselineHedgerowHUs)}</DataTable.NumericCell>
            <DataTable.NumericCell>{formatNumber(createdHedgerowHUs, 2)}</DataTable.NumericCell>
            <DataTable.NumericCell>{formatNumber(enhancedHedgerowHUs, 2)}</DataTable.NumericCell>
            <DataTable.NumericCell>{formatNumber(improvementHedgerowHUGain, 2)}</DataTable.NumericCell>
            {hasAllocHUs && <DataTable.NumericCell>{formatNumber(allocationHedgerowHUs)}</DataTable.NumericCell>}
            {hasAllocHUs && <DataTable.NumericCell>{renderHUAllocatedPct(allocationHedgerowHUs, improvementHedgerowHUGain)}</DataTable.NumericCell>}
          </DataTable.Row>}
          {hasWatercourse && <DataTable.Row>
            <DataTable.Cell position="sticky" left="0" bg="tableBg">Watercourses</DataTable.Cell>
            {showSites && <DataTable.NumericCell style={{ borderLeft: "2px solid #878080" }}>{formatNumber(baselineWatercourseSites, 0)}</DataTable.NumericCell>}
            {showSites && <DataTable.NumericCell>{formatNumber(createdWatercourseSites, 0)}</DataTable.NumericCell>}
            {showSites && <DataTable.NumericCell>{formatNumber(enhancedWatercourseSites, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell style={{ borderLeft: "2px solid #878080" }}>{formatNumber(baselineWatercourseParcels, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell>{formatNumber(createdWatercourseParcels, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell>{formatNumber(enhancedWatercourseParcels, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell style={{ borderLeft: "2px solid #878080" }}>{formatNumber(baselineWatercourse, 2)} km</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell>{formatNumber(createdWatercourse, 2)} km</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell>{formatNumber(enhancedWatercourse, 2)} km</DataTable.NumericCell>}
            {!isMobile && hasAllocs && <DataTable.NumericCell>{formatNumber(allocationWatercourse, 2)} km</DataTable.NumericCell>}
            {!isMobile && hasAllocs && <DataTable.NumericCell>{improvementWatercourse > 0 ? formatNumber((allocationWatercourse / improvementWatercourse) * 100, 2) + '%' : 'N/A'}</DataTable.NumericCell>}
            <DataTable.NumericCell style={{ borderLeft: "2px solid #878080" }}>{formatNumber(baselineWatercourseHUs)}</DataTable.NumericCell>
            <DataTable.NumericCell>{formatNumber(createdWatercourseHUs, 2)}</DataTable.NumericCell>
            <DataTable.NumericCell>{formatNumber(enhancedWatercourseHUs, 2)}</DataTable.NumericCell>
            <DataTable.NumericCell>{formatNumber(improvementWatercourseHUGain, 2)}</DataTable.NumericCell>
            {hasAllocHUs && <DataTable.NumericCell>{formatNumber(allocationWatercourseHUs)}</DataTable.NumericCell>}
            {hasAllocHUs && <DataTable.NumericCell>{renderHUAllocatedPct(allocationWatercourseHUs, improvementWatercourseHUGain)}</DataTable.NumericCell>}
          </DataTable.Row>}
          <DataTable.Row fontWeight="bold" bg="tableTotalsBg" style={{ borderTop: "2px solid #878080" }}>
            <DataTable.Cell fontWeight="bold" position="sticky" left="0" bg="tableTotalsBg">Totals</DataTable.Cell>
            {showSites && <DataTable.NumericCell fontWeight="bold" style={{ borderLeft: "2px solid #878080" }}>{formatNumber(totalBaselineSites, 0)}</DataTable.NumericCell>}
            {showSites && <DataTable.NumericCell fontWeight="bold">{formatNumber(totalCreatedSites, 0)}</DataTable.NumericCell>}
            {showSites && <DataTable.NumericCell fontWeight="bold">{formatNumber(totalEnhancedSites, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell fontWeight="bold" style={{ borderLeft: "2px solid #878080" }}>{formatNumber(totalBaselineParcels, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell fontWeight="bold">{formatNumber(totalCreatedParcels, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.NumericCell fontWeight="bold">{formatNumber(totalEnhancedParcels, 0)}</DataTable.NumericCell>}
            {!isMobile && <DataTable.Cell style={{ borderLeft: "2px solid #878080" }} />}
            {!isMobile && <DataTable.Cell />}
            {!isMobile && <DataTable.Cell />}
            {!isMobile && hasAllocs && <DataTable.Cell />}
            {!isMobile && hasAllocs && <DataTable.Cell />}
            <DataTable.NumericCell fontWeight="bold" style={{ borderLeft: "2px solid #878080" }}>{formatNumber(totalBaselineHUs)}</DataTable.NumericCell>
            <DataTable.NumericCell fontWeight="bold">{formatNumber(totalCreatedHUs, 2)}</DataTable.NumericCell>
            <DataTable.NumericCell fontWeight="bold">{formatNumber(totalEnhancedHUs, 2)}</DataTable.NumericCell>
            <DataTable.NumericCell fontWeight="bold">{formatNumber(totalHUGain, 2)}</DataTable.NumericCell>
            {hasAllocHUs && <DataTable.NumericCell fontWeight="bold">{formatNumber(totalAllocationHUs)}</DataTable.NumericCell>}
            {hasAllocHUs && <DataTable.NumericCell fontWeight="bold">{renderHUAllocatedPct(totalAllocationHUs, totalHUGain)}</DataTable.NumericCell>}
          </DataTable.Row>
        </DataTable.Body>
      </DataTable.Root>
    </Box>
  );
};
