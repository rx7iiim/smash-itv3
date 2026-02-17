import { useSyncExternalStore } from "react"

// ─── Types ───────────────────────────────────────────────────

export type Participant = {
  id: string
  name: string
  email: string
  level: string
  year: string
}

export type GroupMatch = {
  id: string
  player1Id: string
  player2Id: string
  player1Score: number | null
  player2Score: number | null
  winnerId: string | null
  isDeuce: boolean
  status: "pending" | "completed"
  round: 1 | 2 | 3  // Which game round (1, 2, or 3)
}

export type KnockoutMatch = {
  id: string
  round: number        // 0 = R16, 1 = QF, 2 = SF, 3 = Final
  position: number     // position within the round (0-based)
  player1Id: string | null
  player2Id: string | null
  player1Score: number | null
  player2Score: number | null
  winnerId: string | null
  status: "pending" | "completed"
}

export type TournamentPhase = "registration" | "group" | "knockout" | "finished"

export type GroupStanding = {
  participantId: string
  points: number
  wins: number
  losses: number
  deuceWins: number
  deuceLosses: number
  gamesPlayed: number
  pointDiff: number // total points scored minus total points conceded
}

type TournamentState = {
  participants: Participant[]
  phase: TournamentPhase
  groupMatches: GroupMatch[]
  knockoutMatches: KnockoutMatch[]
  standings: Map<string, GroupStanding>
  knockoutSize: number
  championId: string | null
}

type Listener = () => void

let state: TournamentState = {
  participants: [],
  phase: "registration",
  groupMatches: [],
  knockoutMatches: [],
  standings: new Map(),
  knockoutSize: 16,
  championId: null,
}

const listeners = new Set<Listener>()

function emitChange() {
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: Listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot() {
  return state
}

// ─── CSV Parsing ─────────────────────────────────────────────

function parseCSVLine(line: string): string[] {
  const fields: string[] = []
  let current = ""
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === "," && !inQuotes) {
      fields.push(current.trim())
      current = ""
    } else {
      current += char
    }
  }
  fields.push(current.trim())
  return fields
}

export type CSVParseResult = { added: number; skipped: number; total: number }

export function addParticipantsFromCSV(csvText: string): CSVParseResult {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0)
  if (lines.length < 2) return { added: 0, skipped: 0, total: 0 }

  const headers = parseCSVLine(lines[0]).map((h) =>
    h.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  )

  const nomIdx = headers.findIndex((h) => h === "nom")
  const prenomIdx = headers.findIndex((h) => h.startsWith("prenom"))
  const emailIdx = headers.findIndex(
    (h) => h.includes("e-mail") || h.includes("email") || h.includes("adresse")
  )
  const yearIdx = headers.findIndex((h) => h.includes("annee") || h.includes("scolaire"))
  const levelIdx = headers.findIndex((h) => h.includes("niveau") || h.includes("pingpong"))

  const dataLines = lines.slice(1)
  const seenEmails = new Set<string>(state.participants.map((p) => p.email.toLowerCase()))
  const newParticipants: Participant[] = []

  for (const line of dataLines) {
    const fields = parseCSVLine(line)
    const nom = nomIdx >= 0 ? fields[nomIdx]?.trim() ?? "" : ""
    const prenom = prenomIdx >= 0 ? fields[prenomIdx]?.trim() ?? "" : ""
    const email = emailIdx >= 0 ? (fields[emailIdx]?.trim() ?? "").toLowerCase() : ""
    const year = yearIdx >= 0 ? fields[yearIdx]?.trim() ?? "" : ""
    let level = levelIdx >= 0 ? fields[levelIdx]?.trim() ?? "" : ""
    if (level.includes(",")) level = level.split(",")[0].trim()

    const fullName = `${prenom} ${nom}`.trim()
    if (!fullName) continue

    const dedupeKey = email || fullName.toLowerCase()
    if (email && seenEmails.has(dedupeKey)) continue
    if (!email && state.participants.some((p) => p.name.toLowerCase() === fullName.toLowerCase())) continue
    seenEmails.add(dedupeKey)

    newParticipants.push({
      id: crypto.randomUUID(),
      name: fullName,
      email,
      level,
      year: year.toUpperCase(),
    })
  }

  state = { ...state, participants: [...state.participants, ...newParticipants] }
  emitChange()
  return { added: newParticipants.length, skipped: dataLines.length - newParticipants.length, total: dataLines.length }
}

