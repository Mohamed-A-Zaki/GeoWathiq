import type { Repository } from 'typeorm';
import { Asset, type AssetStatus } from '../entities/asset.entity';

/** The inclusive nearby radius in metres (PRD-034). */
export const NEARBY_RADIUS_METERS = 50;

/** A raw nearby row as the database returns it (TASK-024). */
interface NearbyAssetRawRow {
  id: string;
  assetNumber: string;
  name: string;
  status: AssetStatus;
  distanceMeters: number | string;
}

/** An existing asset within the radius, with its geodesic distance (TASK-024). */
export interface NearbyAssetRow {
  id: string;
  assetNumber: string;
  name: string;
  status: AssetStatus;
  distanceMeters: number;
}

/** The point as a `geography`, so distances are metres (DB-006). */
const POINT_GEOGRAPHY_SQL =
  'ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography';

/**
 * Returns the assets within 50 metres (inclusive) of the point, nearest first
 * (PRD-034, DB-006). The distance uses the same geography column, so it is
 * measured in metres from the chosen pin to each asset's stored location.
 * `excludeId` omits the asset being edited so it does not warn against itself.
 * This is the raw PostGIS access that [ARCH-016] keeps out of the service.
 */
export async function findNearbyAssets(
  repository: Repository<Asset>,
  point: { lat: number; lng: number },
  excludeId?: string,
): Promise<NearbyAssetRow[]> {
  const query = repository
    .createQueryBuilder('asset')
    .select('asset.id', 'id')
    .addSelect('asset.assetNumber', 'assetNumber')
    .addSelect('asset.name', 'name')
    .addSelect('asset.status', 'status')
    .addSelect(
      `ST_Distance(asset.location, ${POINT_GEOGRAPHY_SQL})`,
      'distanceMeters',
    )
    .where(`ST_DWithin(asset.location, ${POINT_GEOGRAPHY_SQL}, :radiusMeters)`)
    .orderBy(`ST_Distance(asset.location, ${POINT_GEOGRAPHY_SQL})`, 'ASC')
    .setParameters({
      lng: point.lng,
      lat: point.lat,
      radiusMeters: NEARBY_RADIUS_METERS,
    });

  if (excludeId !== undefined) {
    query.andWhere('asset.id != :excludeId', { excludeId });
  }

  const rows = await query.getRawMany<NearbyAssetRawRow>();

  return rows.map((row) => ({
    id: row.id,
    assetNumber: row.assetNumber,
    name: row.name,
    status: row.status,
    distanceMeters: Number(row.distanceMeters),
  }));
}
