import React, { useContext, useMemo, useState } from 'react';
import { DataContext, Player, EloHistoryPoint } from '../types';
import { Game, H2HStat } from '../types';
import { StatCard } from '../components/StatCard';
import { BarChartIcon, CheckCircleIcon, XCircleIcon, TrendingUpIcon, TrendingDownIcon, SwordsIcon, AwardIcon, Users2Icon, PenSquareIcon, FlameIcon, SnowflakeIcon, LineChartIcon } from '../components/icons';
import { getAchievementsForPlayer } from '../services/achievements';
import { calculatePlayerStreaks, calculatePlayerEloHistory } from '../services/dataProcessor';
import { CustomChartTooltip } from '../components/CustomChartTooltip';
const { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } = (window as any).Recharts || {};

type FilterType = 'all' | 'singles' | 'doubles';
type H2HSortKey = keyof H2HStat;
type GameHistorySortKey = 'date' | 'opponent' | 'result';

const PlayerSelect: React.FC<{ players: Player[], currentPlayerId: string, onSelect: (playerId: string) => void }> = ({ players, currentPlayerId, onSelect }) => {
    return (
        <select
            onChange={(e) => onSelect(e.target.value)}
            defaultValue=""
            className="mt-1 block w-full bg-slate-700 border-slate-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
        >
            <option value="" disabled>Select a player to compare</option>
            {players
                .filter(p => p.id !== currentPlayerId)
                .sort((a, b) => a.name.localeCompare(b.name))
                .map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                ))
            }
        </select>
    );
};

const RecentForm: React.FC<{ playerId: string }> = ({ playerId }) => {
    const { matches } = useContext(DataContext);
    const last5Singles = useMemo(() => {
        return matches.flatMap(m => m.games?.map(g => ({ ...g, date: m.date })) || [])
            .filter(g => g.type === 'singles' && (g.homePlayerId === playerId || g.awayPlayerId === playerId))
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .slice(0, 5)
            .reverse();
    }, [matches, playerId]);

    if (last5Singles.length === 0) return null;

    return (
        <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-400 font-medium">FORM:</span>
            {last5Singles.map((g, i) => {
                const isHome = g.homePlayerId === playerId;
                const won = isHome ? g.legs_home > g.legs_away : g.legs_away > g.legs_home;
                return (
                    <div key={i} className={`h-6 w-6 flex items-center justify-center rounded-full text-xs font-bold text-white ${won ? 'bg-emerald-500' : 'bg-rose-500'}`} title={`${g.date}: ${won ? 'Win' : 'Loss'} (${isHome ? g.legs_home : g.legs_away}-${isHome ? g.legs_away : g.legs_home})`}>
                        {won ? 'W' : 'L'}
                    </div>
                );
            })}
        </div>
    );
}