export function addParticipants(names: string[]) {
  const newParticipants: Participant[] = names
    .map((name) => name.trim())
    .filter((name) => name.length > 0)
    .filter((name) => !state.participants.some((p) => p.name.toLowerCase() === name.toLowerCase()))
    .map((name) => ({ id: crypto.randomUUID(), name, email: "", level: "", year: "" }))

  state = { ...state, participants: [...state.participants, ...newParticipants] }
  emitChange()
  return newParticipants.length
}

export function removeParticipant(id: string) {
  state = { ...state, participants: state.participants.filter((p) => p.id !== id) }
  emitChange()
}

export function clearParticipants() {
  state = { ...state, participants: [], groupMatches: [], knockoutMatches: [], standings: new Map(), phase: "registration", championId: null }
  emitChange()
}

// ─── Phase 1: Group Stage — 3-Regular Random Matching ────────

export function generateGroupMatches(): { success: boolean; matchCount: number } {
  const players = [...state.participants]
  if (players.length < 4) return { success: false, matchCount: 0 }

  // Each player plays exactly 3 matches: one in Game 1, one in Game 2, one in Game 3
  // We generate three 1-regular graphs (perfect matchings) where each player plays once per round
  const allMatches: GroupMatch[] = []
  const playerPairs = new Map<string, Set<string>>() // Track who has played whom
  
  for (const p of players) {
    playerPairs.set(p.id, new Set())
  }

  let previousByePlayer: string | null = null

  // Generate matches for each round (1, 2, 3)
  for (let round = 1; round <= 3; round++) {
    const roundResult = tryBuildPerfectMatching(
      players.map(p => p.id),
      playerPairs,
      previousByePlayer
    )
    
    if (!roundResult) {
      // Failed to generate a valid round, restart
      return generateGroupMatches()
    }

    for (const [a, b] of roundResult.matches) {
      allMatches.push({
        id: crypto.randomUUID(),
        player1Id: a,
        player2Id: b,
        player1Score: null,
        player2Score: null,
        winnerId: null,
        isDeuce: false,
        status: "pending",
        round: round as 1 | 2 | 3,
      })
      
      // Update pairs so they don't play each other again
      playerPairs.get(a)!.add(b)
      playerPairs.get(b)!.add(a)
    }

    previousByePlayer = roundResult.byePlayer
  }

  // Initialize standings
  const standings = new Map<string, GroupStanding>()
  for (const p of players) {
    standings.set(p.id, {
      participantId: p.id,
      points: 0,
      wins: 0,
      losses: 0,
      deuceWins: 0,
      deuceLosses: 0,
      gamesPlayed: 0,
      pointDiff: 0,
    })
  }

  state = { ...state, groupMatches: allMatches, standings, phase: "group" }
  emitChange()
  return { success: true, matchCount: allMatches.length }
}

/**
 * Generate a perfect matching (1-regular graph) where each player plays exactly once
 * and hasn't played their opponent in previous rounds.
 * If odd number of players, one player gets a bye (doesn't play this round).
 */
