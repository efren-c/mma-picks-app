"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ChevronDown, Check, X, Trophy, Users, Sparkles } from "lucide-react"
import { Card } from "@/components/ui/card"
import { PickForm } from "@/components/PickForm"
import { getUserPick } from "@/app/actions"
import type { FightCommunityTrends } from "@/lib/community-trends"

interface FightRowProps {
    fight: {
        id: string
        fighterA: string
        fighterB: string
        order: number
        scheduledRounds: number
        winner: string | null
        method: string | null
        round: number | null
    }
    userPick?: {
        winner: string
        method: string
        round: number
        points: number | null
    } | null
    communityTrends?: FightCommunityTrends | null
    eventDate: Date
    isEventCompleted?: boolean
    dict: any // Type this properly if possible, or use explicit interface
}

export function FightRow({ fight, userPick: initialUserPick, communityTrends, eventDate, isEventCompleted = false, dict }: FightRowProps) {
    const [isExpanded, setIsExpanded] = useState(false)
    const [showCommunityPicks, setShowCommunityPicks] = useState(false)
    const [existingPick, setExistingPick] = useState<any>(initialUserPick || null)
    const [isLoading, setIsLoading] = useState(false)
    const [hasLoadedPick, setHasLoadedPick] = useState(initialUserPick !== undefined)

    const isLocked = new Date() > new Date(eventDate)

    const handleExpand = async () => {
        const newExpandedState = !isExpanded
        setIsExpanded(newExpandedState)

        // Only fetch pick when expanding and haven't loaded it yet
        if (newExpandedState && !hasLoadedPick) {
            setIsLoading(true)
            try {
                const pick = await getUserPick(fight.id)
                setExistingPick(pick)
                setHasLoadedPick(true)
            } catch (error) {
                console.error("Error loading pick:", error)
            } finally {
                setIsLoading(false)
            }
        }
    }

    const hasFightResult = fight.winner && fight.method && fight.round !== null
    const hasUserPick = existingPick !== null

    // Resolve fight winner from 'A'/'B' to actual fighter name
    const actualWinner = fight.winner === 'A'
        ? fight.fighterA
        : fight.winner === 'B'
            ? fight.fighterB
            : fight.winner

    // Resolve pick winner from 'A'/'B' to actual fighter name
    const pickWinnerName = existingPick?.winner === 'A'
        ? fight.fighterA
        : existingPick?.winner === 'B'
            ? fight.fighterB
            : existingPick?.winner

    const isCorrectPick = hasUserPick && hasFightResult && pickWinnerName === actualWinner
    const points = existingPick?.points || 0

    // Determine if the user made a contrarian pick (< 25% of community) once locked
    const userSide: 'A' | 'B' | null = hasUserPick
        ? (existingPick?.winner === 'B' || existingPick?.winner === fight.fighterB ? 'B' : 'A')
        : null
    const userSidePercent = userSide && communityTrends
        ? (userSide === 'A' ? communityTrends.fighterAPercent : communityTrends.fighterBPercent)
        : null
    const isContrarian =
        isLocked &&
        communityTrends !== null &&
        communityTrends !== undefined &&
        communityTrends.totalPicks >= 2 &&
        userSidePercent !== null &&
        userSidePercent < 25

    const trendsDict = dict.communityTrends

    // Format method display
    const formatMethod = (method: string | null) => {
        if (!method) return ''
        if (method === 'KO') return 'KO/TKO'
        if (method === 'SUB') return dict.pickForm.submission
        if (method === 'DEC') return dict.pickForm.decision
        return method
    }

    // Get winner name
    const getWinnerName = (winner: string | null) => {
        if (!winner) return ''
        if (winner === 'DRAW') return 'Draw'
        return winner === 'A' ? fight.fighterA : fight.fighterB
    }

    return (
        <Card className={`overflow-hidden border-slate-800 ${hasFightResult && hasUserPick
            ? fight.winner === 'DRAW'
                ? 'bg-amber-900/10 border-amber-800/50'
                : isCorrectPick
                    ? 'bg-green-900/10 border-green-800/50'
                    : 'bg-red-900/10 border-red-800/50'
            : 'bg-slate-900/40'
            }`}>
            <div
                className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-800/50 transition-colors"
                onClick={handleExpand}
            >
                <div className="flex items-center flex-1 gap-4">
                    <span className="text-slate-500 font-mono text-sm w-6">#{fight.order}</span>

                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 flex-1 max-w-2xl">
                        <span className={`text-lg font-semibold text-right ${hasFightResult && fight.winner === 'A' ? 'text-green-400' : 'text-white'
                            }`}>
                            {fight.fighterA}
                        </span>
                        <span className="text-slate-500 text-sm px-2">vs</span>
                        <span className={`text-lg font-semibold text-left ${hasFightResult && fight.winner === 'B' ? 'text-green-400' : 'text-white'
                            }`}>
                            {fight.fighterB}
                        </span>
                    </div>

                    {/* Result and Score Indicators */}
                    <div className="flex items-center gap-2 flex-wrap justify-end">
                        {isContrarian && trendsDict && (
                            <span className="inline-flex items-center gap-1 bg-purple-500/15 text-purple-300 border border-purple-500/30 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                                <Sparkles className="w-3 h-3" />
                                {trendsDict.contrarian.replace('{percent}', String(userSidePercent))}
                            </span>
                        )}
                        {hasFightResult && hasUserPick && (
                            <>
                                {fight.winner === 'DRAW' ? (
                                    <div className="flex items-center gap-2 mr-4 bg-amber-600/20 px-3 py-1 rounded-full">
                                        <span className="text-sm font-bold text-amber-500">Draw</span>
                                    </div>
                                ) : isCorrectPick ? (
                                    <div className="flex items-center gap-2 mr-4 bg-green-600/20 px-3 py-1 rounded-full">
                                        <Check className="w-4 h-4 text-green-400" />
                                        <span className="text-sm font-bold text-green-400">+{points} pts</span>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2 mr-4 bg-red-600/20 px-3 py-1 rounded-full">
                                        <X className="w-4 h-4 text-red-400" />
                                        <span className="text-sm font-bold text-red-400">0 pts</span>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>

                <div className="flex items-center text-slate-400">
                    <span className="mr-4 text-sm hidden sm:inline-block">
                        {isLocked
                            ? (existingPick ? dict.fightRow.viewPick : dict.fightRow.locked)
                            : (existingPick ? dict.pickForm.updatePick : dict.fightRow.makePick)
                        }
                    </span>
                    <motion.div
                        animate={{ rotate: isExpanded ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                    >
                        <ChevronDown className="w-5 h-5" />
                    </motion.div>
                </div>
            </div>

            <AnimatePresence>
                {isExpanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                    >
                        <div className="p-6 border-t border-slate-800 bg-slate-900/60 space-y-4">
                            {/* Fight Result Display */}
                            {hasFightResult && (
                                <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700">
                                    <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">{dict.fightRow.officialResult}</p>
                                    <p className="text-white font-semibold">
                                        {fight.winner === 'DRAW' ? (
                                            "Fight ended in a Draw"
                                        ) : (
                                            <>{getWinnerName(fight.winner)} {dict.fightRow.winsVia} {formatMethod(fight.method)}
                                            {fight.method !== 'DEC' && fight.round && ` (${dict.fightRow.round} ${fight.round})`}</>
                                        )}
                                    </p>
                                </div>
                            )}

                            {/* Pick Form */}
                            {isLoading ? (
                                <div className="text-center text-slate-400 py-8">{dict.fightRow.loading}</div>
                            ) : (
                                <PickForm
                                    fightId={fight.id}
                                    fighterA={fight.fighterA}
                                    fighterB={fight.fighterB}
                                    scheduledRounds={fight.scheduledRounds}
                                    existingPick={existingPick}
                                    isLocked={isLocked}
                                    isEventCompleted={isEventCompleted}
                                    dict={dict}
                                    onPickSaved={(pick) => setExistingPick(pick)}
                                />
                            )}

                            {/* Community Pick Trends (strictly visible only when locked) */}
                            {isLocked && communityTrends && communityTrends.totalPicks > 0 && trendsDict && (
                                <div className="pt-4 border-t border-slate-800 space-y-3">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                            <Users className="w-3.5 h-3.5 text-slate-400" />
                                            {trendsDict.communityPicks}
                                        </span>
                                        <span className="text-xs text-slate-500">
                                            {communityTrends.totalPicks === 1
                                                ? trendsDict.pickCountSingular
                                                : trendsDict.picksCount.replace('{count}', String(communityTrends.totalPicks))}
                                        </span>
                                    </div>

                                    {/* Winner Split Bar */}
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between text-xs font-medium">
                                            <span className="text-red-400 truncate max-w-[45%]">
                                                {fight.fighterA} · {communityTrends.fighterAPercent}%
                                            </span>
                                            <span className="text-blue-400 truncate max-w-[45%] text-right">
                                                {communityTrends.fighterBPercent}% · {fight.fighterB}
                                            </span>
                                        </div>
                                        <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden flex">
                                            {communityTrends.fighterAPercent > 0 && (
                                                <div
                                                    className="bg-red-500 h-full transition-all duration-300"
                                                    style={{ width: `${communityTrends.fighterAPercent}%` }}
                                                />
                                            )}
                                            {communityTrends.fighterBPercent > 0 && (
                                                <div
                                                    className="bg-blue-500 h-full transition-all duration-300"
                                                    style={{ width: `${communityTrends.fighterBPercent}%` }}
                                                />
                                            )}
                                        </div>
                                    </div>

                                    {/* Method Breakdown + Consensus */}
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            <span className="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700/70 text-slate-300">
                                                KO/TKO {communityTrends.methods.KO}%
                                            </span>
                                            <span className="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700/70 text-slate-300">
                                                {dict.pickForm.submission} {communityTrends.methods.SUB}%
                                            </span>
                                            <span className="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700/70 text-slate-300">
                                                {dict.pickForm.decision} {communityTrends.methods.DEC}%
                                            </span>
                                        </div>

                                        {communityTrends.consensusPick && (
                                            <span className="text-slate-400">
                                                <span className="text-slate-500">{trendsDict.consensus}:</span>{" "}
                                                <span className="text-slate-200 font-medium">
                                                    {communityTrends.consensusPick.side === 'A' ? fight.fighterA : fight.fighterB}
                                                </span>{" "}
                                                {trendsDict.via} {formatMethod(communityTrends.consensusPick.method)}
                                                {communityTrends.consensusPick.method !== 'DEC' &&
                                                    ` (${trendsDict.roundShort.replace('{round}', String(communityTrends.consensusPick.round))})`}
                                            </span>
                                        )}
                                    </div>

                                    {/* Expandable "Who Picked Who" Roster */}
                                    <div>
                                        <button
                                            type="button"
                                            onClick={() => setShowCommunityPicks(prev => !prev)}
                                            className="text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-800/70 hover:bg-slate-800 border border-slate-700/60 transition-colors"
                                        >
                                            <Users className="w-3.5 h-3.5" />
                                            <span>
                                                {showCommunityPicks
                                                    ? trendsDict.hidePicks
                                                    : trendsDict.seePicks.replace('{count}', String(communityTrends.totalPicks))}
                                            </span>
                                            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showCommunityPicks ? 'rotate-180' : ''}`} />
                                        </button>

                                        {showCommunityPicks && (
                                            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                {(['A', 'B'] as const).map((side) => {
                                                    const fighterName = side === 'A' ? fight.fighterA : fight.fighterB
                                                    const sidePicks = communityTrends.picks.filter(p => p.side === side)
                                                    return (
                                                        <div
                                                            key={side}
                                                            className="rounded-lg bg-slate-950/60 border border-slate-800/80 p-3 space-y-2"
                                                        >
                                                            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                                                                <span className={`text-xs font-semibold truncate ${side === 'A' ? 'text-red-400' : 'text-blue-400'}`}>
                                                                    {fighterName}
                                                                </span>
                                                                <span className="text-[11px] text-slate-500">
                                                                    {sidePicks.length}
                                                                </span>
                                                            </div>
                                                            {sidePicks.length === 0 ? (
                                                                <p className="text-xs text-slate-600 italic">{trendsDict.noPicksForFighter}</p>
                                                            ) : (
                                                                <ul className="space-y-1.5">
                                                                    {sidePicks.map((p, idx) => (
                                                                        <li
                                                                            key={`${p.username}-${idx}`}
                                                                            className={`flex items-center justify-between text-xs px-2 py-1 rounded ${
                                                                                p.points === 10
                                                                                    ? 'bg-emerald-500/10 border border-emerald-500/30'
                                                                                    : p.isCurrentUser
                                                                                        ? 'bg-slate-800/70'
                                                                                        : ''
                                                                            }`}
                                                                        >
                                                                            <span className="font-medium text-slate-200 truncate mr-2">
                                                                                {p.username}
                                                                                {p.isCurrentUser && (
                                                                                    <span className="ml-1 text-[10px] text-slate-400">
                                                                                        ({trendsDict.you})
                                                                                    </span>
                                                                                )}
                                                                            </span>
                                                                            <div className="flex items-center gap-1.5 shrink-0 text-[11px] text-slate-400">
                                                                                <span>
                                                                                    {p.method === 'KO' ? 'KO' : p.method}
                                                                                    {p.method !== 'DEC' ? ` ${trendsDict.roundShort.replace('{round}', String(p.round))}` : ''}
                                                                                </span>
                                                                                {p.points === 10 && (
                                                                                    <span className="inline-flex items-center gap-0.5 text-emerald-400 font-semibold">
                                                                                        <Trophy className="w-3 h-3" />
                                                                                        {trendsDict.flawless}
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            )}
                                                        </div>
                                                    )
                                                })}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </Card>
    )
}
