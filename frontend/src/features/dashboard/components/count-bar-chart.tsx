import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  XAxis,
  YAxis,
} from 'recharts'
import { formatNumber } from '@/shared/i18n/formatters'
import { ChartContainer } from './chart'

export interface CountBarDatum {
  key: string
  label: string
  value: number
  color: string
}

interface CountBarChartProps {
  data: readonly CountBarDatum[]
  testId: string
}

/**
 * A horizontal bar per category/status with the exact value labelled on the bar
 * (components.md, DS-022). Zero values still render a visible 0 label, and the
 * colour comes from the `color.chart.*` tokens.
 */
export function CountBarChart({ data, testId }: CountBarChartProps) {
  const { i18n } = useTranslation('dashboard')

  return (
    <ChartContainer testId={testId} height={Math.max(160, data.length * 40)}>
      <BarChart
        layout="vertical"
        data={data as CountBarDatum[]}
        margin={{ top: 4, right: 48, bottom: 4, left: 8 }}
      >
        <CartesianGrid
          horizontal={false}
          stroke="var(--color-border-default)"
        />
        <XAxis type="number" dataKey="value" hide allowDecimals={false} />
        <YAxis
          type="category"
          dataKey="label"
          width={132}
          axisLine={false}
          tickLine={false}
          tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
        />
        <Bar
          dataKey="value"
          barSize={18}
          isAnimationActive={false}
          radius={[0, 4, 4, 0]}
        >
          {data.map((entry) => (
            <Cell key={entry.key} fill={entry.color} />
          ))}
          <LabelList
            dataKey="value"
            position="right"
            fill="var(--color-text-secondary)"
            fontSize={12}
            formatter={(value: unknown) =>
              formatNumber(Number(value), undefined, i18n.language)
            }
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}