function tryBuildPerfectMatching(
  playerIds: string[],
  existingPairs: Map<string, Set<string>>,
  previousByePlayer: string | null = null
): { matches: [string, string][]; byePlayer: string | null } | null {
  const n = playerIds.length
  const hasOddPlayer = n % 2 !== 0

  // Try multiple times with different random shuffles
  for (let attempt = 0; attempt < 100; attempt++) {
    const shuffled = [...playerIds].sort(() => Math.random() - 0.5)
    const matches: [string, string][] = []
    const used = new Set<string>()
    let success = true

    // If odd number, one player gets a bye (prefer someone who hasn't had a bye yet)
    let byePlayer: string | null = null
    if (hasOddPlayer) {
      // Try to find a player who can sit out this round
      for (let i = 0; i < n; i++) {
        const candidate = shuffled[i]
        // Prefer players who didn't have a bye in the previous round
        if (candidate !== previousByePlayer) {
          byePlayer = candidate
          used.add(candidate)
          break
        }
      }
      // If all players already had bye, just pick the first unused
      if (!byePlayer) {
        byePlayer = shuffled.find(p => !used.has(p)) || null
        if (byePlayer) used.add(byePlayer)
      }
    }

    for (let i = 0; i < n && success; i++) {
      if (used.has(shuffled[i])) continue

      const player = shuffled[i]
      let opponent: string | null = null

      // Find an opponent this player hasn't faced
      for (let j = i + 1; j < n; j++) {
        const candidate = shuffled[j]
        if (used.has(candidate)) continue
        if (existingPairs.get(player)!.has(candidate)) continue

        opponent = candidate
        break
      }

      if (opponent) {
        matches.push([player, opponent])
        used.add(player)
        used.add(opponent)
      } else {
        success = false
      }
    }

    if (success) {
      return { matches, byePlayer }
    }
  }

  return null
}

// ─── Scoring ─────────────────────────────────────────────────

export function recordGroupResult(matchId: string, p1Score: number, p2Score: number) {
  const match = state.groupMatches.find((m) => m.id === matchId)
  if (!match || match.status === "completed") return

  const winnerId = p1Score > p2Score ? match.player1Id : match.player2Id
  const loserId = p1Score > p2Score ? match.player2Id : match.player1Id
  // Deuce: exactly when both players had a score of 11 at some point,
  // which we detect as: both final scores >= 11
  const isDeuce = p1Score >= 11 && p2Score >= 11
  const winnerPoints = isDeuce ? 2 : 3
  const loserPoints = isDeuce ? 1 : 0

  const winnerScore = Math.max(p1Score, p2Score)
  const loserScore = Math.min(p1Score, p2Score)

  const newStandings = new Map(state.standings)

  const ws = { ...newStandings.get(winnerId)! }
  ws.points += winnerPoints
  ws.wins += 1
  ws.gamesPlayed += 1
  ws.pointDiff += winnerScore - loserScore
  if (isDeuce) ws.deuceWins += 1
  newStandings.set(winnerId, ws)

  const ls = { ...newStandings.get(loserId)! }
  ls.points += loserPoints
  ls.losses += 1
  ls.gamesPlayed += 1
  ls.pointDiff -= winnerScore - loserScore
  if (isDeuce) ls.deuceLosses += 1
  newStandings.set(loserId, ls)

  const newMatches = state.groupMatches.map((m) =>
    m.id === matchId
      ? { ...m, player1Score: p1Score, player2Score: p2Score, winnerId, isDeuce, status: "completed" as const }
      : m
  )

  state = { ...state, groupMatches: newMatches, standings: newStandings }
  emitChange()
}

// ─── Leaderboard ─────────────────────────────────────────────

export function getGroupLeaderboard(): (GroupStanding & { participant: Participant })[] {
  const standings = Array.from(state.standings.values())
  return standings
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points
      if (b.wins !== a.wins) return b.wins - a.wins
      return b.pointDiff - a.pointDiff
    })
    .map((s) => ({
      ...s,
      participant: state.participants.find((p) => p.id === s.participantId)!,
    }))
    .filter((s) => s.participant) // safety
}

// ─── Phase 2: Knockout ──────────────────────────────────────

