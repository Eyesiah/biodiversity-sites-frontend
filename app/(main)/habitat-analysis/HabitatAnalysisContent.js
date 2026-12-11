'use client'

import { useMemo } from 'react';
import { formatNumber } from '@/lib/format';
import { formatAreaWithTreeCount, formatTreeCountWithTooltipData } from '@/lib/tree-utils';
import { getSortProps } from '@/lib/hooks';
import Papa from 'papaparse';
import { triggerDownload } from '@/lib/utils';
import { DataTable } from '@/components/styles/DataTable';
import { TableContainer } from '@/components/styles/PrimaryCard';
import SearchableTableLayout from '@/components/ui/SearchableTableLayout';
import { FilteredBaselinePieChart } from '@/components/charts/FilteredHabitatPieChart'
import GlossaryTooltip from '@/components/ui/GlossaryTooltip';
import Tooltip from '@/components/ui/Tooltip';

// Helper function to format tree count with tooltip
const formatTreeCountWithTooltip = (area) => {
  const { display, tooltipText } = formatTreeCountWithTooltipData(area);
  return <Tooltip text={tooltipText}>{display}</Tooltip>;
};

const calculateTotals = (data, module) => {
  // Calculate totals for the specified module
  let totalBaseline = 0;
  let totalImprovement = 0;
  let totalAllocation = 0;
  let totalBaselineParcels = 0;
  let totalImprovementParcels = 0;
  let totalAllocationParcels = 0;
  let totalImprovementSites = 0;
  let totalCreated = 0;
  let totalEnhanced = 0;
  let totalCreatedSites = 0;

  const moduleData = module != null ? data.filter(h => h.module == module) : data;

  moduleData.forEach(h => {
    totalBaseline += h.baseline;
    totalImprovement += h.improvement;
    totalAllocation += h.allocation;
    totalBaselineParcels += h.baselineParcels;
    totalImprovementParcels += h.improvementParcels;
    totalAllocationParcels += h.allocationParcels;
    totalImprovementSites += h.improvementSites;
    totalCreated += h.created || 0;
    totalEnhanced += h.enhanced || 0;
    totalCreatedSites += h.createdSites || 0;
  });

  const totalImprovementAllocation = totalImprovement > 0 ? (totalAllocation / totalImprovement) * 100 : 0;

  return {
    totals: {
      totalBaseline,
      totalImprovement,
      totalAllocation,
      totalBaselineParcels,
      totalImprovementParcels,
      totalAllocationParcels,
      totalImprovementSites,
      totalCreated,
      totalEnhanced,
      totalCreatedSites,
      totalImprovementAllocation
    }
  };
}

