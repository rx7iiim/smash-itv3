"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { AlertCircle, Trophy } from "lucide-react"

type ScoreDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  player1Name: string
  player2Name: string
  onSubmit: (p1Score: number, p2Score: number) => void
  phase?: "group" | "knockout"
}

export function ScoreDialog({
  open,
  onOpenChange,
  player1Name,
  player2Name,
  onSubmit,
  phase = "group",
}: ScoreDialogProps) {
  const [p1Score, setP1Score] = useState("")
  const [p2Score, setP2Score] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    if (open) {
      setP1Score("")
      setP2Score("")
      setError("")
    }
  }, [open])

  const p1 = parseInt(p1Score)
  const p2 = parseInt(p2Score)
  const isValid = !isNaN(p1) && !isNaN(p2) && p1 >= 0 && p2 >= 0 && p1 !== p2
  const isDeuce = isValid && p1 >= 10 && p2 >= 10
  const hasWinner = isValid && (p1 >= 10 || p2 >= 10)
  const winnerName = isValid ? (p1 > p2 ? player1Name : player2Name) : ""

  function handleSubmit() {
    if (!isValid) {
      setError("Please enter valid scores.")
      return
    }
    if (!hasWinner) {
      setError("At least one player must score 10 or more to win.")
      return
    }
    if (p1 === p2) {
      setError("Scores cannot be equal. There must be a winner.")
      return
    }
    setError("")
    onSubmit(p1, p2)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-[family-name:var(--font-heading)] text-lg">
            Record Match Score
          </DialogTitle>
          <DialogDescription>
            Enter the final score for this {phase === "group" ? "group stage" : "knockout"} match.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-6 py-4">
          {/* Score Input */}
          <div className="flex items-center gap-4">
            {/* Player 1 */}
            <div className="flex flex-1 flex-col items-center gap-2">
              <span className="text-sm font-medium text-foreground text-center truncate max-w-full">
                {player1Name}
              </span>
              <Input
                type="number"
                min="0"
                max="30"
                value={p1Score}
                onChange={(e) => setP1Score(e.target.value)}
                className="h-14 text-center font-[family-name:var(--font-heading)] text-2xl font-bold"
                placeholder="0"
                autoFocus
              />
            </div>

            <span className="font-[family-name:var(--font-heading)] text-sm font-bold text-muted-foreground">
              VS
            </span>

            {/* Player 2 */}
            <div className="flex flex-1 flex-col items-center gap-2">
              <span className="text-sm font-medium text-foreground text-center truncate max-w-full">
                {player2Name}
              </span>
              <Input
                type="number"
                min="0"
                max="30"
                value={p2Score}
                onChange={(e) => setP2Score(e.target.value)}
                className="h-14 text-center font-[family-name:var(--font-heading)] text-2xl font-bold"
                placeholder="0"
              />
            </div>
          </div>

          {/* Point Preview */}
          {isValid && hasWinner && phase === "group" && (
            <div className={`rounded-lg border p-3 ${isDeuce ? "border-amber-200 bg-amber-50" : "border-primary/20 bg-primary/5"}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className={`size-4 ${isDeuce ? "text-amber-600" : "text-primary"}`} />
                  <span className="text-sm font-medium text-foreground">
                    {winnerName} wins
                  </span>
                </div>
                {isDeuce ? (
                  <Badge variant="outline" className="border-amber-300 bg-amber-100 text-amber-700">
                    Deuce: +2 / +1
                  </Badge>
                ) : (
                  <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">
                    Normal: +3 / +0
                  </Badge>
                )}
              </div>
              {isDeuce && (
                <p className="mt-1.5 text-xs text-amber-600">
                  Both players scored 10+. Winner gets 2 pts, loser gets 1 pt.
                </p>
              )}
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              <AlertCircle className="size-4 shrink-0" />
              {error}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!isValid || !hasWinner}>
            Record Score
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
