import { Users, AlertCircle, AlertTriangle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export interface SectionCardsStats {
  total: number
  critical: number
  concerning: number
  normal: number
}

interface SectionCardsProps {
  stats: SectionCardsStats
  isLoading: boolean
}

export function SectionCards({ stats, isLoading }: SectionCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {/* Total patients */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Total Patients</CardTitle>
          <Users className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-8 w-12" />
          ) : (
            <div className="text-3xl font-bold font-mono tabular-nums">{stats.total}</div>
          )}
          <p className="text-xs text-muted-foreground mt-1">under active monitoring</p>
        </CardContent>
      </Card>

      {/* Critical */}
      <Card className={stats.critical > 0 ? 'border-red-500/25 bg-red-500/[0.02]' : ''}>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Critical</CardTitle>
          <AlertCircle
            className={`h-4 w-4 ${stats.critical > 0 ? 'text-red-500' : 'text-muted-foreground'}`}
            aria-hidden="true"
          />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-8 w-8" />
          ) : (
            <div
              className={`text-3xl font-bold font-mono tabular-nums ${stats.critical > 0 ? 'text-red-600/80 dark:text-red-400/80' : ''}`}
              aria-label={`${stats.critical} critical patient${stats.critical !== 1 ? 's' : ''}`}
            >
              {stats.critical}
            </div>
          )}
          <p className="text-xs text-muted-foreground mt-1">
            {stats.critical > 0 ? 'require immediate attention' : 'none at this time'}
          </p>
        </CardContent>
      </Card>

      {/* Concerning */}
      <Card className={stats.concerning > 0 ? 'border-amber-500/25 bg-amber-500/[0.02]' : ''}>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Concerning</CardTitle>
          <AlertTriangle
            className={`h-4 w-4 ${stats.concerning > 0 ? 'text-amber-500' : 'text-muted-foreground'}`}
            aria-hidden="true"
          />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-8 w-8" />
          ) : (
            <div
              className={`text-3xl font-bold font-mono tabular-nums ${stats.concerning > 0 ? 'text-amber-600/80 dark:text-amber-400/80' : ''}`}
              aria-label={`${stats.concerning} concerning patient${stats.concerning !== 1 ? 's' : ''}`}
            >
              {stats.concerning}
            </div>
          )}
          <p className="text-xs text-muted-foreground mt-1">
            {stats.concerning > 0 ? 'warrant closer review' : 'none at this time'}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