export function advanceToKnockout() {
  const leaderboard = getGroupLeaderboard()
  const qualifiers = leaderboard.slice(0, state.knockoutSize)

  // Build single-elimination bracket for 16 players (4 rounds)
  // Round 0: R16 (8 matches), Round 1: QF (4), Round 2: SF (2), Round 3: Final (1)
  const totalRounds = Math.ceil(Math.log2(qualifiers.length))
  const firstRoundMatches = Math.pow(2, totalRounds - 1)
  const allMatches: KnockoutMatch[] = []

  // First round with seedings: 1v16, 2v15, 3v14, etc.
  for (let i = 0; i < firstRoundMatches; i++) {
    const p1 = qualifiers[i] ?? null
    const p2 = qualifiers[qualifiers.length - 1 - i] ?? null
    allMatches.push({
      id: crypto.randomUUID(),
      round: 0,
      position: i,
      player1Id: p1?.participantId ?? null,
      player2Id: p2?.participantId ?? null,
      player1Score: null,
      player2Score: null,
      winnerId: null,
      status: "pending",
    })
  }

  // Subsequent rounds (empty slots)
  for (let r = 1; r < totalRounds; r++) {
    const matchesInRound = Math.pow(2, totalRounds - 1 - r)
    for (let i = 0; i < matchesInRound; i++) {
      allMatches.push({
        id: crypto.randomUUID(),
        round: r,
        position: i,
        player1Id: null,
        player2Id: null,
        player1Score: null,
        player2Score: null,
        winnerId: null,
        status: "pending",
      })
    }
  }

  state = { ...state, knockoutMatches: allMatches, phase: "knockout" }
  emitChange()
}

export function recordKnockoutResult(matchId: string, p1Score: number, p2Score: number) {
  const match = state.knockoutMatches.find((m) => m.id === matchId)
  if (!match || match.status === "completed") return

  const winnerId = p1Score > p2Score ? match.player1Id : match.player2Id
  if (!winnerId) return

  const totalRounds = Math.ceil(Math.log2(state.knockoutSize))
  let newMatches = state.knockoutMatches.map((m) =>
    m.id === matchId
      ? { ...m, player1Score: p1Score, player2Score: p2Score, winnerId, status: "completed" as const }
      : m
  )

  // Advance winner to next round
  const nextRound = match.round + 1
  if (nextRound < totalRounds) {
    const nextPosition = Math.floor(match.position / 2)
    const isTopSlot = match.position % 2 === 0 // top match feeds to player1, bottom to player2

    newMatches = newMatches.map((m) => {
      if (m.round === nextRound && m.position === nextPosition) {
        return isTopSlot ? { ...m, player1Id: winnerId } : { ...m, player2Id: winnerId }
      }
      return m
    })
  }

  // Check if this was the final
  let championId = state.championId
  if (nextRound >= totalRounds) {
    championId = winnerId
  }

  state = { ...state, knockoutMatches: newMatches, championId }

  // If champion found, move to finished
  if (championId) {
    state = { ...state, phase: "finished" }
  }

  emitChange()
}

export function getKnockoutMatchesByRound(): Map<number, KnockoutMatch[]> {
  const byRound = new Map<number, KnockoutMatch[]>()
  for (const m of state.knockoutMatches) {
    if (!byRound.has(m.round)) byRound.set(m.round, [])
    byRound.get(m.round)!.push(m)
  }
  // Sort each round by position
  for (const [, matches] of byRound) {
    matches.sort((a, b) => a.position - b.position)
  }
  return byRound
}

export function getRoundName(round: number, totalRounds: number): string {
  const fromFinal = totalRounds - 1 - round
  if (fromFinal === 0) return "Final"
  if (fromFinal === 1) return "Semifinals"
  if (fromFinal === 2) return "Quarterfinals"
  if (fromFinal === 3) return "Round of 16"
  return `Round ${round + 1}`
}

// ─── Utility ─────────────────────────────────────────────────

export function getParticipantById(id: string | null): Participant | undefined {
  if (!id) return undefined
  return state.participants.find((p) => p.id === id)
}

export function setPhase(phase: TournamentPhase) {
  state = { ...state, phase }
  emitChange()
}

export function resetTournament() {
  state = {
    participants: [],
    phase: "registration",
    groupMatches: [],
    knockoutMatches: [],
    standings: new Map(),
    knockoutSize: 16,
    championId: null,
  }
  emitChange()
}

// ─── Hooks ───────────────────────────────────────────────────

export function useTournament() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
