import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const RouteHeatmap = () => {
  const position: [number, number] = [14.5995, 120.9842]; // Metro Manila coordinates

  return (
    <MapContainer center={position} zoom={13} style={{ height: '100%', width: '100%' }}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <CircleMarker center={position} radius={10} color="red">
        <Popup>
          A sample marker in Metro Manila.
        </Popup>
      </CircleMarker>
    </MapContainer>
  );
};

export default RouteHeatmap;
