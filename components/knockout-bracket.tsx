"use client"

import { useState, useMemo } from "react"
import {
  useTournament,
  getKnockoutMatchesByRound,
  getRoundName,
  getParticipantById,
  recordKnockoutResult,
} from "@/lib/tournament-store"
import type { KnockoutMatch } from "@/lib/tournament-store"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScoreDialog } from "@/components/score-dialog"
import { toast } from "sonner"
import { Trophy, Crown, Swords } from "lucide-react"

export function KnockoutBracket() {
  const { knockoutMatches, championId, knockoutSize } = useTournament()
  const [scoreMatch, setScoreMatch] = useState<KnockoutMatch | null>(null)

  const totalRounds = Math.ceil(Math.log2(knockoutSize))
  const byRound = useMemo(() => getKnockoutMatchesByRound(), [knockoutMatches])

  const champion = championId ? getParticipantById(championId) : null

  const handleRecordScore = (p1Score: number, p2Score: number) => {
    if (!scoreMatch) return
    const winnerId = p1Score > p2Score ? scoreMatch.player1Id : scoreMatch.player2Id
    const winnerName = getParticipantById(winnerId)?.name ?? "Winner"
    recordKnockoutResult(scoreMatch.id, p1Score, p2Score)
    toast.success(`${winnerName} wins ${p1Score}-${p2Score} and advances!`)
    setScoreMatch(null)
  }

  const p1Data = scoreMatch ? getParticipantById(scoreMatch.player1Id) : undefined
  const p2Data = scoreMatch ? getParticipantById(scoreMatch.player2Id) : undefined

  if (knockoutMatches.length === 0) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="flex flex-col items-center justify-center gap-2 text-center">
            <Swords className="size-8 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">
              Complete all group stage matches to unlock the knockout bracket.
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Champion Banner */}
      {champion && (
        <Card className="border-amber-300 bg-gradient-to-r from-amber-50 to-amber-100/50">
          <CardContent className="flex flex-col items-center gap-3 py-8">
            <div className="flex size-16 items-center justify-center rounded-full bg-amber-200">
              <Crown className="size-8 text-amber-600" />
            </div>
            <h2 className="font-[family-name:var(--font-heading)] text-2xl font-bold text-foreground">
              {champion.name}
            </h2>
            <Badge className="bg-amber-500 text-amber-50 hover:bg-amber-500">
              Champion
            </Badge>
          </CardContent>
        </Card>
      )}

      {/* Bracket Tree */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card p-4 md:p-6">
        <div
          className="flex items-stretch gap-0"
          style={{ minWidth: `${totalRounds * 220 + 100}px` }}
        >
          {Array.from({ length: totalRounds }, (_, roundIdx) => {
            const matches = byRound.get(roundIdx) || []
            const roundName = getRoundName(roundIdx, totalRounds)

            return (
              <div key={roundIdx} className="flex flex-col" style={{ width: "220px" }}>
                {/* Round Header */}
                <div className="mb-4 text-center">
                  <span className="font-[family-name:var(--font-heading)] text-xs font-bold tracking-wider text-muted-foreground uppercase">
                    {roundName}
                  </span>
                </div>

                {/* Matches */}
                <div className="relative flex flex-1 flex-col justify-around gap-2">
                  {matches.map((match) => (
                    <BracketMatchCard
                      key={match.id}
                      match={match}
                      roundIdx={roundIdx}
                      totalRounds={totalRounds}
                      onScore={() => setScoreMatch(match)}
                    />
                  ))}
                </div>
              </div>
            )
          })}

          {/* Champion Slot */}
          <div className="flex flex-col" style={{ width: "100px" }}>
            <div className="mb-4 text-center">
              <span className="font-[family-name:var(--font-heading)] text-xs font-bold tracking-wider text-amber-500 uppercase">
                Champion
              </span>
            </div>
            <div className="flex flex-1 items-center justify-center">
              <div className="flex flex-col items-center gap-2">
                {champion ? (
                  <>
                    <div className="flex size-12 items-center justify-center rounded-full bg-amber-100">
                      <Crown className="size-6 text-amber-600" />
                    </div>
                    <span className="max-w-[90px] text-center text-xs font-bold text-foreground">
                      {champion.name}
                    </span>
                  </>
                ) : (
                  <>
                    <div className="flex size-12 items-center justify-center rounded-full border-2 border-dashed border-border">
                      <Trophy className="size-5 text-muted-foreground/40" />
                    </div>
                    <span className="text-[10px] text-muted-foreground">TBD</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile-Friendly Card List */}
      <div className="flex flex-col gap-4 md:hidden">
        <h3 className="font-[family-name:var(--font-heading)] text-sm font-bold text-foreground">
          All Knockout Matches
        </h3>
        {Array.from({ length: totalRounds }, (_, roundIdx) => {
          const matches = byRound.get(roundIdx) || []
          const roundName = getRoundName(roundIdx, totalRounds)
          return (
            <div key={roundIdx} className="flex flex-col gap-2">
              <span className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
                {roundName}
              </span>
              {matches.map((match) => (
                <MobileMatchCard
                  key={match.id}
                  match={match}
                  onScore={() => setScoreMatch(match)}
                />
              ))}
            </div>
          )
        })}
      </div>

      {/* Score Dialog */}
      <ScoreDialog
        open={!!scoreMatch}
        onOpenChange={(open) => !open && setScoreMatch(null)}
        player1Name={p1Data?.name ?? "TBD"}
        player2Name={p2Data?.name ?? "TBD"}
        onSubmit={handleRecordScore}
        phase="knockout"
      />
    </div>
  )
}

