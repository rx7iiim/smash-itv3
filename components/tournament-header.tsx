"use client"

import { useTournament, resetTournament } from "@/lib/tournament-store"
import type { TournamentPhase } from "@/lib/tournament-store"
import { RotateCcw, Check, UserPlus, Swords, Trophy, Crown } from "lucide-react"
import { Button } from "@/components/ui/button"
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

const phases: { key: TournamentPhase; label: string; icon: React.ElementType }[] = [
  { key: "registration", label: "Registration", icon: UserPlus },
  { key: "group", label: "Group Stage", icon: Swords },
  { key: "knockout", label: "Knockout", icon: Trophy },
  { key: "finished", label: "Champion", icon: Crown },
]

function getPhaseIndex(phase: TournamentPhase) {
  return phases.findIndex((p) => p.key === phase)
}

export function TournamentHeader() {
  const { participants, groupMatches, phase } = useTournament()
  const completedMatches = groupMatches.filter((m) => m.status === "completed").length
  const currentIdx = getPhaseIndex(phase)

  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-6">
        {/* Logos */}
        <div className="flex items-center gap-3">
          <img src="/images__3_-removebg-preview 1.svg" alt="Smash IT Logo" className="h-10 w-auto" />
          <img src="/Group 5.svg" alt="Smash IT Logo" className="h-10 w-auto" />
          <div>
            <h1 className="font-[family-name:var(--font-heading)] text-xl font-bold tracking-tight text-foreground md:text-2xl">
              Smash IT
            </h1>
            <p className="text-xs text-muted-foreground">
              Ping Pong Tournament Manager
            </p>
          </div>
        </div>

        {/* Header stats + reset */}
        <div className="flex items-center gap-3 md:gap-4">
          <div className="hidden items-center gap-4 text-sm md:flex">
            <div className="flex items-center gap-1.5">
              <span className="text-muted-foreground">Players</span>
              <span className="inline-flex min-w-6 items-center justify-center rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-semibold text-primary">
                {participants.length}
              </span>
            </div>
            {phase !== "registration" && (
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Matches</span>
                <span className="inline-flex min-w-6 items-center justify-center rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-semibold text-primary">
                  {completedMatches}/{groupMatches.length}
                </span>
              </div>
            )}
          </div>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5">
                <RotateCcw className="size-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Reset Tournament?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will clear all participants, matches, and scores. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={resetTournament}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Reset Everything
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Phase Stepper */}
      <div className="mx-auto max-w-7xl px-4 pb-4 md:px-6">
        <div className="flex items-center gap-1">
          {phases.map((p, idx) => {
            const Icon = p.icon
            const isDone = idx < currentIdx
            const isCurrent = idx === currentIdx
            const isFuture = idx > currentIdx

            return (
              <div key={p.key} className="flex flex-1 items-center gap-1">
                <div
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    isCurrent
                      ? "border-primary bg-primary text-primary-foreground"
                      : isDone
                      ? "border-primary/30 bg-primary/10 text-primary"
                      : "border-border bg-muted text-muted-foreground"
                  }`}
                >
                  {isDone ? (
                    <Check className="size-3" />
                  ) : (
                    <Icon className="size-3" />
                  )}
                  <span className="hidden sm:inline">{p.label}</span>
                </div>
                {idx < phases.length - 1 && (
                  <div
                    className={`hidden h-px flex-1 sm:block ${
                      idx < currentIdx ? "bg-primary" : "bg-border"
                    }`}
                  />
                )}
              </div>
            )
          })}
        </div>
      </div>
    </header>
  )
}
