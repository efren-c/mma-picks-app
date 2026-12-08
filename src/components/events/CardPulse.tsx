import { Users, Flame, Scale } from "lucide-react"
import { Card } from "@/components/ui/card"
import type { CardPulseSummary } from "@/lib/community-trends"

interface CardPulseProps {
    pulse: CardPulseSummary
    dict: {
        cardPulseTitle: string
        activePlayers: string
        activePlayersDesc: string
        biggestConsensus: string
        closestSplit: string
    }
}

export function CardPulse({ pulse, dict }: CardPulseProps) {
    if (pulse.activePlayers === 0) return null

    return (
        <section className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                {dict.cardPulseTitle}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Active Players */}
                <Card className="bg-slate-900/60 border-slate-800 p-4 flex items-center gap-3.5">
                    <div className="p-2.5 rounded-lg bg-slate-800/80 text-slate-300 shrink-0">
                        <Users className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs text-slate-400 font-medium">{dict.activePlayers}</p>
                        <p className="text-xl font-bold text-white leading-tight">{pulse.activePlayers}</p>
                        <p className="text-[11px] text-slate-500 truncate">{dict.activePlayersDesc}</p>
                    </div>
                </Card>

                {/* Biggest Consensus */}
                {pulse.biggestConsensus && (
                    <Card className="bg-slate-900/60 border-slate-800 p-4 flex items-center gap-3.5">
                        <div className="p-2.5 rounded-lg bg-red-500/15 text-red-400 shrink-0">
                            <Flame className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs text-slate-400 font-medium">{dict.biggestConsensus}</p>
                            <p className="text-xl font-bold text-white leading-tight">
                                {pulse.biggestConsensus.percent}%{" "}
                                <span className="text-sm font-semibold text-red-400 truncate">
                                    {pulse.biggestConsensus.favoredFighter}
                                </span>
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                                #{pulse.biggestConsensus.fightOrder} vs {pulse.biggestConsensus.opponent}
                            </p>
                        </div>
                    </Card>
                )}

                {/* Closest Split */}
                {pulse.closestSplit && (
                    <Card className="bg-slate-900/60 border-slate-800 p-4 flex items-center gap-3.5">
                        <div className="p-2.5 rounded-lg bg-amber-500/15 text-amber-400 shrink-0">
                            <Scale className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs text-slate-400 font-medium">{dict.closestSplit}</p>
                            <p className="text-xl font-bold text-white leading-tight">
                                {pulse.closestSplit.percentA}%{" "}
                                <span className="text-xs text-slate-500 font-normal">/</span>{" "}
                                {pulse.closestSplit.percentB}%
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                                #{pulse.closestSplit.fightOrder} {pulse.closestSplit.fighterA} vs {pulse.closestSplit.fighterB}
                            </p>
                        </div>
                    </Card>
                )}
            </div>
        </section>
    )
}
