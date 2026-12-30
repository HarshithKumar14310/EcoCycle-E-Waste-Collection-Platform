import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

function createAnimatedMarkerIcon(isSelected) {
  return L.divIcon({
    className: 'ecocycle-custom-marker',
    html: `
      <div style="position:relative; width:28px; height:28px; display:flex; align-items:center; justify-content:center;">
        ${
          isSelected
            ? '<span class="animate-pulse-ring" style="position:absolute; inset:-6px; border-radius:9999px; border:2px solid #B6F36B; background:rgba(182,243,107,0.22);"></span>'
            : '<span class="animate-pulse-ring" style="position:absolute; inset:-2px; border-radius:9999px; border:1.5px solid #16A34A; background:rgba(22,163,74,0.12);"></span>'
        }
        <span style="
          position:relative;
          width:${isSelected ? '18px' : '14px'};
          height:${isSelected ? '18px' : '14px'};
          border-radius:9999px;
          background:${isSelected ? '#B6F36B' : '#16A34A'};
          border:2.5px solid #07130E;
          box-shadow:0 2px 8px rgba(0,0,0,0.35);
          transition: all 0.2s ease;
        "></span>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export default function RecyclerMap({
  recyclers = [],
  selectedRecyclerId = null,
  onSelectRecycler,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = L.map(mapContainerRef.current, {
        center: [16.5, 76.5],
        zoom: 5,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(mapInstanceRef.current);

      markersLayerRef.current = L.layerGroup().addTo(mapInstanceRef.current);
    }

    const map = mapInstanceRef.current;
    const layerGroup = markersLayerRef.current;
    layerGroup.clearLayers();

    const bounds = [];

    recyclers.forEach((rec) => {
      const lat = rec.latitude !== null && rec.latitude !== undefined ? Number(rec.latitude) : null;
      const lng = rec.longitude !== null && rec.longitude !== undefined ? Number(rec.longitude) : null;
      if (lat === null || lng === null || Number.isNaN(lat) || Number.isNaN(lng)) return;

      const isSelected = String(rec.id) === String(selectedRecyclerId);
      bounds.push([lat, lng]);

      const marker = L.marker([lat, lng], {
        icon: createAnimatedMarkerIcon(isSelected),
        zIndexOffset: isSelected ? 1000 : 0,
      }).addTo(layerGroup);

      const cats = (rec.accepted_categories || []).map((c) => c.name).join(', ') || 'All e-waste';
      marker.bindTooltip(
        `<div style="font-family:Manrope,sans-serif;font-size:12px;"><strong>${rec.organization_name}</strong><br/>${rec.city} (${rec.pincode}) • ${cats}</div>`,
        { direction: 'top', offset: [0, -10] }
      );

      marker.on('click', () => {
        onSelectRecycler?.(rec);
      });

      L.circle([lat, lng], {
        color: isSelected ? '#B6F36B' : '#16A34A',
        fillColor: isSelected ? '#B6F36B' : '#16A34A',
        fillOpacity: isSelected ? 0.16 : 0.08,
        weight: isSelected ? 2 : 1,
        radius: (Number(rec.service_radius_km) || 20) * 1000,
      }).addTo(layerGroup);
    });

    const selectedRec = recyclers.find((r) => String(r.id) === String(selectedRecyclerId));
    if (
      selectedRec &&
      selectedRec.latitude !== null &&
      selectedRec.longitude !== null &&
      !Number.isNaN(Number(selectedRec.latitude)) &&
      !Number.isNaN(Number(selectedRec.longitude))
    ) {
      map.flyTo([Number(selectedRec.latitude), Number(selectedRec.longitude)], 11, {
        duration: 0.85,
      });
    } else if (bounds.length === 1) {
      map.flyTo(bounds[0], 11, { duration: 0.7 });
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [45, 45] });
    }
  }, [recyclers, selectedRecyclerId]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 bg-[#07130E] px-4 py-2.5 text-xs text-[#F1F5EB]">
        <span className="flex items-center gap-2 font-medium">
          <span className="h-2 w-2 rounded-full bg-[#B6F36B] animate-pulse" />
          Live OpenStreetMap — Click any marker or card to inspect
        </span>
        <span className="font-semibold text-[#B6F36B]">
          {recyclers.length} approved partner(s)
        </span>
      </div>
      <div ref={mapContainerRef} className="h-[420px] w-full z-0" />
    </div>
  );
}