const AnalysisTable = ({ data, module, requestSort, sortConfig }) => {

  // Determine unit based on module type
  const unit = module === 'areas' ? 'ha' : module === 'trees' ? '' : 'km';

  // Memoize all calculations to prevent unnecessary re-computation
  const { processedData, totals } = useMemo(() => {
    const { totals } = calculateTotals(data, module);
    const processedData = module != null ? data.filter(h => h.module == module) : data;
    return { processedData, totals };
  }, [data, module]);

  return (
    <TableContainer>
      <DataTable.Root>
        <DataTable.Header>
          <DataTable.Row>
            <DataTable.ColumnHeader colSpan="3" color="black" backgroundColor='bg' borderRight="4px solid #666">Intervention Groups</DataTable.ColumnHeader>
            <DataTable.ColumnHeader colSpan="3" color="black" backgroundColor='tableSection.baselineBg' borderRight="4px solid #666">Baseline</DataTable.ColumnHeader>
            <DataTable.ColumnHeader colSpan="7" color="black" backgroundColor='tableSection.improvementsBg' borderRight="4px solid #666">Improvements</DataTable.ColumnHeader>
            <DataTable.ColumnHeader colSpan="4" color="black" backgroundColor='tableSection.allocationsBg'>Allocations</DataTable.ColumnHeader>
          </DataTable.Row>
          <DataTable.Row>
            <DataTable.ColumnHeader onClick={() => requestSort('broadHabitat')} {...getSortProps('broadHabitat', sortConfig)} width="7rem" textAlign="center"><GlossaryTooltip term='Broad habitat'>Broad habitat</GlossaryTooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader onClick={() => requestSort('habitat')} {...getSortProps('habitat', sortConfig)} width="14rem"><GlossaryTooltip term='Habitat'>Habitat</GlossaryTooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader onClick={() => requestSort('distinctiveness')} {...getSortProps('distinctiveness', sortConfig)} textAlign="center" width="6rem" borderRight="4px solid #666"><GlossaryTooltip term='Distinctiveness'>Distinctiveness</GlossaryTooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader onClick={() => requestSort('baselineParcels')} {...getSortProps('baselineParcels', sortConfig)} textAlign="center" width="4.5rem"><GlossaryTooltip term='Parcel'># Parcels</GlossaryTooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader onClick={() => requestSort('baseline')} {...getSortProps('baseline', sortConfig)} width="6.5rem"><GlossaryTooltip term='Baseline size'>Baseline size</GlossaryTooltip>{unit && ` (${unit})`}</DataTable.ColumnHeader>
            <DataTable.ColumnHeader onClick={() => requestSort('baselineShare')} {...getSortProps('baselineShare', sortConfig)} width="5rem" borderRight="4px solid #666"><Tooltip text="The percentage share of the total baseline habitats.">% Baseline</Tooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader onClick={() => requestSort('improvementSites')} {...getSortProps('improvementSites', sortConfig)} textAlign="center" width="4rem"><GlossaryTooltip term='Improvement Sites'># Improvement sites</GlossaryTooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader onClick={() => requestSort('improvementParcels')} {...getSortProps('improvementParcels', sortConfig)} textAlign="center" width="4.5rem"><GlossaryTooltip term='Parcel'># Parcels</GlossaryTooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader onClick={() => requestSort('improvement')} {...getSortProps('improvement', sortConfig)} width="6.5rem"><GlossaryTooltip term='Improvement size'>Improvement size{unit && ` (${unit})`}</GlossaryTooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader onClick={() => requestSort('createdSites')} {...getSortProps('createdSites', sortConfig)} textAlign="center" width="4rem"><Tooltip text="The number of sites creating this habitat from scratch (as opposed to enhancing existing habitat).">#&nbsp;Creation sites</Tooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader onClick={() => requestSort('created')} {...getSortProps('created', sortConfig)} width="6rem"><Tooltip text="The part of the improvement size that is being newly created, where this habitat did not exist before.">Created{unit && ` (${unit})`}</Tooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader onClick={() => requestSort('enhanced')} {...getSortProps('enhanced', sortConfig)} width="6rem"><Tooltip text="The part of the improvement size that is being enhanced from existing baseline habitat. This includes habitat enhanced from a different, related habitat type (for example, other broadleaved woodland enhanced to Lowland mixed deciduous woodland), so it can exceed this habitat's baseline size.">Enhanced{unit && ` (${unit})`}</Tooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader onClick={() => requestSort('improvementShare')} {...getSortProps('improvementShare', sortConfig)} width="5rem" borderRight="4px solid #666"><Tooltip text="The percentage share of the total improved habitats.">% Improved</Tooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader onClick={() => requestSort('allocationParcels')} {...getSortProps('allocationParcels', sortConfig)} textAlign="center" width="4.5rem"><GlossaryTooltip term='Parcel'># Parcels</GlossaryTooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader onClick={() => requestSort('allocation')} {...getSortProps('allocation', sortConfig)} width="6.5rem"><GlossaryTooltip term='Allocations'>Allocations{unit && ` (${unit})`}</GlossaryTooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader onClick={() => requestSort('allocationShare')} {...getSortProps('allocationShare', sortConfig)} width="5rem"><Tooltip text="The percentage share of the total allocated habitat parcels.">% Allocated</Tooltip></DataTable.ColumnHeader>
            <DataTable.ColumnHeader onClick={() => requestSort('improvementAllocation')} {...getSortProps('improvementAllocation', sortConfig)} width="5.5rem"><Tooltip text="The percentage share allocated of this improved habitat.">% Improvement allocated</Tooltip></DataTable.ColumnHeader>
          </DataTable.Row>
        </DataTable.Header>
        <DataTable.Body>
          <DataTable.Row fontWeight='bold' backgroundColor='tableTotalsBg'>
            <DataTable.Cell colSpan="3" textAlign="right" borderRight="4px solid #666">Totals:</DataTable.Cell>
            <DataTable.CenteredNumericCell>{formatNumber(totals.totalBaselineParcels, 0)}</DataTable.CenteredNumericCell>
            <DataTable.NumericCell>
              {module === 'trees' ? formatTreeCountWithTooltip(totals.totalBaseline) : formatAreaWithTreeCount(totals.totalBaseline, module)}
            </DataTable.NumericCell>
            <DataTable.Cell borderRight="4px solid #666"></DataTable.Cell>
            <DataTable.CenteredNumericCell>{formatNumber(totals.totalImprovementSites, 0)}</DataTable.CenteredNumericCell>
            <DataTable.CenteredNumericCell>{formatNumber(totals.totalImprovementParcels, 0)}</DataTable.CenteredNumericCell>
            <DataTable.NumericCell>
              {module === 'trees' ? formatTreeCountWithTooltip(totals.totalImprovement) : formatAreaWithTreeCount(totals.totalImprovement, module)}
            </DataTable.NumericCell>
            <DataTable.CenteredNumericCell>{formatNumber(totals.totalCreatedSites, 0)}</DataTable.CenteredNumericCell>
            <DataTable.NumericCell>
              {module === 'trees' ? formatTreeCountWithTooltip(totals.totalCreated) : formatAreaWithTreeCount(totals.totalCreated, module)}
            </DataTable.NumericCell>
            <DataTable.NumericCell>
              {module === 'trees' ? formatTreeCountWithTooltip(totals.totalEnhanced) : formatAreaWithTreeCount(totals.totalEnhanced, module)}
            </DataTable.NumericCell>
            <DataTable.Cell borderRight="4px solid #666"></DataTable.Cell>
            <DataTable.CenteredNumericCell>{formatNumber(totals.totalAllocationParcels, 0)}</DataTable.CenteredNumericCell>
            <DataTable.NumericCell>
              {module === 'trees' ? formatTreeCountWithTooltip(totals.totalAllocation) : formatAreaWithTreeCount(totals.totalAllocation, module)}
            </DataTable.NumericCell>
            <DataTable.Cell></DataTable.Cell>
            <DataTable.NumericCell>{formatNumber(totals.totalImprovementAllocation, 2)}%</DataTable.NumericCell>
          </DataTable.Row>
          {processedData.map(row => (
            <DataTable.Row key={row.habitat}>
              <DataTable.Cell width="7rem" textAlign="center">{row.broadHabitat}</DataTable.Cell>
              <DataTable.Cell width="14rem">{row.habitat}</DataTable.Cell>
              <DataTable.Cell textAlign='center' borderRight="4px solid #666">{row.distinctiveness}</DataTable.Cell>
              <DataTable.CenteredNumericCell>{formatNumber(row.baselineParcels, 0)}</DataTable.CenteredNumericCell>
              <DataTable.NumericCell>
                {module === 'trees' ? formatTreeCountWithTooltip(row.baseline) : formatAreaWithTreeCount(row.baseline, module)}
              </DataTable.NumericCell>
              <DataTable.NumericCell borderRight="4px solid #666">{formatNumber(row.baselineShare, 2)}%</DataTable.NumericCell>
              <DataTable.Cell textAlign='center'>{row.improvementSites || 0}</DataTable.Cell>
              <DataTable.CenteredNumericCell>{formatNumber(row.improvementParcels, 0)}</DataTable.CenteredNumericCell>
              <DataTable.NumericCell>
                {module === 'trees' ? formatTreeCountWithTooltip(row.improvement) : formatAreaWithTreeCount(row.improvement, module)}
              </DataTable.NumericCell>
              <DataTable.CenteredNumericCell>{formatNumber(row.createdSites || 0, 0)}</DataTable.CenteredNumericCell>
              <DataTable.NumericCell>
                {module === 'trees' ? formatTreeCountWithTooltip(row.created) : formatAreaWithTreeCount(row.created, module)}
              </DataTable.NumericCell>
              <DataTable.NumericCell>
                {module === 'trees' ? formatTreeCountWithTooltip(row.enhanced) : formatAreaWithTreeCount(row.enhanced, module)}
              </DataTable.NumericCell>
              <DataTable.NumericCell borderRight="4px solid #666">{formatNumber(row.improvementShare, 2)}%</DataTable.NumericCell>
              <DataTable.CenteredNumericCell>{formatNumber(row.allocationParcels, 0)}</DataTable.CenteredNumericCell>
              <DataTable.NumericCell>
                {module === 'trees' ? formatTreeCountWithTooltip(row.allocation) : formatAreaWithTreeCount(row.allocation, module)}
              </DataTable.NumericCell>
              <DataTable.NumericCell>{formatNumber(row.allocationShare, 2)}%</DataTable.NumericCell>
              <DataTable.NumericCell>{formatNumber(row.improvementAllocation, 2)}%</DataTable.NumericCell>
            </DataTable.Row>
          ))}
        </DataTable.Body>
      </DataTable.Root>
    </TableContainer>
  );
}

