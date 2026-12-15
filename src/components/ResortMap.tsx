import React, { useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin } from 'lucide-react';

interface ResortMapProps {
  hotelName: string;
  address: string;
  lat: number;
  lng: number;
  quotaExceeded?: boolean;
}

const ResortMarker: React.FC<{
  hotelName: string;
  address: string;
  lat: number;
  lng: number;
}> = ({ hotelName, address, lat, lng }) => {
  const [infoOpen, setInfoOpen] = useState(true);
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat, lng }}
        title={hotelName}
        onClick={() => setInfoOpen((prev) => !prev)}
      >
        <Pin background="#101B2D" borderColor="#C6A66B" glyphColor="#C6A66B" scale={1.15} />
      </AdvancedMarker>
      {infoOpen && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={260}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="p-1 text-[#101B2D]">
            <p className="font-semibold text-sm">{hotelName}</p>
            <p className="text-xs text-[#5C6470] mt-1">{address}</p>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

export const ResortMap: React.FC<ResortMapProps> = ({
  hotelName,
  address,
  lat,
  lng,
  quotaExceeded = false,
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${lat},${lng}`
  )}`;

  if (!apiKey || quotaExceeded) {
    return (
      <div className="h-[380px] w-full rounded-xl border border-[#101B2D]/10 dark:border-white/10 bg-[#EDE7DC] dark:bg-[#171A21] flex flex-col items-center justify-center p-8 text-center">
        <MapPin className="w-8 h-8 text-[#C6A66B] mb-3" />
        <h3 className="font-display text-2xl font-semibold mb-1">{hotelName}</h3>
        <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1] max-w-md mb-4">{address}</p>
        <p className="font-mono-tabular text-xs text-[#5C6470] dark:text-[#A0A6B1] mb-5">
          Coordinates: {lat.toFixed(4)}° N, {Math.abs(lng).toFixed(4)}° W
        </p>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-medium hover:opacity-90 transition-opacity"
        >
          <span>Open Coastal Route Directions</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div className="h-[380px] w-full rounded-xl overflow-hidden border border-[#101B2D]/10 dark:border-white/10">
      <APIProvider apiKey={apiKey} libraries={['marker']} language="en" region="US">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={{ lat, lng }}
          defaultZoom={12}
          gestureHandling="cooperative"
          disableDefaultUI={false}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          <ResortMarker hotelName={hotelName} address={address} lat={lat} lng={lng} />
        </GoogleMap>
      </APIProvider>
    </div>
  );
};
