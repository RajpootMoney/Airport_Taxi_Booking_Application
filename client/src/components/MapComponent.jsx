// import { useState } from 'react';
// import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
// import 'leaflet/dist/leaflet.css';

// const MapComponent = ({ pickup, setPickup, drop, setDrop }) => {
//   const [marker, setMarker] = useState(null);

//   const LocationMarker = () => {
//     useMapEvents({
//       click(e) {
//         const { lat, lng } = e.latlng;
//         setMarker([lat, lng]);

//         // If pickup is empty, set it first, else set drop
//         if (!pickup) setPickup({ lat, lng });
//         else setDrop({ lat, lng });
//       },
//     });

//     return marker ? <Marker position={marker} /> : null;
//   };

//   return (
//     <MapContainer
//       center={[28.6139, 77.209]}
//       zoom={12}
//       style={{ height: '300px', width: '100%' }}
//     >
//       <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
//       <LocationMarker />
//     </MapContainer>
//   );
// };

// export default MapComponent;

import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { useEffect } from 'react';

// Custom Marker Icons
const pickupIcon = new L.Icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/684/684908.png', // Red Marker
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40],
});

// Custom marker icon fix
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// AutoZoom Component
const AutoZoom = ({ pickup, drop }) => {
  const map = useMap();

  useEffect(() => {
    if (pickup && drop) {
      // Zoom to fit both markers
      const bounds = L.latLngBounds([pickup, drop]);
      map.flyToBounds(bounds, { padding: [50, 50] });
    } else if (pickup) {
      map.flyTo([pickup.lat, pickup.lng], 14); // Zoom on Pickup
    } else if (drop) {
      map.flyTo([drop.lat, drop.lng], 14); // Zoom on Drop
    }
  }, [pickup, drop, map]);

  return null;
};

const MapComponent = ({ pickup, drop }) => {
  return (
    <MapContainer
      center={[28.6139, 77.209]}
      zoom={12}
      style={{ height: '100%', width: '100%' }}
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <AutoZoom pickup={pickup} drop={drop} />

      {/* Pickup Marker */}
      {pickup && (
        <Marker position={[pickup.lat, pickup.lng]} icon={pickupIcon}>
          <Popup>{pickup.name || 'Pickup Location'}</Popup>
        </Marker>
      )}

      {/* Dropoff Marker */}
      {drop && (
        <Marker position={[drop.lat, drop.lng]}>
          <Popup>{drop.name || 'Dropoff Location'}</Popup>
        </Marker>
      )}
    </MapContainer>
  );
};

export default MapComponent;
