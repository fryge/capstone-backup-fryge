import * as L from 'leaflet';

declare module 'leaflet' {
  interface HeatLayerOptions {
    minOpacity?: number;
    maxZoom?: number;
    radius?: number;
    blur?: number;
    gradient?: {
      [key: number]: string;
    };
  }

  interface Map {
    _heat?: any;
  }


  namespace LatLng {
    type HeatLatLngTuple = [number, number, number];
    function heatLayer(latlngs: L.LatLngExpression[] | L.LatLngExpression[][] | HeatLatLngTuple[], options?: HeatLayerOptions): HeatLayer;
  }

  class HeatLayer extends L.Layer {
    constructor(latlngs: L.LatLngExpression[] | L.LatLngExpression[][] | LatLng.HeatLatLngTuple[], options?: HeatLayerOptions);
    addLatLng(latlng: L.LatLngExpression | LatLng.HeatLatLngTuple): this;
    setOptions(options: HeatLayerOptions): this;
    setLatLngs(latlngs: L.LatLngExpression[] | L.LatLngExpression[][] | LatLng.HeatLatLngTuple[]): this;
    redraw(): this;
  }

  namespace heatLayer {
    function addHeatLayer(latlngs: L.LatLngExpression[] | L.LatLngExpression[][] | LatLng.HeatLatLngTuple[], options?: HeatLayerOptions): HeatLayer;
  }

  function heatLayer(latlngs: L.LatLngExpression[] | L.LatLngExpression[][] | LatLng.HeatLatLngTuple[], options?: HeatLayerOptions): HeatLayer;
}