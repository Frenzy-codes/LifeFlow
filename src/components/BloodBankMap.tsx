import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle } from "lucide-react";

// Fix default marker icon shadow issues
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Custom HTML Div Icon matching the red blood theme of LifeFlow
const bloodMarkerIcon = L.divIcon({
  html: `
    <div class="relative flex items-center justify-center w-9 h-9 rounded-full bg-red-50 border-2 border-blood shadow-lg transform -translate-y-1/2 transition-transform duration-200 hover:scale-110">
      <div class="absolute -bottom-1 w-2 h-2 bg-blood rotate-45"></div>
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="#dc2626" stroke="#b91c1c" stroke-width="2">
        <path d="M12 22a7 7 0 0 0 7-7c0-4.3-7-11-7-11S5 10.7 5 15a7 7 0 0 0 7 7z"/>
      </svg>
    </div>
  `,
  className: "custom-blood-marker-container",
  iconSize: [36, 36],
  iconAnchor: [18, 36],
  popupAnchor: [0, -36]
});

interface CampLocation {
  id: string;
  name: string;
  organizer: string;
  date: string;
  start_time: string;
  end_time: string;
  location: string;
  contact_number: string;
  description: string;
  latitude: number;
  longitude: number;
}

// Local cache for geocoded locations
const geocodeCache: Record<string, [number, number]> = {};

