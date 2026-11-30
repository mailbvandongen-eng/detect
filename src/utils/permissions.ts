import type { CustomPoint, CustomPointLayer } from '../store/customPointLayerStore'
import type { ParcelRef } from './kadasterParcels'

/**
 * Een toestemming is een gewoon punt in een eigen laag, met de percelen van
 * de eigenaar in sourceProperties.permissionParcels (alleen ID's, aanduiding
 * en oppervlakte). Daardoor werken synchronisatie, delen met Linda, de
 * lijstweergave en de popup zonder aparte opslag.
 */
export const PERMISSION_CATEGORY = 'Toestemming'
export const DEFAULT_PERMISSION_LAYER_NAME = 'Toestemmingen'

export function getPermissionParcels(point: Pick<CustomPoint, 'sourceProperties'>): ParcelRef[] | null {
  const parcels = point.sourceProperties?.permissionParcels
  if (!Array.isArray(parcels)) return null
  return parcels.filter((parcel): parcel is ParcelRef =>
    !!parcel && typeof parcel === 'object' && typeof (parcel as ParcelRef).id === 'string' && typeof (parcel as ParcelRef).label === 'string')
}

export function isPermissionPoint(point: Pick<CustomPoint, 'sourceProperties'>) {
  return getPermissionParcels(point) !== null
}

/** Laag waarin toestemmingen thuishoren: als zodanig aangemaakt, al toestemmingen bevat of zo heet. */
export function isPermissionLayer(layer: Pick<CustomPointLayer, 'kind' | 'name' | 'points'>) {
  return layer.kind === 'permissions' || layer.points.some(isPermissionPoint) || /toestemming/i.test(layer.name)
}

export function totalArea(parcels: ParcelRef[]) {
  return parcels.reduce((sum, parcel) => sum + (parcel.area || 0), 0)
}
