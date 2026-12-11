'use client'

import { formatNumber } from '@/lib/format';
import { formatAreaWithTreeCount, formatTreeCountWithTooltipData } from '@/lib/tree-utils';
import { CollapsibleRow } from "@/components/data/CollapsibleRow"
import SiteList from '@/components/data/SiteList';
import { DataTable } from '@/components/styles/DataTable';
import { PrimaryCard, TableContainer } from '@/components/styles/PrimaryCard';
import { Box, Text } from '@chakra-ui/react';
import GlossaryTooltip from '@/components/ui/GlossaryTooltip';
import Tooltip from '@/components/ui/Tooltip';

// Helper function to format tree count with tooltip
const formatTreeCountWithTooltip = (area) => {
  const { display, tooltipText } = formatTreeCountWithTooltipData(area);
  return <Tooltip text={tooltipText}>{display}</Tooltip>;
};

export const HabitatRow = ({ habitat, isImprovement, units, onHabitatToggle, isHabitatOpen, sites, habitatType }) => {

  const hasSites = sites != null;
  const showBroadHabitat = !['hedgerows', 'watercourses', 'Hedgerows', 'Watercourses'].includes(habitatType);

  const mainRow = (
    <>
      {showBroadHabitat && <DataTable.Cell textAlign="center">{habitat.broadHabitat}</DataTable.Cell>}
      <DataTable.Cell>{habitat.type}</DataTable.Cell>
      <DataTable.Cell textAlign="center">{habitat.distinctiveness || '[Unknown Habitat Type]'}</DataTable.Cell>
      {hasSites && <DataTable.CenteredNumericCell>{sites.length}</DataTable.CenteredNumericCell>}
      <DataTable.CenteredNumericCell>{habitat.parcels}</DataTable.CenteredNumericCell>
      <DataTable.NumericCell>
        {habitatType === 'trees' ? formatTreeCountWithTooltip(habitat.size) : formatAreaWithTreeCount(habitat.size, habitatType)}
      </DataTable.NumericCell>
      {isImprovement && <DataTable.NumericCell>{habitat.allocated && habitat.allocated > 0 ? `${formatNumber(100 * habitat.allocated)}%` : ''}</DataTable.NumericCell>}
      <DataTable.NumericCell>{habitat.HUs && habitat.HUs > 0 ? formatNumber(habitat.HUs) : ''}</DataTable.NumericCell>
      {isImprovement && <DataTable.NumericCell>{habitat.HUGain && habitat.HUGain > 0 ? formatNumber(habitat.HUGain) : ''}</DataTable.NumericCell>}
      {isImprovement && <DataTable.NumericCell>{habitat.allocatedHUs && habitat.allocatedHUs > 0 ? formatNumber(habitat.allocatedHUs) : ''}</DataTable.NumericCell>}
    </>
  );

  const collapsibleContent = (
    <Box display="flex" flexDirection="column" gap="1rem" alignItems="center">
      {habitat.subRows && <DataTable.Root width="auto" margin="0">
        <DataTable.Header>
          <DataTable.Row>
            {isImprovement && <DataTable.ColumnHeader><GlossaryTooltip term='Intervention'>Intervention</GlossaryTooltip></DataTable.ColumnHeader>}
            <DataTable.ColumnHeader><GlossaryTooltip term='Condition'>Condition</GlossaryTooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader># <GlossaryTooltip term='Parcel'>Parcels</GlossaryTooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader><GlossaryTooltip term='Size'>Size</GlossaryTooltip>{units && ` (${units})`}</DataTable.ColumnHeader>
            {isImprovement && <DataTable.ColumnHeader><GlossaryTooltip term='Time to Target'>Time to Target (years)</GlossaryTooltip></DataTable.ColumnHeader>}
            {isImprovement && <DataTable.ColumnHeader><GlossaryTooltip term='Temporal Risk'>Temporal Risk</GlossaryTooltip></DataTable.ColumnHeader>}
            {isImprovement && <DataTable.ColumnHeader><GlossaryTooltip term='Difficulty Factor'>Difficulty Factor</GlossaryTooltip></DataTable.ColumnHeader>}
            {isImprovement && <DataTable.ColumnHeader><GlossaryTooltip term='Spatial Risk'>Spatial Risk</GlossaryTooltip></DataTable.ColumnHeader>}
            {<DataTable.ColumnHeader><GlossaryTooltip term='Habitat Unit (HU)'>HUs</GlossaryTooltip></DataTable.ColumnHeader>}
            {isImprovement && <DataTable.ColumnHeader><GlossaryTooltip term='Habitat Unit (HU)'>HU</GlossaryTooltip> <GlossaryTooltip term='HU Gain'>Gain</GlossaryTooltip></DataTable.ColumnHeader>}
          </DataTable.Row>
        </DataTable.Header>
        <DataTable.Body>
          {habitat.subRows.map((subRow, index) => (
            <DataTable.Row key={index}>
              {isImprovement && <DataTable.Cell textAlign="center">{subRow.interventionType}</DataTable.Cell>}
              <DataTable.Cell textAlign="center">{subRow.condition}</DataTable.Cell>
              <DataTable.NumericCell textAlign="center">{subRow.parcels}</DataTable.NumericCell>
              <DataTable.NumericCell textAlign="center">
                {habitatType === 'trees' ? formatTreeCountWithTooltip(subRow.size) : formatAreaWithTreeCount(subRow.size, habitatType)}
              </DataTable.NumericCell>
              {isImprovement && <DataTable.Cell textAlign="center">{subRow.timeToTarget || ''}</DataTable.Cell>}
              {isImprovement && <DataTable.NumericCell textAlign="center">{typeof subRow.temporalRisk === 'string' ? subRow.temporalRisk : subRow.temporalRisk && subRow.temporalRisk > 0 ? formatNumber(subRow.temporalRisk, 3) : ''}</DataTable.NumericCell>}
              {isImprovement && <DataTable.NumericCell textAlign="center">{(() => {
                const factor = parseFloat(subRow.difficultyFactor || 0);
                return factor && factor > 0 ? formatNumber(factor, 2) : '';
              })()}</DataTable.NumericCell>}
              {isImprovement && <DataTable.NumericCell textAlign="center">{(() => {
                const risk = parseFloat(subRow.spatialRisk || 0);
                return risk && risk > 0 ? formatNumber(risk, 2) : '';
              })()}</DataTable.NumericCell>}
              <DataTable.NumericCell textAlign="center">{subRow.HUs && subRow.HUs > 0 ? formatNumber(subRow.HUs) : ''}</DataTable.NumericCell>
              {isImprovement && <DataTable.NumericCell textAlign="center">{subRow.HUs && subRow.HUs > 0 ? formatNumber(subRow.HUs - (subRow.baselineHUs || 0)) : ''}</DataTable.NumericCell>}
            </DataTable.Row>
          ))}
        </DataTable.Body>
      </DataTable.Root>}
      {hasSites &&
        <SiteList sites={sites} minimalHeight={true} columns={isImprovement
          ? ['referenceNumber', 'responsibleBodies', 'siteSize', 'createdHabitatSize', 'enhancedHabitatSize', 'allocationsCount', 'allocatedHabitatArea', 'lpaName', 'ncaName']
          : ['referenceNumber', 'responsibleBodies', 'siteSize', 'allocationsCount', 'allocatedHabitatArea', 'lpaName', 'ncaName']} />
      }
    </Box>
  );

  return (
    <CollapsibleRow
      mainRow={mainRow}
      collapsibleContent={collapsibleContent}
      colSpan={20}
      onToggle={onHabitatToggle}
      isOpen={isHabitatOpen}
      tableType="data"
    />
  );
};