export const PlayerDetailView: React.FC<{ playerId: string }> = ({ playerId }) => {
    const { players, teams, matches, navigate, updatePlayer } = useContext(DataContext);
    const [filter, setFilter] = useState<FilterType>('all');
    const [isEditing, setIsEditing] = useState(false);
    const [h2hSortConfig, setH2HSortConfig] = useState<{ key: H2HSortKey; direction: 'ascending' | 'descending' }>({ key: 'played', direction: 'descending' });
    const [gameHistorySortConfig, setGameHistorySortConfig] = useState<{ key: GameHistorySortKey; direction: 'ascending' | 'descending' }>({ key: 'date', direction: 'descending' });

    const player = useMemo(() => players.find(p => p.id === playerId), [players, playerId]);
    const [editableName, setEditableName] = useState(player?.name || '');
    
    const teamsMap = useMemo(() => new Map(teams.map(t => [t.id, t.name])), [teams]);
    const playersMap = useMemo(() => new Map(players.map(p => [p.id, p.name])), [players]);

    const playerGames = useMemo(() => {
        if (!player) return [];
        const games: { matchId: string; date: string; game: Game; homeTeamId: string; awayTeamId: string; }[] = [];
        matches.forEach(match => {
            (match.games || []).forEach(game => {
                const isSingles = game.type === 'singles' && (game.homePlayerId === player.id || game.awayPlayerId === player.id);
                const isDoubles = game.type === 'doubles' && (game.homePair?.includes(player.id) || game.awayPair?.includes(player.id));
                if (isSingles || isDoubles) {
                    games.push({ matchId: match.id, date: match.date, game, homeTeamId: match.homeTeamId, awayTeamId: match.awayTeamId });
                }
            });
        });
        return games.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [matches, player]);

    const streak = useMemo(() => player ? calculatePlayerStreaks(player.id, matches) : null, [player, matches]);
    
    const eloHistory = useMemo(() => {
        if (!player) return [];
        return calculatePlayerEloHistory(player.id, matches, players);
    }, [player, matches, players]);

    const achievements = useMemo(() => {
        if (!player) return [];
        return getAchievementsForPlayer(player, matches, players);
    }, [player, matches, players]);

    const filteredGames = useMemo(() => {
        if (filter === 'all') return playerGames;
        return playerGames.filter(g => g.game.type === filter);
    }, [playerGames, filter]);

    const sortedGameHistory = useMemo(() => {
        return [...filteredGames].sort((a, b) => {
            const { key, direction } = gameHistorySortConfig;
            let aVal, bVal;

            switch(key) {
                case 'date':
                    aVal = new Date(a.date).getTime();
                    bVal = new Date(b.date).getTime();
                    break;
                case 'opponent':
                    // Simplified opponent name sort
                    aVal = a.game.type === 'singles' ? (playersMap.get(a.game.awayPlayerId!) || '') : '';
                    bVal = b.game.type === 'singles' ? (playersMap.get(b.game.awayPlayerId!) || '') : '';
                    break;
                case 'result':
                     const isHomeA = (a.game.type === 'singles' && a.game.homePlayerId === playerId) || a.game.homePair?.includes(playerId);
                     const wonA = isHomeA ? a.game.legs_home > a.game.legs_away : a.game.legs_away > a.game.legs_home;
                     const isHomeB = (b.game.type === 'singles' && b.game.homePlayerId === playerId) || b.game.homePair?.includes(playerId);
                     const wonB = isHomeB ? b.game.legs_home > b.game.legs_away : b.game.legs_away > b.game.legs_home;
                     aVal = wonA ? 1 : 0;
                     bVal = wonB ? 1 : 0;
                    break;
                default:
                    return 0;
            }

            if (aVal < bVal) return direction === 'ascending' ? -1 : 1;
            if (aVal > bVal) return direction === 'ascending' ? 1 : -1;
            return 0;
        });
    }, [filteredGames, gameHistorySortConfig, playersMap, playerId]);

    const stats = useMemo(() => {
        let wins = 0, losses = 0, legsFor = 0, legsAgainst = 0;
        filteredGames.forEach(({ game }) => {
            const isHomePlayer = (game.type === 'singles' && game.homePlayerId === playerId) || (game.type === 'doubles' && game.homePair?.includes(playerId));
            
            legsFor += isHomePlayer ? game.legs_home : game.legs_away;
            legsAgainst += isHomePlayer ? game.legs_away : game.legs_home;
            if ((isHomePlayer && game.legs_home > game.legs_away) || (!isHomePlayer && game.legs_away > game.legs_home)) {
                wins++;
            } else {
                losses++;
            }
        });
        const totalGames = wins + losses;
        const winRate = totalGames > 0 ? ((wins / totalGames) * 100).toFixed(1) : '0.0';
        return { wins, losses, legsFor, legsAgainst, legDiff: legsFor - legsAgainst, winRate, played: totalGames };
    }, [filteredGames, playerId]);
    
    const sortedH2HStats = useMemo(() => {
        const statsMap = new Map<string, H2HStat>();
        const singlesGames = playerGames.filter(g => g.game.type === 'singles');

        singlesGames.forEach(({ game }) => {
            const isHomePlayer = game.homePlayerId === playerId;
            const opponentId = isHomePlayer ? game.awayPlayerId! : game.homePlayerId!;
            
            if (!statsMap.has(opponentId)) {
                statsMap.set(opponentId, { opponentId, opponentName: playersMap.get(opponentId) || 'Unknown', played: 0, wins: 0, losses: 0, winRate: 0, legDiff: 0 });
            }

            const stat = statsMap.get(opponentId)!;
            stat.played++;
            const playerScore = isHomePlayer ? game.legs_home : game.legs_away;
            const opponentScore = isHomePlayer ? game.legs_away : game.legs_home;
            
            if (playerScore > opponentScore) stat.wins++;
            else stat.losses++;
            stat.legDiff += (playerScore - opponentScore);
        });

        const statsArray = Array.from(statsMap.values()).map(s => ({...s, winRate: s.played > 0 ? (s.wins / s.played) * 100 : 0}));

        statsArray.sort((a, b) => {
            const { key, direction } = h2hSortConfig;
            if (a[key] < b[key]) return direction === 'ascending' ? -1 : 1;
            if (a[key] > b[key]) return direction === 'ascending' ? 1 : -1;
            return 0;
        });

        return statsArray;
    }, [playerGames, playerId, playersMap, h2hSortConfig]);


    if (!player) return <div>Player not found.</div>;
    
    const requestSort = (setter: React.Dispatch<any>, currentConfig: any) => (key: string) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (currentConfig.key === key && currentConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setter({ key, direction });
    };
    
    const getSortIndicator = (currentConfig: any) => (key: string) => {
        if (currentConfig.key !== key) return null;
        return currentConfig.direction === 'ascending' ? ' ▲' : ' ▼';
    };

    const requestH2HSort = requestSort(setH2HSortConfig, h2hSortConfig);
    const getH2HSortIndicator = getSortIndicator(h2hSortConfig);
    const requestGameHistorySort = requestSort(setGameHistorySortConfig, gameHistorySortConfig);
    const getGameHistorySortIndicator = getSortIndicator(gameHistorySortConfig);

    const handleSaveName = () => {
        if (player && editableName.trim()) {
            updatePlayer({ ...player, name: editableName.trim() });
            setIsEditing(false);
        }
    };

    const handlePlayerSelectionForComparison = (opponentId: string) => {
        if(opponentId) {
            navigate(`#/compare/${playerId}/${opponentId}`);
        }
    };

    const renderOpponent = (game: Game, isHomePlayer: boolean) => {
        if (game.type === 'singles') {
            const opponentId = isHomePlayer ? game.awayPlayerId! : game.homePlayerId!;
            return <button onClick={(e) => {e.stopPropagation(); navigate(`#/players/${opponentId}`)}} className="text-primary-400 hover:underline">{playersMap.get(opponentId) || 'Unknown'}</button>;
        } else {
            const opponentPairIds = isHomePlayer ? game.awayPair! : game.homePair!;
            return opponentPairIds.map(id => <button onClick={(e) => {e.stopPropagation(); navigate(`#/players/${id}`)}} key={id} className="text-primary-400 hover:underline">{playersMap.get(id) || 'Unknown'}</button>).reduce((prev, curr) => <>{prev} & {curr}</>);
        }
    };

    return (
        <div className="animate-fade-in">
             <button onClick={() => navigate('#/players')} className="text-sm text-primary-400 hover:underline mb-4 inline-block">&larr; Back to Players</button>
             <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-lg p-6 shadow-xl mb-8">
                 <div className="flex items-center space-x-4">
                    {isEditing ? (
                        <input
                            type="text"
                            value={editableName}
                            onChange={(e) => setEditableName(e.target.value)}
                            className="bg-slate-700 text-4xl font-bold tracking-tight text-white rounded-md p-2 -m-2"
                            autoFocus
                        />
                    ) : (
                        <h1 className="text-4xl font-bold tracking-tight text-white">{player.name}</h1>
                    )}
                    {isEditing ? (
                        <>
                            <button onClick={handleSaveName} className="px-3 py-1 text-sm rounded-md bg-emerald-600 text-white hover:bg-emerald-700">Save</button>
                            <button onClick={() => { setIsEditing(false); setEditableName(player.name); }} className="px-3 py-1 text-sm rounded-md bg-slate-600 text-white hover:bg-slate-700">Cancel</button>
                        </>
                    ) : (
                        <button onClick={() => setIsEditing(true)} className="text-slate-400 hover:text-white p-2 rounded-md"><PenSquareIcon className="w-5 h-5"/></button>
                    )}
                </div>
                <div className="flex flex-col sm:flex-row sm:items-baseline sm:space-x-4 mt-2">
                    <button onClick={() => navigate(`#/teams/${player.teamId}`)} className="text-xl text-slate-400 hover:underline">{teamsMap.get(player.teamId)}</button>
                    <span className="text-2xl text-primary-400 font-mono">{player.elo} ELO</span>
                     {streak && streak.count >= 3 && (
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${streak.type === 'win' ? 'bg-amber-500/20 text-amber-300' : 'bg-cyan-500/20 text-cyan-300'}`}>
                            {streak.type === 'win' ? <FlameIcon className="w-4 h-4 mr-1.5" /> : <SnowflakeIcon className="w-4 h-4 mr-1.5" />}
                            {streak.count} {streak.type === 'win' ? 'Win' : 'Loss'} Streak
                        </span>
                    )}
                </div>
                <div className="mt-4">
                    <RecentForm playerId={playerId} />
                </div>
             </div>
            
            <div className="my-8">
                <div className="border-b border-slate-700">
                    <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                        {(['all', 'singles', 'doubles'] as FilterType[]).map(tab => (
                            <button
                                key={tab}
                                onClick={() => setFilter(tab)}
                                className={`${filter === tab ? 'border-primary-500 text-primary-400' : 'border-transparent text-slate-400 hover:text-slate-300 hover:border-slate-600'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm capitalize transition-colors`}
                            >
                                {tab}
                            </button>
                        ))}
                    </nav>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
                <StatCard title="Win Rate" value={`${stats.winRate}%`} icon={<BarChartIcon className="w-6 h-6 text-primary-400" />} />
                <StatCard title="Wins" value={stats.wins} icon={<CheckCircleIcon className="w-6 h-6 text-emerald-400" />} />
                <StatCard title="Losses" value={stats.losses} icon={<XCircleIcon className="w-6 h-6 text-rose-400" />} />
                <StatCard title="Legs For" value={stats.legsFor} icon={<TrendingUpIcon className="w-6 h-6 text-slate-300" />} />
                <StatCard title="Legs Against" value={stats.legsAgainst} icon={<TrendingDownIcon className="w-6 h-6 text-slate-400" />} />
            </div>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                    <div>
                        <h2 className="text-2xl font-bold mb-4 text-white">ELO History</h2>
                         <div className="bg-slate-800 rounded-lg shadow-lg p-4 h-80">
                            {ResponsiveContainer && LineChart && eloHistory && eloHistory.length > 1 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={eloHistory} margin={{ top: 5, right: 20, left: -15, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                                        <XAxis dataKey="date" fontSize={12} tick={{ fill: '#94a3b8' }} angle={-20} textAnchor="end" height={50} />
                                        <YAxis domain={['dataMin - 20', 'dataMax + 20']} tick={{ fill: '#94a3b8' }} />
                                        <Tooltip content={<CustomChartTooltip payloadLabels={[{key: 'elo', name: 'ELO'}]} />} />
                                        <Line type="monotone" dataKey="elo" name="ELO" stroke="#3b82f6" strokeWidth={2} dot={false} />
                                    </LineChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex items-center justify-center h-full text-slate-500">Not enough game data for ELO history.</div>
                            )}
                        </div>
                    </div>
                    {achievements.length > 0 && (
                        <div>
                            <h2 className="text-2xl font-bold mb-4 text-white flex items-center"><AwardIcon className="w-6 h-6 mr-3 text-amber-400"/>Achievements</h2>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                {achievements.map(ach => (
                                    <div key={ach.id} className="bg-slate-800 rounded-lg p-4 flex flex-col items-center text-center" title={ach.description}>
                                        <ach.icon className="w-8 h-8 text-amber-400" />
                                        <p className="mt-2 text-sm font-semibold text-white">{ach.name}</p>
                                        <p className="text-xs text-slate-400">{ach.description}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    <div>
                        <h2 className="text-2xl font-bold mb-4 text-white">Game History ({filteredGames.length})</h2>
                        <div className="bg-slate-800 rounded-lg shadow-lg overflow-hidden max-h-[500px] overflow-y-auto">
                            {/* Desktop Table */}
                            <table className="hidden min-w-full md:table">
                                <thead className="bg-slate-800 sticky top-0">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestGameHistorySort('date')}>Date{getGameHistorySortIndicator('date')}</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-400">Match</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestGameHistorySort('opponent')}>Opponent(s){getGameHistorySortIndicator('opponent')}</th>
                                        <th className="px-4 py-3 text-center text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestGameHistorySort('result')}>Result{getGameHistorySortIndicator('result')}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-700">
                                    {sortedGameHistory.map(({ matchId, date, game }) => {
                                        const isHomePlayer = (game.type === 'singles' && game.homePlayerId === playerId) || (game.type === 'doubles' && game.homePair!.includes(playerId));
                                        const playerScore = isHomePlayer ? game.legs_home : game.legs_away;
                                        const opponentScore = isHomePlayer ? game.legs_away : game.legs_home;
                                        const won = playerScore > opponentScore;
                                        const match = matches.find(m => m.id === matchId)!;
                                        
                                        return (
                                            <tr key={`${matchId}-${game.homePlayerId || game.homePair?.join()}-${Math.random()}`} onClick={() => navigate(`#/matches/${matchId}`)} className={`hover:bg-slate-700/50 border-l-4 cursor-pointer ${won ? 'border-emerald-500' : 'border-rose-500'}`}>
                                                <td className="px-4 py-4 whitespace-nowrap text-sm">{date}</td>
                                                <td className="px-4 py-4 whitespace-nowrap text-sm">{teamsMap.get(match.homeTeamId)} vs {teamsMap.get(match.awayTeamId)}</td>
                                                <td className="px-4 py-4 whitespace-nowrap text-sm">{renderOpponent(game, isHomePlayer)}</td>
                                                <td className="px-4 py-4 whitespace-nowrap text-sm text-center">
                                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${won ? 'bg-emerald-900/50 text-emerald-300' : 'bg-rose-900/50 text-rose-300'}`}>
                                                        {playerScore} - {opponentScore}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                            {/* Mobile List */}
                            <ul className="divide-y divide-slate-700 md:hidden">
                                {sortedGameHistory.map(({ matchId, date, game }) => {
                                    const isHomePlayer = (game.type === 'singles' && game.homePlayerId === playerId) || (game.type === 'doubles' && game.homePair!.includes(playerId));
                                    const playerScore = isHomePlayer ? game.legs_home : game.legs_away;
                                    const opponentScore = isHomePlayer ? game.legs_away : game.legs_home;
                                    const won = playerScore > opponentScore;
                                    const match = matches.find(m => m.id === matchId)!;
                                    
                                    return (
                                        <li key={`${matchId}-${game.homePlayerId || game.homePair?.join()}-${Math.random()}`} onClick={() => navigate(`#/matches/${matchId}`)} className={`p-4 border-l-4 active:bg-slate-700/50 cursor-pointer ${won ? 'border-emerald-500' : 'border-rose-500'}`}>
                                            <div className="flex justify-between items-center text-sm">
                                                <div className="truncate pr-2">
                                                   <div className="font-medium text-white truncate">{renderOpponent(game, isHomePlayer)}</div>
                                                   <p className="text-xs text-slate-400 mt-1">{teamsMap.get(match.homeTeamId)} vs {teamsMap.get(match.awayTeamId)}</p>
                                                </div>
                                                <div className="flex-shrink-0 text-right">
                                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${won ? 'bg-emerald-900/50 text-emerald-300' : 'bg-rose-900/50 text-rose-300'}`}>
                                                        {playerScore} - {opponentScore}
                                                    </span>
                                                    <p className="text-xs text-slate-500 mt-1">{date}</p>
                                                </div>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    </div>
                </div>
                <div className="space-y-8">
                     <div>
                        <h2 className="text-2xl font-bold mb-4 text-white flex items-center"><Users2Icon className="w-6 h-6 mr-3 text-primary-400"/>Compare Player</h2>
                        <div className="bg-slate-800 rounded-lg p-4">
                            <PlayerSelect players={players} currentPlayerId={playerId} onSelect={handlePlayerSelectionForComparison} />
                        </div>
                    </div>
                     <div>
                        <h2 className="text-2xl font-bold mb-4 text-white flex items-center"><SwordsIcon className="w-6 h-6 mr-3 text-primary-400"/>Head-to-Head (Singles)</h2>
                         <div className="bg-slate-800 rounded-lg shadow-lg overflow-hidden max-h-[400px] overflow-y-auto">
                           {/* Desktop Table */}
                           <table className="hidden min-w-full divide-y divide-slate-700 md:table">
                                <thead className="bg-slate-800 sticky top-0">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestH2HSort('opponentName')}>Opponent{getH2HSortIndicator('opponentName')}</th>
                                        <th className="px-4 py-3 text-center text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestH2HSort('played')}>P{getH2HSortIndicator('played')}</th>
                                        <th className="px-4 py-3 text-center text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestH2HSort('wins')}>W{getH2HSortIndicator('wins')}</th>
                                        <th className="px-4 py-3 text-center text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestH2HSort('losses')}>L{getH2HSortIndicator('losses')}</th>
                                        <th className="px-4 py-3 text-center text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestH2HSort('winRate')}>Win%{getH2HSortIndicator('winRate')}</th>
                                        <th className="px-4 py-3 text-center text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestH2HSort('legDiff')}>Leg +/-{getH2HSortIndicator('legDiff')}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-700">
                                    {sortedH2HStats.map(stat => (
                                        <tr key={stat.opponentId} className="hover:bg-slate-700/50">
                                            <td className="px-4 py-3 whitespace-nowrap text-sm"><button onClick={() => navigate(`#/players/${stat.opponentId}`)} className="text-primary-400 hover:underline">{stat.opponentName}</button></td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-center">{stat.played}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-center text-emerald-400">{stat.wins}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-center text-rose-400">{stat.losses}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-center font-mono">{stat.winRate.toFixed(1)}%</td>
                                            <td className={`px-4 py-3 whitespace-nowrap text-sm text-center font-mono ${stat.legDiff > 0 ? 'text-emerald-400' : stat.legDiff < 0 ? 'text-rose-400' : ''}`}>
                                                {stat.legDiff > 0 ? '+' : ''}{stat.legDiff}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {/* Mobile List */}
                            <div className="md:hidden">
                                <ul className="divide-y divide-slate-700">
                                    {sortedH2HStats.map(stat => (
                                        <li key={stat.opponentId} className="p-4 active:bg-slate-700/50" onClick={() => navigate(`#/players/${stat.opponentId}`)}>
                                            <div className="flex justify-between items-center">
                                                <p className="font-bold text-primary-400 text-lg">{stat.opponentName}</p>
                                                <p className={`font-mono ${stat.legDiff > 0 ? 'text-emerald-400' : stat.legDiff < 0 ? 'text-rose-400' : ''}`}>
                                                    {stat.legDiff > 0 ? '+' : ''}{stat.legDiff} Leg Diff
                                                </p>
                                            </div>
                                            <div className="mt-3 text-center grid grid-cols-2 gap-4">
                                                <div>
                                                    <p className="text-sm font-medium"><span className="text-emerald-400">{stat.wins}</span>W - <span className="text-rose-400">{stat.losses}</span>L</p>
                                                    <p className="text-xs text-slate-400">{stat.played} Played</p>
                                                </div>
                                                <div className="flex flex-col items-center justify-center">
                                                    <p className="font-mono text-lg">{stat.winRate.toFixed(1)}%</p>
                                                    <div className="w-full bg-slate-700 rounded-full h-1.5 mt-1">
                                                        <div className="bg-primary-600 h-1.5 rounded-full" style={{ width: `${stat.winRate}%` }}></div>
                                                    </div>
                                                </div>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};