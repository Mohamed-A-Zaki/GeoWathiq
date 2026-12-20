import { Camera, Eye, Pencil, StickyNote, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { SortableHeader } from '@/shared/components/list/SortableHeader'
import { StatusBadge } from '@/shared/components/StatusBadge'
import { normalizeLanguage } from '@/shared/i18n'
import { formatAssetNumber, formatDate } from '@/shared/i18n/formatters'
import { Button } from '@/shared/ui/button'
import { RowActionTooltip } from '@/shared/ui/tooltip'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'
import type { AssetRegistryItem } from '../../api/asset-queries'

type AssetColumnField = 'asset_number' | 'name' | 'created_at'
type AssetColumnOrder = 'asc' | 'desc'

interface AssetsTableProps {
  assets: readonly AssetRegistryItem[]
  canManage: boolean
  /** The explicitly chosen column sort; null when relevance/default applies. */
  sort: AssetColumnField | null
  order: AssetColumnOrder | null
  onSort: (field: AssetColumnField) => void
  onDelete: (asset: AssetRegistryItem) => void
  onViewDetails: (asset: AssetRegistryItem) => void
}

/**
 * Asset registry table (DS-040, PRD-036): sortable asset number, asset name,
 * and registration date columns; localized category; status badge with glyph;
 * Riyadh `DD/MM/YYYY` date; photo/notes chips; and role-specific row actions.
 */
export function AssetsTable({
  assets,
  canManage,
  sort,
  order,
  onSort,
  onDelete,
  onViewDetails,
}: AssetsTableProps) {
  const { t, i18n } = useTranslation('assets')
  const isArabic = normalizeLanguage(i18n.language) === 'ar'
  const headerOrder = order ?? 'asc'

  const columns: Array<{
    key: string
    label: string
    sortField?: AssetColumnField
  }> = [
    {
      key: 'assetNumber',
      label: t('columns.assetNumber'),
      sortField: 'asset_number',
    },
    {
      key: 'name',
      label: t('columns.name'),
      sortField: 'name',
    },
    { key: 'category', label: t('columns.category') },
    { key: 'status', label: t('columns.status') },
    {
      key: 'createdAt',
      label: t('columns.createdAt'),
      sortField: 'created_at',
    },
    { key: 'actions', label: t('columns.actions') },
  ]

  return (
    <Table className="min-w-[760px] border-collapse text-[13px]">
      <TableCaption className="sr-only">{t('tableCaption')}</TableCaption>
      <TableHeader>
        <TableRow className="border-b border-[var(--color-border-default)] hover:bg-transparent">
          {columns.map((column) => {
            const active = Boolean(
              column.sortField && sort === column.sortField,
            )
            const ariaSort = column.sortField
              ? active
                ? order === 'desc'
                  ? 'descending'
                  : 'ascending'
                : 'none'
              : undefined

            return (
              <TableHead
                key={column.key}
                scope="col"
                aria-sort={ariaSort}
                className="h-auto border-b border-[var(--color-border-default)] bg-[var(--color-surface-subtle)] px-3 py-2.5 text-[12px] font-semibold whitespace-nowrap text-[var(--color-text-secondary)]"
              >
                {column.sortField ? (
                  <SortableHeader
                    label={column.label}
                    ariaLabel={t('sort.label', { column: column.label })}
                    active={active}
                    order={headerOrder}
                    onSort={() => onSort(column.sortField as AssetColumnField)}
                  />
                ) : (
                  column.label
                )}
              </TableHead>
            )
          })}
        </TableRow>
      </TableHeader>
      <TableBody>
        {assets.map((asset) => (
          <TableRow
            key={asset.id}
            className="border-b border-[var(--color-neutral-200)] last:border-b-0 hover:bg-[var(--color-surface-subtle)]"
          >
            <TableCell className="px-3 py-2.5 align-middle whitespace-nowrap">
              <span className="text-[12px] text-[var(--color-text-muted)] tabular-nums">
                {formatAssetNumber(asset.assetNumber)}
              </span>
            </TableCell>
            <TableCell className="px-3 py-2.5 align-middle whitespace-normal">
              <div className="font-semibold text-[var(--color-text-primary)]">
                {asset.name}
              </div>
              {asset.photoUrl || asset.notes ? (
                <div className="mt-[3px] flex flex-wrap gap-1">
                  {asset.photoUrl ? (
                    <span
                      className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-neutral-200)] bg-[var(--color-surface-muted)] px-[7px] py-px text-[11.5px] leading-[1.7] text-[var(--color-text-secondary)]"
                      title={t('photo')}
                    >
                      <Camera className="size-3" aria-hidden="true" />
                      <span>{t('photo')}</span>
                    </span>
                  ) : null}
                  {asset.notes ? (
                    <span
                      className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-neutral-200)] bg-[var(--color-surface-muted)] px-[7px] py-px text-[11.5px] leading-[1.7] text-[var(--color-text-secondary)]"
                      title={asset.notes}
                    >
                      <StickyNote className="size-3" aria-hidden="true" />
                      <span>{t('notes')}</span>
                    </span>
                  ) : null}
                </div>
              ) : null}
            </TableCell>
            <TableCell className="px-3 py-2.5 align-middle whitespace-nowrap">
              {isArabic ? asset.category.nameAr : asset.category.nameEn}
            </TableCell>
            <TableCell className="px-3 py-2.5 align-middle whitespace-nowrap">
              <StatusBadge status={asset.status} />
            </TableCell>
            <TableCell className="px-3 py-2.5 align-middle whitespace-nowrap">
              <span className="text-[12px] text-[var(--color-text-muted)] tabular-nums">
                {formatDate(asset.createdAt, undefined, i18n.language)}
              </span>
            </TableCell>
            <TableCell className="px-3 py-2.5 align-middle whitespace-nowrap">
              <div className="flex justify-start gap-1">
                {canManage ? (
                  <>
                    <RowActionTooltip label={t('actions.edit')}>
                      <Button
                        asChild
                        variant="ghost"
                        size="icon-sm"
                        className="size-[34px] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)]"
                      >
                        <Link
                          to={`/assets/${asset.id}/edit`}
                          aria-label={t('actions.edit')}
                        >
                          <Pencil className="size-4" aria-hidden="true" />
                        </Link>
                      </Button>
                    </RowActionTooltip>
                    <RowActionTooltip label={t('actions.delete')}>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="size-[34px] text-[var(--color-status-out-fg)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-status-out-fg)]"
                        aria-label={t('actions.delete')}
                        onClick={() => onDelete(asset)}
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    </RowActionTooltip>
                  </>
                ) : (
                  <RowActionTooltip label={t('actions.viewDetails')}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="size-[34px] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)]"
                      aria-label={t('actions.viewDetails')}
                      onClick={() => onViewDetails(asset)}
                    >
                      <Eye className="size-4" aria-hidden="true" />
                    </Button>
                  </RowActionTooltip>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
