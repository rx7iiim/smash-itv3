"use client"

import { useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import {
  useTournament,
  recordGroupResult,
  getParticipantById,
  advanceToKnockout,
  getGroupLeaderboard,
} from "@/lib/tournament-store"
import type { GroupMatch } from "@/lib/tournament-store"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { ScoreDialog } from "@/components/score-dialog"
import {
  Trophy,
  Swords,
  Check,
  Clock,
  ChevronRight,
  Zap,
  ArrowRight,
} from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

function getLevelDot(level: string) {
  const l = level.toLowerCase()
  if (l.includes("avanc")) return "bg-amber-500"
  if (l.includes("interm")) return "bg-primary"
  if (l.includes("debut")) return "bg-muted-foreground/50"
  return "bg-muted-foreground/30"
}

type FilterType = "all" | "pending" | "completed"

export function MatchCenter() {
  const router = useRouter()
  const { groupMatches, phase } = useTournament()
  const [filter, setFilter] = useState<FilterType>("all")
  const [scoreDialogMatch, setScoreDialogMatch] = useState<GroupMatch | null>(null)

  const completedCount = groupMatches.filter((m) => m.status === "completed").length
  const totalCount = groupMatches.length
  const allDone = completedCount === totalCount && totalCount > 0
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0

  // Get matches by round
  const roundMatches = useMemo(() => {
    return {
      1: groupMatches.filter((m) => m.round === 1),
      2: groupMatches.filter((m) => m.round === 2),
      3: groupMatches.filter((m) => m.round === 3),
    }
  }, [groupMatches])

  const filteredMatches = useMemo(() => {
    if (filter === "all") return groupMatches
    return groupMatches.filter((m) => m.status === filter)
  }, [groupMatches, filter])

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

  const handleAdvanceToKnockout = () => {
    advanceToKnockout()
    toast.success("Top 16 players advance to the Championship Knockout!")
  }

  const p1Data = scoreDialogMatch ? getParticipantById(scoreDialogMatch.player1Id) : undefined
  const p2Data = scoreDialogMatch ? getParticipantById(scoreDialogMatch.player2Id) : undefined

  return (
    <div className="flex flex-col gap-6">
      {/* Progress Bar */}
      <Card>
        <CardContent className="py-5">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Swords className="size-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">
                  Group Stage Progress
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
              {allDone ? (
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

      {/* Advance to Knockout */}
      {allDone && phase === "group" && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex flex-col items-center gap-4 py-6 sm:flex-row sm:justify-between">
            <div>
              <h3 className="font-[family-name:var(--font-heading)] text-lg font-bold text-foreground">
                Group stage complete!
              </h3>
              <p className="text-sm text-muted-foreground">
                All {totalCount} matches are done. Advance the top 16 players to the knockout bracket.
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="lg" className="gap-2 text-base">
                  <ChevronRight className="size-5" />
                  Start Knockout
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Advance to Championship Knockout?</AlertDialogTitle>
                  <AlertDialogDescription>
                    The top 16 players from the group standings will be seeded into a single-elimination bracket.
                    Group stage results will be frozen.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleAdvanceToKnockout}>
                    Generate Bracket
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      )}

      {/* Round Navigation Cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        {([1, 2, 3] as const).map((round) => {
          const matches = roundMatches[round]
          const completed = matches.filter((m) => m.status === "completed").length
          const total = matches.length
          const isComplete = completed === total && total > 0
          const roundName = round === 1 ? "Game 1" : round === 2 ? "Game 2" : "Game 3"

          return (
            <Card
              key={round}
              className={`cursor-pointer transition-all hover:border-primary/40 hover:shadow-md ${
                isComplete
                  ? "border-primary/15 bg-primary/5"
                  : "border-border"
              }`}
              onClick={() => router.push(`/games/${round}`)}
            >
              <CardContent className="flex flex-col gap-3 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Swords className="size-4 text-primary" />
                    <h3 className="font-[family-name:var(--font-heading)] text-base font-bold text-foreground">
                      {roundName}
                    </h3>
                  </div>
                  {isComplete && (
                    <Check className="size-4 text-primary" />
                  )}
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {completed}/{total} matches
                  </span>
                  <ArrowRight className="size-4 text-muted-foreground" />
                </div>

                <div className="relative h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-primary transition-all duration-500 ease-out"
                    style={{ width: `${total > 0 ? (completed / total) * 100 : 0}%` }}
                  />
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Match Cards - All Matches View */}
      {filteredMatches.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="flex flex-col items-center justify-center gap-2 text-center">
              <Swords className="size-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">No matches found</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="font-[family-name:var(--font-heading)] text-lg font-bold text-foreground">
              All Matches
            </h3>
            <div className="flex items-center gap-2">
              {(["all", "pending", "completed"] as FilterType[]).map((f) => {
                const count =
                  f === "all"
                    ? totalCount
                    : groupMatches.filter((m) => m.status === f).length
                return (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                      filter === f
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:bg-secondary"
                    }`}
                  >
                    {f} ({count})
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredMatches.map((match) => (
            <GroupMatchCard
              key={match.id}
              match={match}
              onRecordScore={() => setScoreDialogMatch(match)}
            />
          ))}
        </div>
        </div>
      )}

      {/* Score Dialog */}
      <ScoreDialog
        open={!!scoreDialogMatch}
        onOpenChange={(open) => !open && setScoreDialogMatch(null)}
        player1Name={p1Data?.name ?? "Player 1"}
        player2Name={p2Data?.name ?? "Player 2"}
        onSubmit={handleRecordScore}
        phase="group"
      />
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
