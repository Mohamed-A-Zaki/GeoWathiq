import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import type { AssetMapPoint } from '@/features/assets'
import { L } from './leaflet'
import { createClusterIcon, createStatusMarkerIcon } from './markers'

export interface MarkerClusterLayerOptions {
  readonly assets: readonly AssetMapPoint[]
  /** Active locale code; a change rebuilds markers with localized labels. */
  readonly language: string
  readonly getMarkerLabel: (asset: AssetMapPoint) => string
  readonly getClusterLabel: (count: number) => string
  readonly onSelect: (assetId: string) => void
  /** Highlighted marker id; selection changes never rebuild the cluster group. */
  readonly selectedAssetId?: string | null
}

const SELECTED_MARKER_CLASS = 'geo-map-marker--selected'
const EXPANDED_CLUSTER_CLASS = 'geo-map-cluster--expanded'
/**
 * Readable zoom used when revealing a selected asset that is clustered or off
 * screen. Clusters are small at this level, so expanding the visible cluster
 * only spiderfies a handful of nearby markers; the map's own max zoom caps it.
 */
const REVEAL_ZOOM = 18

function setMarkerSelectedState(element: HTMLElement, selected: boolean): void {
  element.classList.toggle(SELECTED_MARKER_CLASS, selected)
  if (selected) {
    element.setAttribute('aria-current', 'true')
  } else {
    element.removeAttribute('aria-current')
  }
}

interface MarkerBinding {
  marker: L.Marker
  detachElement: () => void
  onClick: () => void
  onAdd: () => void
  onRemove: () => void
}

/**
 * React wrapper around `leaflet.markercluster` (How step 4). It owns one
 * cluster group per map/data/locale render, creates read-only status markers,
 * emits selection IDs through `onSelect`, and removes the previous group plus
 * every marker listener on data change or unmount.
 */
