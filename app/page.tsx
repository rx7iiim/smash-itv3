"use client"

import { useState, useEffect, useRef } from "react"
import { TournamentHeader } from "@/components/tournament-header"
import { ParticipantsPanel } from "@/components/participants-panel"
import { MatchCenter } from "@/components/match-center"
import { LeaderboardPanel } from "@/components/leaderboard-panel"
import { KnockoutBracket } from "@/components/knockout-bracket"
import { useTournament, getParticipantById } from "@/lib/tournament-store"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Users, Swords, BarChart3, Trophy } from "lucide-react"

export default function TournamentPage() {
  const { phase, championId } = useTournament()

  // Determine default tab based on phase
  const defaultTab = phase === "registration"
    ? "participants"
    : phase === "group"
    ? "matches"
    : phase === "knockout" || phase === "finished"
    ? "bracket"
    : "participants"

  const [activeTab, setActiveTab] = useState(defaultTab)
  const prevPhaseRef = useRef(phase)

  // Auto-switch tab when phase transitions
  useEffect(() => {
    if (prevPhaseRef.current !== phase) {
      prevPhaseRef.current = phase
      if (phase === "group") setActiveTab("matches")
      else if (phase === "knockout") setActiveTab("bracket")
      else if (phase === "finished") setActiveTab("bracket")
      else if (phase === "registration") setActiveTab("participants")
    }
  }, [phase])

  const champion = championId ? getParticipantById(championId) : null

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <TournamentHeader />

      {/* Hero Banner */}
      <div className="relative overflow-hidden border-b border-border bg-card">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,var(--color-primary)/0.08,transparent_60%)]" />
        <div className="relative mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 py-8 text-center md:px-6 md:py-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            {phase === "registration" && "Registration Open"}
            {phase === "group" && "Group Stage in Progress"}
            {phase === "knockout" && "Championship Knockout"}
            {phase === "finished" && "Tournament Complete"}
          </div>
          <img src="/Group 5.svg" alt="Smash IT Logo" className="h-32 w-auto md:h-40 lg:h-48" />
          <p className="max-w-lg text-sm text-muted-foreground text-pretty md:text-base">
            {phase === "registration" &&
              "Add your participants, then start the group stage where each player faces 3 random opponents."}
            {phase === "group" &&
              "Record match scores for the group stage. Normal win: +3/+0. Deuce (11-11): +2/+1."}
            {phase === "knockout" &&
              "The top 16 players compete in a single-elimination bracket. Winner takes all."}
            {phase === "finished" && champion &&
              `${champion.name} has won the Smash IT 3 Championship!`}
          </p>

          {/* Event Info Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
              <svg viewBox="0 0 16 16" fill="currentColor" className="size-3">
                <path d="M4 2a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H4zm0 1h8a1 1 0 0 1 1 1v1H3V4a1 1 0 0 1 1-1z" />
              </svg>
              17, 18 February 2026
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
              <svg viewBox="0 0 16 16" fill="currentColor" className="size-3">
                <path d="M8 1a5 5 0 0 0-5 5c0 3.53 4.45 8.38 4.64 8.6a.5.5 0 0 0 .72 0C8.55 14.38 13 9.53 13 6a5 5 0 0 0-5-5zm0 7a2 2 0 1 1 0-4 2 2 0 0 1 0 4z" />
              </svg>
              Library, 2nd Floor
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              Have fun and win prizes
            </span>
          </div>
        </div>
      </div>

      {/* Main Content with Tabs */}
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 md:px-6 md:py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col gap-4">
          <TabsList className="mx-auto w-fit">
            <TabsTrigger value="participants" className="gap-1.5 px-3 md:px-4">
              <Users className="size-4" />
              <span className="hidden sm:inline">Participants</span>
            </TabsTrigger>
            {phase !== "registration" && (
              <TabsTrigger value="matches" className="gap-1.5 px-3 md:px-4">
                <Swords className="size-4" />
                <span className="hidden sm:inline">Match Center</span>
              </TabsTrigger>
            )}
            {phase !== "registration" && (
              <TabsTrigger value="leaderboard" className="gap-1.5 px-3 md:px-4">
                <BarChart3 className="size-4" />
                <span className="hidden sm:inline">Leaderboard</span>
              </TabsTrigger>
            )}
            {(phase === "knockout" || phase === "finished") && (
              <TabsTrigger value="bracket" className="gap-1.5 px-3 md:px-4">
                <Trophy className="size-4" />
                <span className="hidden sm:inline">Bracket</span>
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="participants">
            <ParticipantsPanel />
          </TabsContent>

          {phase !== "registration" && (
            <TabsContent value="matches">
              <MatchCenter />
            </TabsContent>
          )}

          {phase !== "registration" && (
            <TabsContent value="leaderboard">
              <LeaderboardPanel />
            </TabsContent>
          )}

          {(phase === "knockout" || phase === "finished") && (
            <TabsContent value="bracket">
              <KnockoutBracket />
            </TabsContent>
          )}
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card px-4 py-4 text-center text-xs text-muted-foreground">
        <p>Smash IT 3 - Ping Pong Tournament Manager</p>
      </footer>
    </div>
  )
}
