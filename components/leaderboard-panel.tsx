"use client"

import { useMemo } from "react"
import { useTournament, getGroupLeaderboard } from "@/lib/tournament-store"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  BarChart3,
  Trophy,
  Medal,
  Award,
  Users,
  Swords,
  Zap,
  Shield,
} from "lucide-react"

function getRankIcon(rank: number) {
  if (rank === 1)
    return (
      <div className="flex size-8 items-center justify-center rounded-full bg-amber-100 text-amber-600">
        <Trophy className="size-4" />
      </div>
    )
  if (rank === 2)
    return (
      <div className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <Medal className="size-4" />
      </div>
    )
  if (rank === 3)
    return (
      <div className="flex size-8 items-center justify-center rounded-full bg-orange-100 text-orange-500">
        <Award className="size-4" />
      </div>
    )
  return (
    <div className="flex size-8 items-center justify-center rounded-full bg-muted text-muted-foreground">
      <span className="text-xs font-bold">{rank}</span>
    </div>
  )
}

function getLevelDot(level: string) {
  const l = level.toLowerCase()
  if (l.includes("avanc")) return "bg-amber-500"
  if (l.includes("interm")) return "bg-primary"
  if (l.includes("debut")) return "bg-muted-foreground/50"
  return ""
}

function getLevelLabel(level: string) {
  const l = level.toLowerCase()
  if (l.includes("avanc")) return "ADV"
  if (l.includes("interm")) return "INT"
  if (l.includes("debut")) return "BEG"
  return ""
}