export function useMarkerClusterGroup({
  assets,
  language,
  getMarkerLabel,
  getClusterLabel,
  onSelect,
  selectedAssetId = null,
}: MarkerClusterLayerOptions): void {
  const map = useMap()
  const callbacksRef = useRef({
    getMarkerLabel,
    getClusterLabel,
    onSelect,
    selectedAssetId,
  })
  const markersByIdRef = useRef(new Map<string, L.Marker>())
  const groupRef = useRef<L.MarkerClusterGroup | null>(null)
  const focusedAssetIdRef = useRef<string | null>(null)

  // Reset the one-shot reveal guard only when the layer actually unmounts
  // (including the StrictMode dev remount), not when the cluster group is
  // rebuilt for a data refresh, so a refreshed feed never jumps back.
  useEffect(
    () => () => {
      focusedAssetIdRef.current = null
    },
    [],
  )

  useEffect(() => {
    callbacksRef.current = {
      getMarkerLabel,
      getClusterLabel,
      onSelect,
      selectedAssetId,
    }
  })

  useEffect(() => {
    const markersById = markersByIdRef.current
    const group = L.markerClusterGroup({
      // Deterministic, synchronous rendering keeps zoom expansion, cleanup,
      // and tests free of pending chunk/animation timers; Leaflet's own map
      // zoom animation still runs, and performance is measured in TASK-023.
      animate: false,
      chunkedLoading: false,
      iconCreateFunction: (cluster) => {
        const count = cluster.getChildCount()
        return createClusterIcon(
          count,
          callbacksRef.current.getClusterLabel(count),
        )
      },
    })

    const bindings: MarkerBinding[] = []
    const markers: L.Marker[] = []

    const handleSpiderfied = (event: L.MarkerClusterSpiderfyEvent) => {
      const element = event.cluster.getElement?.()
      element?.classList.add(EXPANDED_CLUSTER_CLASS)
      element?.setAttribute('aria-expanded', 'true')
    }
    const handleUnspiderfied = (event: L.MarkerClusterSpiderfyEvent) => {
      const element = event.cluster.getElement?.()
      element?.classList.remove(EXPANDED_CLUSTER_CLASS)
      element?.setAttribute('aria-expanded', 'false')
    }

    group.on('spiderfied', handleSpiderfied)
    group.on('unspiderfied', handleUnspiderfied)

    for (const asset of assets) {
      const label = callbacksRef.current.getMarkerLabel(asset)
      const marker = L.marker([asset.lat, asset.lng], {
        icon: createStatusMarkerIcon(asset.status, label),
        keyboard: true,
        title: label,
        alt: label,
        riseOnHover: true,
      })

      let attachedElement: HTMLElement | null = null

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          callbacksRef.current.onSelect(asset.id)
        }
      }

      const detachElement = () => {
        if (attachedElement) {
          attachedElement.removeEventListener('keydown', handleKeyDown)
          attachedElement = null
        }
      }

      const onAdd = () => {
        const element = marker.getElement()
        if (!element) {
          return
        }

        detachElement()
        attachedElement = element
        element.setAttribute('aria-label', label)
        element.setAttribute('title', label)
        element.addEventListener('keydown', handleKeyDown)
        setMarkerSelectedState(
          element,
          callbacksRef.current.selectedAssetId === asset.id,
        )
      }

      const onClick = () => {
        callbacksRef.current.onSelect(asset.id)
      }

      marker.on('add', onAdd)
      marker.on('remove', detachElement)
      marker.on('click', onClick)

      bindings.push({
        marker,
        detachElement,
        onClick,
        onAdd,
        onRemove: detachElement,
      })
      markers.push(marker)
      markersById.set(asset.id, marker)
    }

    group.addLayers(markers)
    group.addTo(map)
    groupRef.current = group

    return () => {
      for (const binding of bindings) {
        binding.detachElement()
        binding.marker.off('add', binding.onAdd)
        binding.marker.off('remove', binding.onRemove)
        binding.marker.off('click', binding.onClick)
      }

      markersById.clear()
      if (groupRef.current === group) {
        groupRef.current = null
      }
      group.off('spiderfied', handleSpiderfied)
      group.off('unspiderfied', handleUnspiderfied)

      if (map.hasLayer(group)) {
        map.removeLayer(group)
      }

      group.clearLayers()
      group.off()
    }
  }, [assets, language, map])

  // Selection only toggles marker classes and never rebuilds the cluster group.
  useEffect(() => {
    const selectedId = selectedAssetId
    const markersById = markersByIdRef.current

    for (const [assetId, marker] of markersById) {
      const element = marker.getElement()
      if (element) {
        setMarkerSelectedState(element, selectedId === assetId)
      }
    }

    if (!selectedId) {
      focusedAssetIdRef.current = null
      return
    }

    const marker = markersById.get(selectedId)
    const group = groupRef.current

    if (!marker || !group) {
      if (focusedAssetIdRef.current !== selectedId) {
        focusedAssetIdRef.current = null
      }
      return
    }

    if (focusedAssetIdRef.current === selectedId) {
      return
    }

    // One-shot reveal per selected id: only move the map when the selected
    // marker is hidden in a cluster or outside the viewport. A marker that is
    // already visible (for example the marker the user just clicked) only
    // toggles its selected state.
    focusedAssetIdRef.current = selectedId

    const finishReveal = () => {
      if (callbacksRef.current.selectedAssetId !== selectedId) {
        return
      }
      const element = marker.getElement()
      if (element) {
        setMarkerSelectedState(element, true)
      }
    }

    const latLng = marker.getLatLng()
    if (marker.getElement() && map.getBounds().contains(latLng)) {
      finishReveal()
      return
    }

    const maxZoom = map.getMaxZoom()
    const currentZoom = Math.round(map.getZoom())
    const targetZoom = Number.isFinite(maxZoom)
      ? Math.min(maxZoom, Math.max(currentZoom, REVEAL_ZOOM))
      : Math.max(currentZoom, REVEAL_ZOOM)

    map.setView(latLng, targetZoom, { animate: false })

    // At the readable zoom the marker is either rendered directly or still
    // inside the cluster currently shown for its position; spiderfy that
    // visible cluster so the selected marker is expanded into view.
    const visibleParent = group.getVisibleParent(marker)
    if (visibleParent && visibleParent !== marker) {
      ;(visibleParent as L.MarkerCluster).spiderfy()
    }
    finishReveal()
  }, [selectedAssetId, assets, language, map])
}
