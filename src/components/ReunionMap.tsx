import React, { useMemo } from 'react';
import * as d3 from 'd3';
import { motion } from 'motion/react';
import { MapPin } from 'lucide-react';

interface City {
  name: string;
  lat: number;
  lng: number;
}

const CITIES: City[] = [
  { name: "Saint-Denis", lat: -20.8823, lng: 55.4507 },
  { name: "Saint-Paul", lat: -21.0092, lng: 55.2707 },
  { name: "Saint-Pierre", lat: -21.3392, lng: 55.4781 },
  { name: "Le Tampon", lat: -21.2775, lng: 55.5181 },
  { name: "Saint-André", lat: -20.9606, lng: 55.6506 },
  { name: "Saint-Louis", lat: -21.2869, lng: 55.4108 },
  { name: "Le Port", lat: -20.9389, lng: 55.2931 },
  { name: "Saint-Benoît", lat: -21.0333, lng: 55.7167 },
  { name: "Saint-Joseph", lat: -21.3783, lng: 55.6194 },
  { name: "Sainte-Marie", lat: -20.8972, lng: 55.5514 },
  { name: "Saint-Leu", lat: -21.1653, lng: 55.2864 },
  { name: "La Possession", lat: -20.9267, lng: 55.3333 },
  { name: "Sainte-Suzanne", lat: -20.9061, lng: 55.6089 },
  { name: "L'Étang-Salé", lat: -21.2667, lng: 55.3667 },
  { name: "Petite-Île", lat: -21.3500, lng: 55.5667 },
  { name: "Bras-Panon", lat: -20.9989, lng: 55.6764 },
  { name: "Les Avirons", lat: -21.2419, lng: 55.3331 },
  { name: "Salazie", lat: -21.0275, lng: 55.5389 },
  { name: "Les Trois-Bassins", lat: -21.1061, lng: 55.2958 },
  { name: "Sainte-Rose", lat: -21.1267, lng: 55.7922 },
  { name: "Entre-Deux", lat: -21.2486, lng: 55.4706 },
  { name: "Cilaos", lat: -21.1353, lng: 55.4714 },
  { name: "Saint-Philippe", lat: -21.3583, lng: 55.7678 },
  { name: "La Plaine-des-Palmistes", lat: -21.1353, lng: 55.6264 }
];

// Simplified GeoJSON for La Réunion
const REUNION_GEOJSON: any = {
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "properties": { "name": "La Réunion" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[
          [55.45, -20.85], [55.55, -20.88], [55.65, -20.92], [55.75, -21.00], [55.82, -21.10],
          [55.85, -21.20], [55.80, -21.30], [55.70, -21.38], [55.60, -21.42], [55.50, -21.40],
          [55.40, -21.35], [55.30, -21.25], [55.25, -21.15], [55.22, -21.05], [55.25, -20.95],
          [55.35, -20.88], [55.45, -20.85]
        ]]
      }
    }
  ]
};

interface ReunionMapProps {
  houses: { location: string }[];
  onCityClick: (city: string) => void;
  selectedCity: string | null;
}

export default function ReunionMap({ houses, onCityClick, selectedCity }: ReunionMapProps) {
  const width = 400;
  const height = 400;

  const projection = d3.geoMercator()
    .center([55.53, -21.12]) // Center of La Réunion
    .scale(18000)
    .translate([width / 2, height / 2]);

  const pathGenerator = d3.geoPath().projection(projection);

  const cityCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    houses.forEach(house => {
      if (house.location) {
        const city = house.location.trim();
        counts[city] = (counts[city] || 0) + 1;
      }
    });
    return counts;
  }, [houses]);

  const markers = useMemo(() => {
    return CITIES.map(city => {
      const count = cityCounts[city.name] || 0;
      if (count === 0) return null;

      const coords = projection([city.lng, city.lat]);
      if (!coords) return null;

      return {
        ...city,
        x: coords[0],
        y: coords[1],
        count
      };
    }).filter(Boolean);
  }, [cityCounts, projection]);

  return (
    <div className="bg-white rounded-[40px] border border-[#1a1a1a]/5 p-8 shadow-sm overflow-hidden relative">
      <div className="flex items-center justify-between mb-6">
        <div className="space-y-1">
          <h3 className="text-xl font-serif font-light">Interactive Map</h3>
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#5A5A40]/60">Explore rentals across La Réunion</p>
        </div>
        {selectedCity && (
          <button 
            onClick={() => onCityClick('')}
            className="text-[9px] font-black uppercase tracking-widest text-[#5A5A40] hover:text-[#1a1a1a] transition-colors"
          >
            Clear Filter
          </button>
        )}
      </div>

      <div className="flex justify-center">
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="max-w-full h-auto">
          <path
            d={pathGenerator(REUNION_GEOJSON) || ''}
            fill="#f5f5f0"
            stroke="#5A5A40"
            strokeWidth="1"
            strokeOpacity="0.2"
          />
          
          {markers.map((marker: any) => (
            <g 
              key={marker.name} 
              className="cursor-pointer"
              onClick={() => onCityClick(marker.name)}
            >
              <motion.circle
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                whileHover={{ scale: 1.2 }}
                cx={marker.x}
                cy={marker.y}
                r={6 + Math.min(marker.count * 2, 10)}
                fill={selectedCity === marker.name ? "#1a1a1a" : "#5A5A40"}
                fillOpacity={selectedCity === marker.name ? 1 : 0.8}
                className="transition-colors"
              />
              <text
                x={marker.x}
                y={marker.y - (12 + Math.min(marker.count * 2, 10))}
                textAnchor="middle"
                className="text-[10px] font-bold uppercase tracking-tighter fill-[#1a1a1a]"
                style={{ pointerEvents: 'none' }}
              >
                {marker.name} ({marker.count})
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="absolute bottom-8 right-8 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#5A5A40] opacity-80" />
          <span className="text-[9px] font-bold uppercase tracking-widest text-[#5A5A40]/60">Rental Location</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#1a1a1a]" />
          <span className="text-[9px] font-bold uppercase tracking-widest text-[#5A5A40]/60">Selected City</span>
        </div>
      </div>
    </div>
  );
}