// ─── Bracket Match Card (Desktop) ────────────────────────────

function BracketMatchCard({
  match,
  roundIdx,
  totalRounds,
  onScore,
}: {
  match: KnockoutMatch
  roundIdx: number
  totalRounds: number
  onScore: () => void
}) {
  const p1 = getParticipantById(match.player1Id)
  const p2 = getParticipantById(match.player2Id)
  const isCompleted = match.status === "completed"
  const canPlay = !!match.player1Id && !!match.player2Id && !isCompleted
  const isFinal = roundIdx === totalRounds - 1

  return (
    <div className="relative flex items-center">
      {/* Connector line to previous round */}
      {roundIdx > 0 && (
        <div className="absolute -left-[1px] top-1/2 h-px w-2 bg-border" />
      )}

      <button
        onClick={() => canPlay && onScore()}
        disabled={!canPlay}
        className={`relative mx-1 flex w-[200px] flex-col overflow-hidden rounded-lg border text-left transition-all ${
          isCompleted
            ? "border-primary/20 bg-primary/5"
            : canPlay
            ? "cursor-pointer border-border bg-card hover:border-primary/40 hover:shadow-md"
            : "border-dashed border-border bg-muted/30"
        } ${isFinal ? "ring-2 ring-amber-200/50" : ""}`}
      >
        {/* Player 1 */}
        <div className={`flex items-center gap-2 px-3 py-2 ${
          isCompleted && match.winnerId === match.player1Id
            ? "bg-primary/10"
            : ""
        }`}>
          {isCompleted && match.winnerId === match.player1Id && (
            <Trophy className="size-3 shrink-0 text-primary" />
          )}
          <span className={`flex-1 truncate text-xs font-medium ${
            !p1 ? "text-muted-foreground italic" :
            isCompleted && match.winnerId !== match.player1Id
              ? "text-muted-foreground line-through"
              : "text-foreground"
          }`}>
            {p1?.name ?? "TBD"}
          </span>
          {isCompleted && match.player1Score != null && (
            <span className="font-[family-name:var(--font-heading)] text-xs font-bold">
              {match.player1Score}
            </span>
          )}
        </div>

        <div className="border-t border-border" />

        {/* Player 2 */}
        <div className={`flex items-center gap-2 px-3 py-2 ${
          isCompleted && match.winnerId === match.player2Id
            ? "bg-primary/10"
            : ""
        }`}>
          {isCompleted && match.winnerId === match.player2Id && (
            <Trophy className="size-3 shrink-0 text-primary" />
          )}
          <span className={`flex-1 truncate text-xs font-medium ${
            !p2 ? "text-muted-foreground italic" :
            isCompleted && match.winnerId !== match.player2Id
              ? "text-muted-foreground line-through"
              : "text-foreground"
          }`}>
            {p2?.name ?? "TBD"}
          </span>
          {isCompleted && match.player2Score != null && (
            <span className="font-[family-name:var(--font-heading)] text-xs font-bold">
              {match.player2Score}
            </span>
          )}
        </div>
      </button>

      {/* Connector line to next round */}
      {roundIdx < totalRounds - 1 && (
        <div className="absolute -right-[1px] top-1/2 h-px w-2 bg-border" />
      )}
    </div>
  )
}

// ─── Mobile Match Card ───────────────────────────────────────

function MobileMatchCard({
  match,
  onScore,
}: {
  match: KnockoutMatch
  onScore: () => void
}) {
  const p1 = getParticipantById(match.player1Id)
  const p2 = getParticipantById(match.player2Id)
  const isCompleted = match.status === "completed"
  const canPlay = !!match.player1Id && !!match.player2Id && !isCompleted

  return (
    <button
      onClick={() => canPlay && onScore()}
      disabled={!canPlay}
      className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-all ${
        isCompleted
          ? "border-primary/15 bg-primary/5"
          : canPlay
          ? "border-border bg-card hover:border-primary/40"
          : "border-dashed border-border bg-muted/30"
      }`}
    >
      {/* Player 1 */}
      <div className="flex flex-1 flex-col items-center gap-0.5">
        <span className={`text-xs font-medium ${
          isCompleted && match.winnerId === match.player1Id ? "text-primary font-bold" :
          isCompleted ? "text-muted-foreground line-through" : "text-foreground"
        }`}>
          {p1?.name ?? "TBD"}
        </span>
        {isCompleted && match.player1Score != null && (
          <span className="font-[family-name:var(--font-heading)] text-lg font-bold">
            {match.player1Score}
          </span>
        )}
      </div>

      <span className="text-[10px] font-bold text-muted-foreground">VS</span>

      {/* Player 2 */}
      <div className="flex flex-1 flex-col items-center gap-0.5">
        <span className={`text-xs font-medium ${
          isCompleted && match.winnerId === match.player2Id ? "text-primary font-bold" :
          isCompleted ? "text-muted-foreground line-through" : "text-foreground"
        }`}>
          {p2?.name ?? "TBD"}
        </span>
        {isCompleted && match.player2Score != null && (
          <span className="font-[family-name:var(--font-heading)] text-lg font-bold">
            {match.player2Score}
          </span>
        )}
      </div>

      {isCompleted && match.winnerId && (
        <Trophy className="size-3.5 shrink-0 text-primary" />
      )}
    </button>
  )
}
