'use client'

import { useRef, useEffect, useCallback } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { Database } from '@/lib/supabase/types'

type WaypointRow = Database['public']['Tables']['waypoints']['Row']

interface Props {
  waypoints: WaypointRow[]
  /** If true, renders a full-screen interactive map; otherwise a compact preview */
  fullscreen?: boolean
  /** Called when user clicks a marker (full map mode) */
  onMarkerClick?: (waypointId: string) => void
}

export default function MapView({ waypoints, fullscreen = false, onMarkerClick }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)

  const fitBounds = useCallback((map: mapboxgl.Map, wps: WaypointRow[]) => {
    if (wps.length === 0) return
    if (wps.length === 1) {
      map.setCenter([wps[0].lng, wps[0].lat])
      map.setZoom(12)
      return
    }
    const bounds = new mapboxgl.LngLatBounds()
    wps.forEach(w => bounds.extend([w.lng, w.lat]))
    map.fitBounds(bounds, { padding: fullscreen ? 80 : 40, maxZoom: 14 })
  }, [fullscreen])

  useEffect(() => {
    if (!containerRef.current) return

    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/outdoors-v12',
      center: waypoints.length > 0
        ? [waypoints[0].lng, waypoints[0].lat]
        : [0, 20],
      zoom: 4,
      interactive: fullscreen,
    })

    mapRef.current = map

    map.on('load', () => {
      if (waypoints.length < 2) {
        fitBounds(map, waypoints)
        addMarkersAndRoute(map)
        return
      }

      // Route line
      map.addSource('route', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: waypoints.map(w => [w.lng, w.lat]),
          },
        },
      })
      map.addLayer({
        id: 'route',
        type: 'line',
        source: 'route',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': '#3b82f6', 'line-width': 3, 'line-opacity': 0.8 },
      })

      addMarkersAndRoute(map)
      fitBounds(map, waypoints)
    })

    function addMarkersAndRoute(map: mapboxgl.Map) {
      waypoints.forEach((wp, index) => {
        const el = document.createElement('div')
        el.className = 'waypoint-marker'
        el.style.cssText = `
          width: 28px; height: 28px;
          background: #2563eb;
          border: 3px solid white;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          color: white; font-size: 11px; font-weight: bold;
          box-shadow: 0 2px 6px rgba(0,0,0,0.3);
          cursor: ${fullscreen ? 'pointer' : 'default'};
        `
        el.textContent = String(index + 1)

        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat([wp.lng, wp.lat])

        if (fullscreen) {
          marker.setPopup(
            new mapboxgl.Popup({ offset: 20 }).setHTML(
              `<strong style="font-size:13px">${wp.title}</strong>${wp.description ? `<p style="margin:4px 0 0;font-size:12px;color:#555">${wp.description}</p>` : ''}`
            )
          )
          if (onMarkerClick) {
            el.addEventListener('click', () => onMarkerClick(wp.id))
          }
        }

        marker.addTo(map)
      })
    }

    return () => map.remove()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const height = fullscreen ? '100%' : '240px'

  return <div ref={containerRef} style={{ width: '100%', height }} />
}