export const HabitatTable = ({ habitats, requestSort, sortConfig, isImprovement, onHabitatToggle, isHabitatOpen, sites, units, habitatType }) => {
  const showBroadHabitat = !['hedgerows', 'watercourses', 'Hedgerows', 'Watercourses'].includes(habitatType);


  if (!habitats || habitats.length == 0)
  {
    return (
      <PrimaryCard>
        <Text>No habitats.</Text>
      </PrimaryCard>
    );
  }

  const hasSites = habitats[0].sites != null;

  const getSortIndicator = (name) => {
    if (!sortConfig || sortConfig.key !== name) {
      return '';
    }
    return sortConfig.direction === 'ascending' ? ' ▲' : ' ▼';
  };

  if (isImprovement) {
    habitats.forEach(h => h.HUGain = h.HUs - h.baselineHUs);
  }

  return (
    <PrimaryCard>
      <TableContainer>
        <DataTable.Root>
          <DataTable.Header>
            <DataTable.Row>
              {showBroadHabitat && (
                <DataTable.ColumnHeader onClick={() => requestSort('broadHabitat')} textAlign="center">
                  <GlossaryTooltip term='Broad habitat'>Broad habitat</GlossaryTooltip>{getSortIndicator('broadHabitat')}
                </DataTable.ColumnHeader>
              )}
              <DataTable.ColumnHeader onClick={() => requestSort('type')}>
                <GlossaryTooltip term='Habitat'>Habitat</GlossaryTooltip>{getSortIndicator('type')}
              </DataTable.ColumnHeader>
              <DataTable.ColumnHeader onClick={() => requestSort('distinctiveness')}>
                <GlossaryTooltip term='Distinctiveness'>Distinctiveness</GlossaryTooltip>{getSortIndicator('distinctiveness')}
              </DataTable.ColumnHeader>
              {hasSites && (
                <DataTable.ColumnHeader onClick={() => requestSort('sites.length')}>
                  <GlossaryTooltip term='BGS Sites'># BGS sites</GlossaryTooltip>{getSortIndicator('sites.length')}
                </DataTable.ColumnHeader>
              )}
              <DataTable.ColumnHeader onClick={() => requestSort('parcels')}>
                # <GlossaryTooltip term='Parcel'>Parcels</GlossaryTooltip>{getSortIndicator('parcels')}
              </DataTable.ColumnHeader>
              <DataTable.ColumnHeader onClick={() => requestSort('area')}>
                <GlossaryTooltip term='Size'>Size</GlossaryTooltip>{units && ` (${units})`}{getSortIndicator('area')}
              </DataTable.ColumnHeader>
              {isImprovement && (
                <DataTable.ColumnHeader onClick={() => requestSort('allocated')}>
                  <Tooltip text="The percentage of the improved habitat's area that has been allocated to developments. Only the HU gain can be allocated, so this is also the percentage of the habitat's HU gain that has been allocated (shown in units in the Alloc. HU gain column).">% Allocated</Tooltip>{getSortIndicator('allocated')}
                </DataTable.ColumnHeader>
              )}
              <DataTable.ColumnHeader onClick={() => requestSort('HUs')}>
                <GlossaryTooltip term='Habitat Unit (HU)'>HUs</GlossaryTooltip>{getSortIndicator('HUs')}
              </DataTable.ColumnHeader>
              {isImprovement && (
                <DataTable.ColumnHeader onClick={() => requestSort('HUGain')}>
                  <GlossaryTooltip term='Habitat Unit (HU)'>HU</GlossaryTooltip> <GlossaryTooltip term='HU Gain'>gain</GlossaryTooltip>{getSortIndicator('HUGain')}
                </DataTable.ColumnHeader>
              )}
              {isImprovement && (
                <DataTable.ColumnHeader onClick={() => requestSort('allocatedHUs')}>
                  <Tooltip text="Allocated HU gain: the number of Habitat Units of gain from this improved habitat that have been allocated to developments. Only the gain (the improved habitat's HUs minus the HUs of the baseline habitat it replaced) can be allocated, so this is the HU gain multiplied by the % Allocated.">Alloc. HU gain</Tooltip>{getSortIndicator('allocatedHUs')}
                </DataTable.ColumnHeader>
              )}
            </DataTable.Row>
          </DataTable.Header>
          <DataTable.Body>
            {habitats.map((habitat) => (
              <HabitatRow
                key={habitat.type}
                habitat={habitat}
                isImprovement={isImprovement}
                units={units}
                habitatType={habitatType}
                onHabitatToggle={onHabitatToggle ? () => onHabitatToggle(habitat) : null}
                isHabitatOpen={isHabitatOpen ? isHabitatOpen(habitat) : null}
                sites={habitat.sites?.map(s => {
                  return {
                    ...sites[s.r],
                    siteSize: s.ta,
                    createdHabitatSize: s.c || 0,
                    enhancedHabitatSize: s.e || 0,
                    allocatedHabitatArea: s.aa || 0
                  }
                }) ?? null}
              />
            ))}
          </DataTable.Body>
        </DataTable.Root>
      </TableContainer>
    </PrimaryCard>
  );
};
