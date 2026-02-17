"use client"

import { useState, useRef, useCallback } from "react"
import {
  useTournament,
  addParticipants,
  addParticipantsFromCSV,
  removeParticipant,
  clearParticipants,
  generateGroupMatches,
} from "@/lib/tournament-store"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import {
  Upload,
  UserPlus,
  X,
  Trash2,
  ClipboardPaste,
  Users,
  FileSpreadsheet,
  GraduationCap,
  Zap,
  Play,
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

function getLevelColor(level: string) {
  const l = level.toLowerCase()
  if (l.includes("avanc")) return "bg-amber-100 text-amber-700 border-amber-200"
  if (l.includes("interm")) return "bg-primary/10 text-primary border-primary/20"
  if (l.includes("debut")) return "bg-secondary text-secondary-foreground border-border"
  return "bg-muted text-muted-foreground border-border"
}

function getLevelLabel(level: string) {
  const l = level.toLowerCase()
  if (l.includes("avanc")) return "Advanced"
  if (l.includes("interm")) return "Intermediate"
  if (l.includes("debut")) return "Beginner"
  return level || "N/A"
}

export function ParticipantsPanel() {
  const { participants, phase } = useTournament()
  const [textInput, setTextInput] = useState("")
  const [singleName, setSingleName] = useState("")
  const [filterLevel, setFilterLevel] = useState<string>("all")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const isLocked = phase !== "registration"

  const handleAddFromText = useCallback(() => {
    if (!textInput.trim()) return
    const lines = textInput.trim().split(/\r?\n/)
    const firstLine = lines[0] || ""
    const looksLikeCSV =
      firstLine.toLowerCase().includes("nom") ||
      firstLine.toLowerCase().includes("email") ||
      firstLine.toLowerCase().includes("prenom")

    if (looksLikeCSV && lines.length > 1) {
      const result = addParticipantsFromCSV(textInput)
      if (result.added > 0) {
        toast.success(
          `Added ${result.added} participant${result.added > 1 ? "s" : ""}${result.skipped > 0 ? ` (${result.skipped} duplicates skipped)` : ""}`
        )
        setTextInput("")
      } else {
        toast.info(`No new participants added (${result.skipped} duplicates skipped)`)
      }
    } else {
      const names = textInput.split(/[\n,;]+/).map((n) => n.trim()).filter(Boolean)
      const added = addParticipants(names)
      if (added > 0) {
        toast.success(`Added ${added} participant${added > 1 ? "s" : ""}`)
        setTextInput("")
      } else {
        toast.info("No new participants to add (duplicates skipped)")
      }
    }
  }, [textInput])

  const handleAddSingle = useCallback(() => {
    if (!singleName.trim()) return
    const added = addParticipants([singleName])
    if (added > 0) {
      toast.success(`Added ${singleName.trim()}`)
      setSingleName("")
    } else {
      toast.info("Participant already exists")
    }
  }, [singleName])

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      const text = event.target?.result as string
      if (text.toLowerCase().includes("nom") && text.toLowerCase().includes("prenom")) {
        const result = addParticipantsFromCSV(text)
        if (result.added > 0) {
          toast.success(`Imported ${result.added} participant${result.added > 1 ? "s" : ""} from ${file.name}${result.skipped > 0 ? ` (${result.skipped} duplicates skipped)` : ""}`)
        } else {
          toast.info("No new participants found in file")
        }
      } else {
        const names = text.split(/[\n,;\r]+/).map((n) => n.trim()).filter(Boolean)
        const added = addParticipants(names)
        if (added > 0) {
          toast.success(`Added ${added} participant${added > 1 ? "s" : ""} from file`)
        } else {
          toast.info("No new participants found in file")
        }
      }
    }
    reader.readAsText(file)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }, [])

  const handlePaste = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text) {
        setTextInput(text)
        toast.info("Pasted from clipboard - click Import to add participants")
      }
    } catch {
      toast.error("Unable to read clipboard. Please paste manually.")
    }
  }, [])

  const handleStartTournament = useCallback(() => {
    const result = generateGroupMatches()
    if (result.success) {
      toast.success(`Tournament started! ${result.matchCount} group matches generated (3 per player).`)
    } else {
      toast.error("Failed to generate matches. Please try again.")
    }
  }, [])

  const levelCounts = participants.reduce<Record<string, number>>((acc, p) => {
    const key = getLevelLabel(p.level)
    acc[key] = (acc[key] || 0) + 1
    return acc
  }, {})

  const filteredParticipants =
    filterLevel === "all"
      ? participants
      : participants.filter((p) => getLevelLabel(p.level) === filterLevel)

  return (
    <div className="flex flex-col gap-6">
      {/* Start Tournament Button */}
      {!isLocked && participants.length >= 4 && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex flex-col items-center gap-4 py-6 sm:flex-row sm:justify-between">
            <div>
              <h3 className="font-[family-name:var(--font-heading)] text-lg font-bold text-foreground">
                Ready to start?
              </h3>
              <p className="text-sm text-muted-foreground">
                {participants.length} players registered. Each player will be assigned 3 random opponents.
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="lg" className="gap-2 text-base">
                  <Play className="size-5" />
                  Start Group Stage
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Start the Group Stage?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will randomly assign 3 opponents to each of the {participants.length} players.
                    You will not be able to add or remove players after starting. 
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleStartTournament}>
                    Start Tournament
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      )}

      {isLocked && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="py-4">
            <p className="text-center text-sm font-medium text-primary">
              Registration is closed. Tournament is in progress.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Add Single Participant */}
      {!isLocked && (
        <>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <UserPlus className="size-4 text-primary" />
                Add Participant
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  handleAddSingle()
                }}
                className="flex gap-2"
              >
                <Input
                  placeholder="Enter participant name..."
                  value={singleName}
                  onChange={(e) => setSingleName(e.target.value)}
                  className="flex-1"
                />
                <Button type="submit" size="sm" disabled={!singleName.trim()}>
                  Add
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <FileSpreadsheet className="size-4 text-primary" />
                Import from Spreadsheet
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <p className="text-xs text-muted-foreground">
                Upload a CSV file or paste spreadsheet data. Auto-detects columns (Nom, Prenom, Email, Niveau) and deduplicates by email.
              </p>
              <Textarea
                placeholder={"Paste CSV data or names here...\n\nSupported formats:\n- CSV with headers (Nom, Prenom, Email, etc.)\n- Plain names (one per line, or comma-separated)"}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                rows={5}
                className="resize-none font-mono text-xs"
              />
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={handleAddFromText} disabled={!textInput.trim()} className="gap-1.5">
                  <Users className="size-3.5" />
                  Import
                </Button>
                <Button size="sm" variant="outline" onClick={handlePaste} className="gap-1.5">
                  <ClipboardPaste className="size-3.5" />
                  Paste
                </Button>
                <Button size="sm" variant="outline" onClick={() => fileInputRef.current?.click()} className="gap-1.5">
                  <Upload className="size-3.5" />
                  Upload CSV
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.txt,.tsv"
                  onChange={handleFileUpload}
                  className="hidden"
                  aria-label="Upload participant list file"
                />
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Participant List */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Users className="size-4 text-primary" />
                Participants
                <Badge variant="secondary" className="ml-1">
                  {participants.length}
                </Badge>
              </CardTitle>
              {!isLocked && participants.length > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    clearParticipants()
                    toast.success("All participants cleared")
                  }}
                  className="gap-1.5 text-destructive hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                  Clear All
                </Button>
              )}
            </div>

            {participants.length > 0 && Object.keys(levelCounts).length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setFilterLevel("all")}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                    filterLevel === "all"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  All ({participants.length})
                </button>
                {Object.entries(levelCounts).map(([level, count]) => (
                  <button
                    key={level}
                    onClick={() => setFilterLevel(filterLevel === level ? "all" : level)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                      filterLevel === level
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:bg-secondary"
                    }`}
                  >
                    {level} ({count})
                  </button>
                ))}
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {participants.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border py-8 text-center">
              <Users className="size-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">No participants yet</p>
              <p className="text-xs text-muted-foreground/70">
                Add names above or upload a CSV file to get started
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2 max-h-[500px] overflow-y-auto pr-1">
              {filteredParticipants.map((p) => (
                <div
                  key={p.id}
                  className="group flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 transition-colors hover:bg-secondary/50"
                >
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {p.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium text-foreground">{p.name}</span>
                    {p.email && (
                      <span className="truncate text-[11px] text-muted-foreground">{p.email}</span>
                    )}
                  </div>
                  {p.level && (
                    <span className={`flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${getLevelColor(p.level)}`}>
                      <Zap className="size-2.5" />
                      {getLevelLabel(p.level)}
                    </span>
                  )}
                  {p.year && (
                    <span className="flex shrink-0 items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      <GraduationCap className="size-2.5" />
                      {p.year}
                    </span>
                  )}
                  {!isLocked && (
                    <button
                      onClick={() => {
                        removeParticipant(p.id)
                        toast.success(`Removed ${p.name}`)
                      }}
                      className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground opacity-0 transition-all hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                      aria-label={`Remove ${p.name}`}
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
