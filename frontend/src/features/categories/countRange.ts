export type CountRange = { minAssetCount: string; maxAssetCount: string }

function validBound(value: string) {
  return !value || (/^\d+$/.test(value) && Number.isSafeInteger(Number(value)))
}

export function validCounts({
  minAssetCount: min,
  maxAssetCount: max,
}: CountRange) {
  return (
    validBound(min) &&
    validBound(max) &&
    (!min || !max || Number(min) <= Number(max))
  )
}
