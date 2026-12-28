import { StatusBadge } from '@/shared/components/StatusBadge'
import type { DashboardAssetStatus } from '../types'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@/shared/i18n/formatters'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'

export interface CountTableRow {
  status?: DashboardAssetStatus
  key: string
  label: string
  count: number
}

interface CountTableProps {
  caption: string
  countHeader: string
  labelHeader: string
  rows: readonly CountTableRow[]
  testId: string
}

/**
 * The accessible, exact-number alternative to a chart (components.md,
 * DS-017). Every zero row is kept so color is never the only signal.
 */
export function CountTable({
  caption,
  countHeader,
  labelHeader,
  rows,
  testId,
}: CountTableProps) {
  const { i18n } = useTranslation('dashboard')

  return (
    <Table
      data-testid={testId}
      containerClassName="max-h-[220px] overflow-auto"
    >
      <TableCaption className="sr-only">{caption}</TableCaption>
      <TableHeader className="sticky top-0 z-10">
        <TableRow>
          <TableHead>{labelHeader}</TableHead>
          <TableHead className="text-end">{countHeader}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.key}>
            <TableCell className="whitespace-normal [overflow-wrap:anywhere]">
              {row.status ? (
                <StatusBadge status={row.status} label={row.label} />
              ) : (
                row.label
              )}
            </TableCell>
            <TableCell className="text-end tabular-nums">
              <span>{formatNumber(row.count, undefined, i18n.language)}</span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