export function LeaderboardPanel() {
  const { groupMatches, phase, knockoutSize } = useTournament()
  const leaderboard = useMemo(() => getGroupLeaderboard(), [groupMatches])

  const completedMatches = groupMatches.filter((m) => m.status === "completed").length
  const totalMatches = groupMatches.length
  const deuceMatches = groupMatches.filter((m) => m.isDeuce).length
  const showQualifyLine = phase !== "registration" && leaderboard.length > knockoutSize

  // Stats
  const totalPoints = leaderboard.reduce((sum, s) => sum + s.points, 0)
  const topScore = leaderboard[0]?.points ?? 0

  return (
    <div className="flex flex-col gap-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="flex flex-col items-center gap-1 pt-6 pb-4">
            <Users className="mb-1 size-4 text-muted-foreground" />
            <span className="font-[family-name:var(--font-heading)] text-2xl font-bold text-foreground">
              {leaderboard.length}
            </span>
            <span className="text-xs text-muted-foreground">Players</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center gap-1 pt-6 pb-4">
            <Swords className="mb-1 size-4 text-primary" />
            <span className="font-[family-name:var(--font-heading)] text-2xl font-bold text-primary">
              {completedMatches}/{totalMatches}
            </span>
            <span className="text-xs text-muted-foreground">Matches</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center gap-1 pt-6 pb-4">
            <Zap className="mb-1 size-4 text-amber-500" />
            <span className="font-[family-name:var(--font-heading)] text-2xl font-bold text-amber-500">
              {deuceMatches}
            </span>
            <span className="text-xs text-muted-foreground">Deuces</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center gap-1 pt-6 pb-4">
            <Trophy className="mb-1 size-4 text-primary" />
            <span className="font-[family-name:var(--font-heading)] text-2xl font-bold text-primary">
              {topScore}
            </span>
            <span className="text-xs text-muted-foreground">Top Score</span>
          </CardContent>
        </Card>
      </div>

      {/* Leaderboard Table */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <BarChart3 className="size-4 text-primary" />
              Group Stage Standings
            </CardTitle>
            {phase !== "registration" && (
              <Badge variant="secondary" className="text-xs">
                Top {knockoutSize} qualify
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {leaderboard.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border py-8 text-center">
              <BarChart3 className="size-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">No standings yet</p>
              <p className="text-xs text-muted-foreground/70">
                Start the tournament to see rankings
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {/* Table Header */}
              <div className="hidden items-center gap-2 rounded-lg bg-muted/50 px-3 py-2 text-[11px] font-medium text-muted-foreground uppercase tracking-wider sm:grid sm:grid-cols-[2rem_1fr_2.5rem_2.5rem_2.5rem_2.5rem_3rem_3rem]">
                <span>#</span>
                <span>Player</span>
                <span className="text-center">GP</span>
                <span className="text-center">W</span>
                <span className="text-center">L</span>
                <span className="text-center">+/-</span>
                <span className="text-center">DW</span>
                <span className="text-center">Pts</span>
              </div>

              {/* Rows */}
              {leaderboard.map((entry, i) => {
                const rank = i + 1
                const hasGames = entry.gamesPlayed > 0
                const qualifies = rank <= knockoutSize
                const isQualifyCutoff = showQualifyLine && rank === knockoutSize
                const levelLabel = getLevelLabel(entry.participant.level)
                const levelDot = getLevelDot(entry.participant.level)

                return (
                  <div key={entry.participantId}>
                    <div
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 transition-colors sm:grid sm:grid-cols-[2rem_1fr_2.5rem_2.5rem_2.5rem_2.5rem_3rem_3rem] ${
                        rank <= 3 && hasGames
                          ? "border-primary/15 bg-primary/5"
                          : qualifies && phase !== "registration"
                          ? "border-primary/10 bg-card"
                          : "border-border bg-card"
                      }`}
                    >
                      {/* Rank */}
                      <div className="shrink-0">{getRankIcon(rank)}</div>

                      {/* Player info */}
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <div className="flex items-center gap-2 overflow-hidden">
                          <span className="truncate text-sm font-medium text-foreground">
                            {entry.participant.name}
                          </span>
                          {rank === 1 && hasGames && (
                            <Badge className="shrink-0 text-[10px]">Leader</Badge>
                          )}
                          {qualifies && phase !== "registration" && rank > 1 && (
                            <Shield className="size-3 shrink-0 text-primary/50" />
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {entry.participant.year && (
                            <span className="text-[11px] text-muted-foreground">
                              {entry.participant.year}
                            </span>
                          )}
                          {levelLabel && (
                            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                              <span className={`inline-block size-1.5 rounded-full ${levelDot}`} />
                              {levelLabel}
                            </span>
                          )}
                        </div>
                        {/* Mobile stats */}
                        <div className="flex flex-wrap items-center gap-3 text-xs sm:hidden">
                          <span className="text-muted-foreground">{entry.gamesPlayed}GP</span>
                          <span className="font-semibold text-primary">{entry.wins}W</span>
                          <span className="text-muted-foreground">{entry.losses}L</span>
                          {entry.deuceWins > 0 && (
                            <span className="text-amber-500">{entry.deuceWins}DW</span>
                          )}
                          <span className="font-bold text-foreground">{entry.points}pts</span>
                        </div>
                      </div>

                      {/* GP */}
                      <span className="hidden text-center text-sm text-muted-foreground sm:block">
                        {entry.gamesPlayed}
                      </span>
                      {/* W */}
                      <span className="hidden text-center text-sm font-semibold text-primary sm:block">
                        {entry.wins}
                      </span>
                      {/* L */}
                      <span className="hidden text-center text-sm text-muted-foreground sm:block">
                        {entry.losses}
                      </span>
                      {/* +/- */}
                      <span className={`hidden text-center text-sm font-medium sm:block ${
                        entry.pointDiff > 0 ? "text-primary" : entry.pointDiff < 0 ? "text-destructive" : "text-muted-foreground"
                      }`}>
                        {entry.pointDiff > 0 ? "+" : ""}{entry.pointDiff}
                      </span>
                      {/* DW */}
                      <span className="hidden text-center text-sm text-amber-500 sm:block">
                        {entry.deuceWins}
                      </span>
                      {/* Pts */}
                      <span className="hidden text-center font-[family-name:var(--font-heading)] text-sm font-bold text-foreground sm:block">
                        {entry.points}
                      </span>
                    </div>

                    {/* Qualify cutoff line */}
                    {isQualifyCutoff && (
                      <div className="my-2 flex items-center gap-2">
                        <div className="flex-1 border-t-2 border-dashed border-primary/30" />
                        <span className="text-[10px] font-bold tracking-wider text-primary uppercase">
                          Qualification Line
                        </span>
                        <div className="flex-1 border-t-2 border-dashed border-primary/30" />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