const geocodeLocation = async (locationText: string): Promise<[number, number]> => {
  if (geocodeCache[locationText]) {
    return geocodeCache[locationText];
  }

  const lower = locationText.toLowerCase();
  
  // Local overrides for pre-existing or mock locations
  if (lower.includes("sahyadri") || lower.includes("karve") || (lower.includes("deccan") && lower.includes("pune"))) {
    return [18.5204, 73.8567]; // Sahyadri Pune
  }
  if (lower.includes("jankalyan") || lower.includes("camp") || (lower.includes("mg road") && lower.includes("pune"))) {
    return [18.5138, 73.8750]; // Jankalyan Pune
  }
  if (lower.includes("aiims") || lower.includes("delhi") || lower.includes("saket")) {
    return [28.5355, 77.2100]; // Delhi
  }
  if (lower.includes("apollo") || lower.includes("hyderabad") || lower.includes("jubilee")) {
    return [17.4256, 78.4535]; // Hyderabad
  }
  if (lower.includes("tata") || lower.includes("parel") || lower.includes("mumbai")) {
    return [18.9987, 72.8282]; // Mumbai
  }
  if (lower.includes("fortis") || lower.includes("bengaluru") || lower.includes("bangalore") || lower.includes("bannerghatta")) {
    return [12.8988, 77.5990]; // Bengaluru
  }

  try {
    // Dynamic OSM Nominatim search API
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationText)}&limit=1`);
    if (res.ok) {
      const data = await res.json();
      if (data && data.length > 0) {
        const coords: [number, number] = [parseFloat(data[0].lat), parseFloat(data[0].lon)];
        geocodeCache[locationText] = coords;
        return coords;
      }
    }
  } catch (e) {
    console.error("Geocoding failed for: ", locationText, e);
  }

  // Fallback coords: Pune, Maharashtra center + small jitter based on text length to avoid exact stack overlay
  const jitterLat = (locationText.length % 7) * 0.003 - 0.01;
  const jitterLng = (locationText.length % 5) * 0.003 - 0.007;
  return [18.5204 + jitterLat, 73.8567 + jitterLng];
};

// Component to dynamically re-center map when props change
const MapRecenter = ({ center, zoom }: { center: [number, number]; zoom: number }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
};

interface BloodBankMapProps {
  center?: { lat: number; lng: number };
  zoom?: number;
  height?: string;
  onMarkerClick?: (marker: CampLocation) => void;
}

export const BloodBankMap = ({
  center = { lat: 18.5204, lng: 73.8567 }, // Pune default
  zoom = 12,
  height = "400px"
}: BloodBankMapProps) => {
  const [mapCenter, setMapCenter] = useState<[number, number]>([center.lat, center.lng]);
  const [campsWithCoords, setCampsWithCoords] = useState<CampLocation[]>([]);
  const [geocoding, setGeocoding] = useState(false);

  // Sync center prop with internal map state
  useEffect(() => {
    setMapCenter([center.lat, center.lng]);
  }, [center.lat, center.lng]);

  // Fetch approved/public camps from Supabase and merge with localStorage
  const { data: camps, isLoading, isError } = useQuery({
    queryKey: ["blood_donation_camps"],
    queryFn: async () => {
      let dbCamps: Record<string, unknown>[] = [];
      try {
        const { data, error } = await supabase
          .from("blood_donation_camps")
          .select("*");
        
        if (error) throw error;
        dbCamps = (data as Record<string, unknown>[]) || [];
      } catch (err) {
        console.warn("Failed to fetch camps from Supabase, using local fallback", err);
      }

      // Merge with localStorage camps
      const localCampsRaw = localStorage.getItem("hosted_camps");
      let localCamps: Record<string, unknown>[] = [];
      if (localCampsRaw) {
        try {
          const parsed = JSON.parse(localCampsRaw);
          if (Array.isArray(parsed)) {
            localCamps = parsed;
          }
        } catch (e) {
          console.error("Error parsing local camps:", e);
        }
      }

      const merged = [...dbCamps];
      if (Array.isArray(localCamps)) {
        localCamps.forEach((lc) => {
          if (lc && !merged.some((sc) => sc.id === lc.id)) {
            merged.push(lc);
          }
        });
      }

      return merged;
    }
  });

  // Geocode camp addresses asynchronously
  useEffect(() => {
    const processCamps = async () => {
      if (!camps || camps.length === 0) {
        // Mock fallback if db is empty
        const mockCamps = [
          {
            id: "mock-1",
            name: "Sahyadri Blood Donation Camp",
            organizer: "Sahyadri Hospital",
            date: "2026-06-15",
            start_time: "09:00",
            end_time: "17:00",
            location: "Karve Road, Deccan Gymkhana, Pune, Maharashtra",
            contact_number: "9876543210",
            description: "Annual community blood drive.",
            latitude: 18.5204,
            longitude: 73.8567
          },
          {
            id: "mock-2",
            name: "Jankalyan Blood Camp",
            organizer: "Jankalyan Trust",
            date: "2026-06-20",
            start_time: "10:00",
            end_time: "16:00",
            location: "MG Road, Camp Area, Pune, Maharashtra",
            contact_number: "9876543211",
            description: "Emergency donation drives.",
            latitude: 18.5138,
            longitude: 73.8750
          }
        ];
        setCampsWithCoords(mockCamps);
        return;
      }

      setGeocoding(true);
      const processed: CampLocation[] = [];
      for (const camp of camps) {
        const coords = await geocodeLocation(camp.location);
        processed.push({
          id: camp.id,
          name: camp.name,
          organizer: camp.organizer,
          date: camp.date,
          start_time: camp.start_time,
          end_time: camp.end_time,
          location: camp.location,
          contact_number: camp.contact_number,
          description: camp.description || "",
          latitude: coords[0],
          longitude: coords[1]
        });
      }
      setCampsWithCoords(processed);
      setGeocoding(false);
    };

    processCamps();
  }, [camps]);

  if (isLoading || geocoding) {
    return (
      <div style={{ height }} className="w-full bg-gray-50 flex items-center justify-center border rounded-lg">
        <div className="text-center space-y-3">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blood mx-auto"></div>
          <p className="text-sm text-gray-500 font-medium">Plotting camps on OpenStreetMap...</p>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div style={{ height }} className="w-full bg-red-50 flex items-center justify-center border border-red-200 rounded-lg p-6">
        <div className="text-center text-red-800 space-y-2">
          <AlertCircle className="h-10 w-10 text-red-500 mx-auto" />
          <h3 className="font-semibold text-lg">Failed to Load Map</h3>
          <p className="text-sm text-red-600 max-w-sm">We couldn't fetch the donation camps. Check your connection.</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ height }} className="w-full rounded-lg overflow-hidden shadow-inner border border-gray-200 relative z-10">
      <MapContainer 
        center={mapCenter} 
        zoom={zoom} 
        scrollWheelZoom={true}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapRecenter center={mapCenter} zoom={zoom} />
        {campsWithCoords.map((camp) => (
          <Marker 
            key={camp.id} 
            position={[camp.latitude, camp.longitude]} 
            icon={bloodMarkerIcon}
          >
            <Popup className="custom-blood-popup">
              <div className="p-1 space-y-1.5 min-w-[200px] text-gray-800">
                <h3 className="font-bold text-red-800 text-sm border-b pb-1">{camp.name}</h3>
                <div className="text-xs space-y-1">
                  <p><strong>Organizer:</strong> {camp.organizer}</p>
                  <p><strong>Location:</strong> {camp.location}</p>
                  <p><strong>Date:</strong> {camp.date} ({camp.start_time} - {camp.end_time})</p>
                  <p><strong>Contact:</strong> <a href={`tel:${camp.contact_number}`} className="text-blood underline font-semibold">{camp.contact_number}</a></p>
                  {camp.description && <p className="italic text-gray-500 mt-1">"{camp.description}"</p>}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};

export default BloodBankMap;
