import { Marker, Popup, MapContainer, TileLayer, LayersControl, ScaleControl, LayerGroup } from 'react-leaflet';
import Link from 'next/link';
import 'leaflet/dist/leaflet.css';
import { formatNumber } from '@/lib/format';
import { lsoaStyle, lnrsStyle, ncaStyle, lpaStyle } from '@/components/map/MapStyles'
import L from 'leaflet';
import React from 'react';

const defaultSiteIcon = new L.Icon({
  iconUrl: '/icons/greenMarker.svg',
  iconRetinaUrl: '/icons/greenMarker.svg',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const highlightedSiteIcon = new L.Icon({
  iconUrl: '/icons/blueMarker.svg',
  iconRetinaUrl: '/icons/blueMarker.svg',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Creates a teardrop pin marker icon (matching the size/silhouette of /icons/greenMarker.svg and
// /icons/blueMarker.svg) filled with an arbitrary colour, for use where marker colour needs to
// vary dynamically (e.g. per feature type).
export const createPinIcon = (color, { size = 25 } = {}) => {
  const height = size * (41 / 25);
  return new L.DivIcon({
    html: `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 25 41" width="${size}" height="${height}">
        <path d="M12.5 0C5.6 0 0 5.6 0 12.5c0 8.5 12.5 28.5 12.5 28.5S25 21 25 12.5C25 5.6 19.4 0 12.5 0z" fill="${color}" stroke="#000" stroke-width="1"/>
        <circle cx="12.5" cy="12.5" r="5" fill="#fff" fill-opacity="0.7"/>
      </svg>
    `,
    className: '',
    iconSize: [size, height],
    iconAnchor: [size * 0.48, height],
    popupAnchor: [size * 0.04, -height * 0.83],
  });
};

export async function getPolys(geoJsonUrl, queryField, value) {
  // The ArcGIS LPA boundary service stores "King's Lynn and West Norfolk" with the apostrophe
  // replaced by a literal zero ("King0s"); we display the fixed name (see fixLpaApostrophe in
  // lib/format.js), so reverse it when querying that service by name.
  if (queryField === 'LPA23NM') {
    value = value.replace(/King's/g, 'King0s');
  }
  const encodedValue = encodeURIComponent(value.replace(/'/g, "''"));
  const url = `${geoJsonUrl}?where=${queryField}='${encodedValue}'&outFields=*&returnGeometry=true&f=geojson`;
  const res = await fetch(url, { next: { revalidate: 21600 } })
  return await res.json();
}

const historicalLayers = {
  "Satellite": "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  "2022": "https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/26120/{z}/{y}/{x}",
  "2019": "https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/11351/{z}/{y}/{x}",
  "2014": "https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/10/{z}/{y}/{x}",
};

export const BaseMap = ({ children, defaultBaseLayer, ...props }) => {
  return (
    <MapContainer center={[52.9522, -2.0153]} zoom={6.75} zoomSnap={0.05} {...props}>
      <LayersControl position="topright">
        <LayersControl.BaseLayer checked={defaultBaseLayer === 'OpenStreetMap' || !defaultBaseLayer} name="OpenStreetMap">
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
        </LayersControl.BaseLayer>
        {Object.entries(historicalLayers).map(([layerName, layerURL])=> (
          <LayersControl.BaseLayer key={layerName} checked={defaultBaseLayer === layerName} name={layerName}>
            <LayerGroup>
              <TileLayer
                url={layerURL}
                attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
              />
              <TileLayer
                url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
                attribution=""
              />
            </LayerGroup>
          </LayersControl.BaseLayer>
        ))}
      </LayersControl>
      <ScaleControl position="topleft" imperial={false} />
      {children}
    </MapContainer>
  );
};

const ColorKey = ({ color }) => {
  return (
    <span style={{
      display: 'inline-block',
      width: '12px',
      height: '12px',
      marginLeft: '5px',
      backgroundColor: color,
      border: '1px solid #555'
    }}>
    </span>
  )
}

export const SiteMapMarker = React.memo(({ site, withColorKeys = false, isHovered = false, handlePopupClose = null, markerRefs, onSiteSelect = null }) => {
  const imdDecile = site.imdDecile ?? site.lsoa?.IMDDecile;
  return (
    <Marker
      key={site.referenceNumber}
      position={site.position}
      icon={isHovered ? highlightedSiteIcon : defaultSiteIcon}
      zIndexOffset={isHovered ? 1000 : 0}
      ref={el => { if (markerRefs) markerRefs.current[site.referenceNumber] = el }}
      eventHandlers={{
        click: () => { if (onSiteSelect) onSiteSelect(site) },
        popupclose: () => { if (handlePopupClose) handlePopupClose(site) },
      }}
      autoPan={false}
    >
      <Popup autoPan={false}>
        <h2><Link href={`/sites/${site.referenceNumber}`}>{site.referenceNumber}</Link></h2>
        {site.name && <><b>{site.name}</b><br /></>}
        <b>Responsible Body:</b> {site.responsibleBody}<br />
        <b>LPA:</b> {site.lpaName || 'N/A'}
        {withColorKeys && site.lpaName && site.lpaName != 'N/A' && <ColorKey color={lpaStyle.color} />}
        <br />
        <b>NCA:</b> {site.ncaName || 'N/A'}
        {withColorKeys && site.ncaName && site.ncaName != 'N/A' && <ColorKey color={ncaStyle.color} />}
        <br />
        <b>LNRS:</b> {site.lnrsName || 'N/A'}
        {withColorKeys && site.lnrsName && site.lnrsName != 'N/A' && <ColorKey color={lnrsStyle.color} />}
        <br />
        <b>LSOA IMD Decile:</b> {imdDecile || 'N/A'}
        {withColorKeys && imdDecile && imdDecile != 'N/A' && <ColorKey color={lsoaStyle.color} />}
        <br />
        <b>Allocations:</b> {site.allocationsCount}<br />
        <b>Total Size:</b> {formatNumber(site.siteSize)} ha<br />
        <br />
      </Popup>
    </Marker>
  );
});

SiteMapMarker.displayName = 'SiteMapMarker';
