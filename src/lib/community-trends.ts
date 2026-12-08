export interface CommunityPickItem {
    username: string
    side: 'A' | 'B'
    method: string
    round: number
    points: number | null
    isCurrentUser: boolean
}

export interface FightCommunityTrends {
    totalPicks: number
    fighterACount: number
    fighterBCount: number
    fighterAPercent: number
    fighterBPercent: number
    methods: {
        KO: number
        SUB: number
        DEC: number
    }
    consensusPick: {
        side: 'A' | 'B'
        method: string
        round: number
        count: number
        percent: number
    } | null
    picks: CommunityPickItem[]
}

export interface CardPulseSummary {
    activePlayers: number
    biggestConsensus: {
        fightOrder: number
        favoredFighter: string
        opponent: string
        percent: number
    } | null
    closestSplit: {
        fightOrder: number
        fighterA: string
        fighterB: string
        percentA: number
        percentB: number
    } | null
}

interface FightInput {
    id: string
    fighterA: string
    fighterB: string
    order: number
}

interface RawPickInput {
    fightId: string
    winner: string
    method: string
    round: number
    points: number | null
    user: {
        id: string
        username: string
    }
}

/**
 * Computes per-fight community pick trends and overall card pulse metrics
 * from locked event picks.
 */
export function computeEventCommunityTrends(
    fights: FightInput[],
    rawPicks: RawPickInput[],
    currentUserId?: string
): {
    byFight: Record<string, FightCommunityTrends>
    pulse: CardPulseSummary
} {
    const uniqueUsers = new Set<string>()
    const picksByFight = new Map<string, RawPickInput[]>()

    for (const pick of rawPicks) {
        uniqueUsers.add(pick.user.id)
        const list = picksByFight.get(pick.fightId) ?? []
        list.push(pick)
        picksByFight.set(pick.fightId, list)
    }

    const byFight: Record<string, FightCommunityTrends> = {}
    let biggestConsensus: CardPulseSummary['biggestConsensus'] = null
    let closestSplit: CardPulseSummary['closestSplit'] = null
    let smallestDiff = Infinity

    for (const fight of fights) {
        const fightPicks = picksByFight.get(fight.id) ?? []
        const total = fightPicks.length

        if (total === 0) {
            byFight[fight.id] = {
                totalPicks: 0,
                fighterACount: 0,
                fighterBCount: 0,
                fighterAPercent: 0,
                fighterBPercent: 0,
                methods: { KO: 0, SUB: 0, DEC: 0 },
                consensusPick: null,
                picks: [],
            }
            continue
        }

        let fighterACount = 0
        let fighterBCount = 0
        let koCount = 0
        let subCount = 0
        let decCount = 0
        const exactComboCounts = new Map<string, { side: 'A' | 'B'; method: string; round: number; count: number }>()
        const formattedPicks: CommunityPickItem[] = []

        for (const pick of fightPicks) {
            const side: 'A' | 'B' =
                pick.winner === 'B' || pick.winner === fight.fighterB ? 'B' : 'A'

            if (side === 'A') fighterACount++
            else fighterBCount++

            if (pick.method === 'KO') koCount++
            else if (pick.method === 'SUB') subCount++
            else if (pick.method === 'DEC') decCount++

            const comboRound = pick.method === 'DEC' ? 0 : pick.round
            const comboKey = `${side}|${pick.method}|${comboRound}`
            const existing = exactComboCounts.get(comboKey)
            if (existing) {
                existing.count++
            } else {
                exactComboCounts.set(comboKey, {
                    side,
                    method: pick.method,
                    round: pick.round,
                    count: 1,
                })
            }

            formattedPicks.push({
                username: pick.user.username,
                side,
                method: pick.method,
                round: pick.round,
                points: pick.points,
                isCurrentUser: currentUserId ? pick.user.id === currentUserId : false,
            })
        }

        // Sort picks: current user first, then highest points, then alphabetically
        formattedPicks.sort((a, b) => {
            if (a.isCurrentUser !== b.isCurrentUser) return a.isCurrentUser ? -1 : 1
            const ptsA = a.points ?? -1
            const ptsB = b.points ?? -1
            if (ptsA !== ptsB) return ptsB - ptsA
            return a.username.localeCompare(b.username)
        })

        const fighterAPercent = Math.round((fighterACount / total) * 100)
        const fighterBPercent = 100 - fighterAPercent

        let topCombo: FightCommunityTrends['consensusPick'] = null
        for (const combo of exactComboCounts.values()) {
            if (!topCombo || combo.count > topCombo.count) {
                topCombo = {
                    ...combo,
                    percent: Math.round((combo.count / total) * 100),
                }
            }
        }

        byFight[fight.id] = {
            totalPicks: total,
            fighterACount,
            fighterBCount,
            fighterAPercent,
            fighterBPercent,
            methods: {
                KO: Math.round((koCount / total) * 100),
                SUB: Math.round((subCount / total) * 100),
                DEC: Math.round((decCount / total) * 100),
            },
            consensusPick: topCombo,
            picks: formattedPicks,
        }

        const favoredIsA = fighterAPercent >= fighterBPercent
        const topPercent = favoredIsA ? fighterAPercent : fighterBPercent
        if (!biggestConsensus || topPercent > biggestConsensus.percent) {
            biggestConsensus = {
                fightOrder: fight.order,
                favoredFighter: favoredIsA ? fight.fighterA : fight.fighterB,
                opponent: favoredIsA ? fight.fighterB : fight.fighterA,
                percent: topPercent,
            }
        }

        const diff = Math.abs(fighterAPercent - fighterBPercent)
        if (diff < smallestDiff) {
            smallestDiff = diff
            closestSplit = {
                fightOrder: fight.order,
                fighterA: fight.fighterA,
                fighterB: fight.fighterB,
                percentA: fighterAPercent,
                percentB: fighterBPercent,
            }
        }
    }

    return {
        byFight,
        pulse: {
            activePlayers: uniqueUsers.size,
            biggestConsensus,
            closestSplit,
        },
    }
}
