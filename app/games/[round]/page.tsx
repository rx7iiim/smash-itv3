"use client"

import { useParams, useRouter } from "next/navigation"
import { useState } from "react"
import { useTournament, getParticipantById, recordGroupResult } from "@/lib/tournament-store"
import type { GroupMatch } from "@/lib/tournament-store"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { ScoreDialog } from "@/components/score-dialog"
import {
  Trophy,
  Swords,
  Check,
  Clock,
  ArrowLeft,
  Zap,
} from "lucide-react"

function getLevelDot(level: string) {
  const l = level.toLowerCase()
  if (l.includes("avanc")) return "bg-amber-500"
  if (l.includes("interm")) return "bg-primary"
  if (l.includes("debut")) return "bg-muted-foreground/50"
  return "bg-muted-foreground/30"
}

export default function GamesPage() {
  const params = useParams()
  const router = useRouter()
  const { groupMatches } = useTournament()
  const [scoreDialogMatch, setScoreDialogMatch] = useState<GroupMatch | null>(null)

  const round = params.round ? parseInt(params.round as string) : 1
  const roundName = round === 1 ? "Game 1" : round === 2 ? "Game 2" : "Game 3"

  const filteredMatches = groupMatches.filter((m) => m.round === round)
  const completedCount = filteredMatches.filter((m) => m.status === "completed").length
  const totalCount = filteredMatches.length
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0

  const handleRecordScore = (p1Score: number, p2Score: number) => {
    if (!scoreDialogMatch) return
    const p1 = getParticipantById(scoreDialogMatch.player1Id)
    const p2 = getParticipantById(scoreDialogMatch.player2Id)
    const winnerId = p1Score > p2Score ? scoreDialogMatch.player1Id : scoreDialogMatch.player2Id
    const winnerName = winnerId === scoreDialogMatch.player1Id ? p1?.name : p2?.name
    const isDeuce = p1Score >= 11 && p2Score >= 11

    recordGroupResult(scoreDialogMatch.id, p1Score, p2Score)
    toast.success(
      `${winnerName} wins ${p1Score}-${p2Score}${isDeuce ? " (Deuce! +2/+1)" : " (+3/+0)"}`
    )
    setScoreDialogMatch(null)
  }

  const p1Data = scoreDialogMatch ? getParticipantById(scoreDialogMatch.player1Id) : undefined
  const p2Data = scoreDialogMatch ? getParticipantById(scoreDialogMatch.player2Id) : undefined

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push("/")}
              className="gap-2"
            >
              <ArrowLeft className="size-4" />
              Back
            </Button>
            <div className="flex items-center gap-2">
              <Swords className="size-5 text-primary" />
              <h1 className="font-[family-name:var(--font-heading)] text-xl font-bold text-foreground">
                {roundName}
              </h1>
            </div>
          </div>

          {/* Round Navigation */}
          <div className="flex items-center gap-2">
            {[1, 2, 3].map((r) => {
              const rName = r === 1 ? "Game 1" : r === 2 ? "Game 2" : "Game 3"
              const rMatches = groupMatches.filter((m) => m.round === r)
              const rCompleted = rMatches.filter((m) => m.status === "completed").length
              const isCurrent = r === round
              return (
                <Button
                  key={r}
                  variant={isCurrent ? "default" : "outline"}
                  size="sm"
                  onClick={() => router.push(`/games/${r}`)}
                  className={`gap-2 ${
                    isCurrent
                      ? "bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  {rName}
                  <Badge
                    variant={isCurrent ? "secondary" : "outline"}
                    className={`text-[10px] ${
                      isCurrent ? "bg-primary-foreground text-primary" : ""
                    }`}
                  >
                    {rCompleted}/{rMatches.length}
                  </Badge>
                </Button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 md:px-6">
        {/* Progress Bar */}
        <Card>
          <CardContent className="py-5">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Swords className="size-4 text-primary" />
                  <span className="text-sm font-semibold text-foreground">
                    {roundName} Progress
                  </span>
                </div>
                <span className="font-[family-name:var(--font-heading)] text-sm font-bold text-foreground">
                  {completedCount} / {totalCount}
                </span>
              </div>
              <div className="relative h-3 overflow-hidden rounded-full bg-muted">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-primary transition-all duration-500 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{Math.round(progress)}% complete</span>
                {completedCount === totalCount && totalCount > 0 ? (
                  <span className="flex items-center gap-1 font-medium text-primary">
                    <Check className="size-3" />
                    All matches played!
                  </span>
                ) : (
                  <span>{totalCount - completedCount} matches remaining</span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Match Cards */}
        {filteredMatches.length === 0 ? (
          <Card>
            <CardContent className="py-12">
              <div className="flex flex-col items-center justify-center gap-2 text-center">
                <Swords className="size-8 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">No matches found for {roundName}</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMatches.map((match) => (
              <GroupMatchCard
                key={match.id}
                match={match}
                onRecordScore={() => setScoreDialogMatch(match)}
              />
            ))}
          </div>
        )}
      </main>

      {/* Score Dialog */}
      <ScoreDialog
        open={!!scoreDialogMatch}
        onOpenChange={(open) => !open && setScoreDialogMatch(null)}
        player1Name={p1Data?.name ?? "Player 1"}
        player2Name={p2Data?.name ?? "Player 2"}
        onSubmit={handleRecordScore}
        phase="group"
      />

      {/* Footer */}
      <footer className="border-t border-border bg-card px-4 py-4 text-center text-xs text-muted-foreground">
        <p>Smash IT 3 - Ping Pong Tournament Manager</p>
      </footer>
    </div>
  )
}

function GroupMatchCard({
  match,
  onRecordScore,
}: {
  match: GroupMatch
  onRecordScore: () => void
}) {
  const p1 = getParticipantById(match.player1Id)
  const p2 = getParticipantById(match.player2Id)
  const isCompleted = match.status === "completed"
  const winner = match.winnerId

  return (
    <Card
      className={`transition-all ${
        isCompleted
          ? "border-primary/15 bg-primary/5"
          : "cursor-pointer border-border hover:border-primary/40 hover:shadow-md"
      }`}
      onClick={() => !isCompleted && onRecordScore()}
    >
      <CardContent className="flex flex-col gap-3 py-4">
        {/* Player 1 */}
        <div className={`flex items-center gap-2 rounded-lg px-3 py-2 ${
          isCompleted && winner === match.player1Id
            ? "bg-primary/10"
            : isCompleted
            ? "bg-muted/50"
            : "bg-muted/30"
        }`}>
          <div className={`size-1.5 rounded-full ${getLevelDot(p1?.level || "")}`} />
          <span className={`flex-1 text-sm font-medium ${
            isCompleted && winner !== match.player1Id
              ? "text-muted-foreground line-through"
              : "text-foreground"
          }`}>
            {p1?.name ?? "Unknown"}
          </span>
          {isCompleted && (
            <span className="font-[family-name:var(--font-heading)] text-lg font-bold text-foreground">
              {match.player1Score}
            </span>
          )}
          {isCompleted && winner === match.player1Id && (
            <Trophy className="size-3.5 text-primary" />
          )}
        </div>

        {/* VS divider */}
        <div className="flex items-center gap-2 px-3">
          <div className="flex-1 border-t border-border" />
          <span className="font-[family-name:var(--font-heading)] text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
            vs
          </span>
          <div className="flex-1 border-t border-border" />
        </div>

        {/* Player 2 */}
        <div className={`flex items-center gap-2 rounded-lg px-3 py-2 ${
          isCompleted && winner === match.player2Id
            ? "bg-primary/10"
            : isCompleted
            ? "bg-muted/50"
            : "bg-muted/30"
        }`}>
          <div className={`size-1.5 rounded-full ${getLevelDot(p2?.level || "")}`} />
          <span className={`flex-1 text-sm font-medium ${
            isCompleted && winner !== match.player2Id
              ? "text-muted-foreground line-through"
              : "text-foreground"
          }`}>
            {p2?.name ?? "Unknown"}
          </span>
          {isCompleted && (
            <span className="font-[family-name:var(--font-heading)] text-lg font-bold text-foreground">
              {match.player2Score}
            </span>
          )}
          {isCompleted && winner === match.player2Id && (
            <Trophy className="size-3.5 text-primary" />
          )}
        </div>

        {/* Match status */}
        <div className="flex items-center justify-between px-1">
          {isCompleted ? (
            <>
              {match.isDeuce ? (
                <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-700 text-[10px]">
                  <Zap className="mr-0.5 size-2.5" />
                  Deuce +2/+1
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px]">
                  <Check className="mr-0.5 size-2.5" />
                  +3/+0
                </Badge>
              )}
              <span className="text-[10px] text-muted-foreground">Completed</span>
            </>
          ) : (
            <>
              <Badge variant="secondary" className="text-[10px]">
                <Clock className="mr-0.5 size-2.5" />
                Pending
              </Badge>
              <span className="text-[10px] text-primary font-medium">Click to score</span>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
