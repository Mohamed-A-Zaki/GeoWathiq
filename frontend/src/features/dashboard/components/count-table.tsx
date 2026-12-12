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
    <Table data-testid={testId}>
      <TableCaption>{caption}</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>{labelHeader}</TableHead>
          <TableHead className="text-end">{countHeader}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.key}>
            <TableCell>{row.label}</TableCell>
            <TableCell className="text-end tabular-nums">
              <span
              // dir="ltr"
              >
                {formatNumber(row.count, undefined, i18n.language)}
              </span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