export default function HabitatAnalysisContent({ habitats }) {

  const handleExport = (allData) => {

    // Data already has calculated percentages
    const csvData = allData.map(row => ({
      'Module': row.module,
      'Broad Habitat': row.broadHabitat,
      'Habitat': row.habitat,
      'Distinctiveness': row.distinctiveness,
      'Baseline Parcels': row.baselineParcels,
      'Baseline Size': row.baseline,
      'Baseline % Share': row.baselineShare,
      'Improvement Sites': row.improvementSites,
      'Improvement Parcels': row.improvementParcels,
      'Improvement Size': row.improvement,
      'Creation Sites': row.createdSites,
      'Created Size': row.created,
      'Enhanced Size': row.enhanced,
      'Improvement % Share': row.improvementShare,
      'Allocation Parcels': row.allocationParcels,
      'Allocation Size': row.allocation,
      'Allocation % Share': row.allocationShare,
      '% of Improvements Allocated': row.improvementAllocation,
    }));

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, 'bgs-habitat-analysis.csv');
  };


  const tabs = [
    {
      title: 'Area<br>Habitats List',
      content: ({ sortedItems, requestSort, sortConfig }) => (
        <AnalysisTable data={sortedItems} module="areas" requestSort={requestSort} sortConfig={sortConfig} />
      )
    },
    {
      title: 'Tree<br>Habitats List',
      content: ({ sortedItems, requestSort, sortConfig }) => (
        <AnalysisTable data={sortedItems} module="trees" requestSort={requestSort} sortConfig={sortConfig} />
      )
    },
    {
      title: 'Hedgerow<br>Habitats List',
      content: ({ sortedItems, requestSort, sortConfig }) => (
        <AnalysisTable data={sortedItems} module="hedgerows" requestSort={requestSort} sortConfig={sortConfig} />
      )
    },
    {
      title: 'Watercourse<br>Habitats List',
      content: ({ sortedItems, requestSort, sortConfig }) => (
        <AnalysisTable data={sortedItems} module="watercourses" requestSort={requestSort} sortConfig={sortConfig} />
      )
    },
    {
      title: 'Baseline Area<br>Habitats Chart',
      content: ({ sortedItems }) => <FilteredBaselinePieChart allHabitats={sortedItems} module='areas' name='Baseline Area' sizeParam='baseline' />
    },
    {
      title: 'Baseline Tree<br>Habitats Chart',
      content: ({ sortedItems }) => <FilteredBaselinePieChart allHabitats={sortedItems} module='trees' name='Baseline Trees' sizeParam='baseline' />
    },
    {
      title: 'Baseline Hedgerow<br>Habitats Chart',
      content: ({ sortedItems }) => <FilteredBaselinePieChart allHabitats={sortedItems} module='hedgerows' name='Baseline Hedgerow' sizeParam='baseline' />
    },
    {
      title: 'Baseline Watercourse<br>Habitats Chart',
      content: ({ sortedItems }) => <FilteredBaselinePieChart allHabitats={sortedItems} module='watercourses' name='Baseline Watercourse' sizeParam='baseline' />
    },
    {
      title: 'Improvement Area<br>Habitats Chart',
      content: ({ sortedItems }) => <FilteredBaselinePieChart allHabitats={sortedItems} module='areas' name='Area Improvement' sizeParam='improvement' />
    },
    {
      title: 'Improvement Tree<br>Habitats Chart',
      content: ({ sortedItems }) => <FilteredBaselinePieChart allHabitats={sortedItems} module='trees' name='Tree Improvement' sizeParam='improvement' />
    },
    {
      title: 'Improvement Hedgerow<br>Habitats Chart',
      content: ({ sortedItems }) => <FilteredBaselinePieChart allHabitats={sortedItems} module='hedgerows' name='Hedgerow Improvement' sizeParam='improvement' />
    },
    {
      title: 'Improvement Watercourse<br>Habitats Chart',
      content: ({ sortedItems }) => <FilteredBaselinePieChart allHabitats={sortedItems} module='watercourses' name='Watercourse Improvement' sizeParam='improvement' />
    }
  ];

  return (
    <SearchableTableLayout
      initialItems={habitats}
      initialSortConfig={{ key: 'habitat', direction: 'ascending' }}
      placeholder="Search by habitat, broad habitat or distinctiveness..."
      exportConfig={{ onExportCsv: handleExport }}
      tabs={tabs}
      filterPredicate={(item, term) => {
        const lowerTerm = term.toLowerCase();
        return item.habitat.toLowerCase().includes(lowerTerm) ||
          (item.broadHabitat && item.broadHabitat.toLowerCase().includes(lowerTerm)) ||
          (item.distinctiveness && item.distinctiveness.toLowerCase().includes(lowerTerm));
      }}
    />
  )

}
