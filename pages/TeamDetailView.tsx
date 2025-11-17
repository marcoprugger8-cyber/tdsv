import React, { useContext, useMemo, useState } from 'react';
import { DataContext, Team } from '../types';
import { StatCard } from '../components/StatCard';
import { Match, Game, DoublesPairStat } from '../types';
import { CheckCircleIcon, XCircleIcon, MinusCircleIcon, TrendingUpIcon, TrendingDownIcon, UsersIcon, CalendarIcon, PenSquareIcon, LineChartIcon, StarIcon } from '../components/icons';
import { analyzeDoublesPairs, calculateTeamEloHistory } from '../services/dataProcessor';
import { CustomChartTooltip } from '../components/CustomChartTooltip';
const { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, Defs, linearGradient } = (window as any).Recharts || {};

type DoublesSortKey = keyof DoublesPairStat;

export const TeamDetailView: React.FC<{ teamId: string }> = ({ teamId }) => {
    const { teams, players, matches, upcomingMatches, navigate, updateTeam, favoritedTeamId, setFavoritedTeamId } = useContext(DataContext);
    const [isEditing, setIsEditing] = useState(false);
    const [doublesSortConfig, setDoublesSortConfig] = useState<{ key: DoublesSortKey; direction: 'ascending' | 'descending' }>({ key: 'winRate', direction: 'descending' });
    
    const team = useMemo(() => teams.find(t => t.id === teamId), [teams, teamId]);
    const [editableName, setEditableName] = useState(team?.name || '');
    
    const teamMatches = useMemo(() => matches.filter(m => m.homeTeamId === teamId || m.awayTeamId === teamId).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [matches, teamId]);
    const teamUpcomingMatches = useMemo(() => upcomingMatches.filter(m => m.homeTeamId === teamId || m.awayTeamId === teamId).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()), [upcomingMatches, teamId]);
    const teamPlayers = useMemo(() => players.filter(p => p.teamId === teamId).sort((a,b) => b.elo - a.elo), [players, teamId]);
    const teamsMap = useMemo(() => new Map(teams.map(t => [t.id, t.name])), [teams]);
    const doublesStats = useMemo(() => analyzeDoublesPairs(teamId, matches, players), [teamId, matches, players]);
    const teamEloHistory = useMemo(() => calculateTeamEloHistory(teamId, matches, players), [teamId, matches, players]);

    const isFavorited = favoritedTeamId === teamId;

    const handleFavoriteToggle = () => {
        setFavoritedTeamId(isFavorited ? null : teamId);
    };

    const sortedDoublesStats = useMemo(() => {
        return [...doublesStats].sort((a, b) => {
            const { key, direction } = doublesSortConfig;
            if (a[key] < b[key]) return direction === 'ascending' ? -1 : 1;
            if (a[key] > b[key]) return direction === 'ascending' ? 1 : -1;
            return 0;
        });
    }, [doublesStats, doublesSortConfig]);
    
    const stats = useMemo(() => {
        let wins = 0, losses = 0, draws = 0, legsFor = 0, legsAgainst = 0;
        teamMatches.forEach(m => {
            if (m.homeTeamId === teamId) {
                legsFor += m.legs_home!;
                legsAgainst += m.legs_away!;
                if (m.legs_home! > m.legs_away!) wins++;
                else if (m.legs_away! > m.legs_home!) losses++;
                else draws++;
            } else {
                legsFor += m.legs_away!;
                legsAgainst += m.legs_home!;
                if (m.legs_away! > m.legs_home!) wins++;
                else if (m.legs_home! > m.legs_away!) losses++;
                else draws++;
            }
        });
        return { wins, losses, draws, legsFor, legsAgainst };
    }, [teamMatches, teamId]);


    const handleSaveName = () => {
        if (team && editableName.trim()) {
            updateTeam({ ...team, name: editableName.trim() });
            setIsEditing(false);
        }
    };

    const requestDoublesSort = (key: DoublesSortKey) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (doublesSortConfig.key === key && doublesSortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setDoublesSortConfig({ key, direction });
    };

    const getDoublesSortIndicator = (key: DoublesSortKey) => {
        if (doublesSortConfig.key !== key) return null;
        return doublesSortConfig.direction === 'ascending' ? ' ▲' : ' ▼';
    };


    if (!team) return <div className="text-center py-10">Team not found.</div>;

    return (
        <div className="animate-fade-in">
            <button onClick={() => navigate('#/teams')} className="text-sm text-primary-400 hover:underline mb-4 inline-block">&larr; Back to Teams</button>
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
                    <h1 className="text-4xl font-bold tracking-tight text-white">{team.name}</h1>
                )}
                 <button 
                    onClick={handleFavoriteToggle}
                    className="text-slate-500 hover:text-amber-400 transition-colors"
                    title={isFavorited ? "Remove from favorites" : "Add to favorites"}
                >
                    <StarIcon className={`w-6 h-6 ${isFavorited ? 'text-amber-400 fill-current' : ''}`} />
                </button>
                {isEditing ? (
                    <>
                        <button onClick={handleSaveName} className="px-3 py-1 text-sm rounded-md bg-emerald-600 text-white hover:bg-emerald-700">Save</button>
                        <button onClick={() => { setIsEditing(false); setEditableName(team.name); }} className="px-3 py-1 text-sm rounded-md bg-slate-600 text-white hover:bg-slate-700">Cancel</button>
                    </>
                ) : (
                    <button onClick={() => setIsEditing(true)} className="text-slate-400 hover:text-white p-2 rounded-md"><PenSquareIcon className="w-5 h-5"/></button>
                )}
            </div>
            <p className="text-xl text-slate-400">Points: {team.points}</p>
            
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
                <StatCard title="Wins" value={stats.wins} icon={<CheckCircleIcon className="w-6 h-6 text-emerald-400" />} />
                <StatCard title="Losses" value={stats.losses} icon={<XCircleIcon className="w-6 h-6 text-rose-400" />} />
                <StatCard title="Draws" value={stats.draws} icon={<MinusCircleIcon className="w-6 h-6 text-slate-400" />} />
                <StatCard title="Legs For" value={stats.legsFor} icon={<TrendingUpIcon className="w-6 h-6 text-primary-400" />} />
                <StatCard title="Legs Against" value={stats.legsAgainst} icon={<TrendingDownIcon className="w-6 h-6 text-slate-400" />} />
            </div>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                    <div>
                        <h2 className="text-2xl font-bold mb-4 text-white">Team ELO Trend (Top 4 Players)</h2>
                        <div className="bg-slate-800 rounded-lg shadow-lg p-4 h-80">
                            {ResponsiveContainer && AreaChart && teamEloHistory && teamEloHistory.length > 1 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={teamEloHistory} margin={{ top: 5, right: 20, left: -15, bottom: 5 }}>
                                        <defs>
                                            <linearGradient id="colorElo" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                                        <XAxis dataKey="date" fontSize={12} tick={{ fill: '#94a3b8' }} />
                                        <YAxis domain={['dataMin - 20', 'dataMax + 20']} tick={{ fill: '#94a3b8' }} />
                                        <Tooltip content={<CustomChartTooltip />} />
                                        <Area type="monotone" dataKey="elo" name="Avg. ELO" stroke="#3b82f6" fillOpacity={1} fill="url(#colorElo)" strokeWidth={2} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex items-center justify-center h-full text-slate-500">No match data available for chart.</div>
                            )}
                        </div>
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold mb-4 text-white">Matches</h2>
                        <div className="bg-slate-800 rounded-lg shadow-lg overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-slate-700">
                                    <thead className="bg-slate-800">
                                        <tr>
                                            <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-400">Date</th>
                                            <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-400">Home</th>
                                            <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-400">Away</th>
                                            <th className="px-4 py-3 text-center text-xs font-medium uppercase text-slate-400">Score</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-700">
                                        {teamMatches.map(m => (
                                            <tr key={m.id} onClick={() => navigate(`#/matches/${m.id}`)} className="hover:bg-slate-700/50 cursor-pointer">
                                                <td className="px-4 py-4 whitespace-nowrap text-sm">{m.date}</td>
                                                <td className={`px-4 py-4 whitespace-nowrap text-sm ${m.homeTeamId === teamId ? 'font-bold text-white' : ''}`}>{teamsMap.get(m.homeTeamId)}</td>
                                                <td className={`px-4 py-4 whitespace-nowrap text-sm ${m.awayTeamId === teamId ? 'font-bold text-white' : ''}`}>{teamsMap.get(m.awayTeamId)}</td>
                                                <td className="px-4 py-4 whitespace-nowrap text-sm font-mono text-center">{m.legs_home} : {m.legs_away}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                     
                </div>
                <div className="space-y-8">
                     <div>
                        <h2 className="text-2xl font-bold mb-4 text-white flex items-center">
                            <UsersIcon className="w-6 h-6 mr-3 text-primary-400" />
                            Team Roster
                        </h2>
                        <div className="bg-slate-800 rounded-lg shadow-lg p-4 space-y-3">
                            {teamPlayers.map(player => (
                                <div key={player.id} className="flex justify-between items-center text-sm p-2 rounded-md hover:bg-slate-700/50">
                                     <button onClick={() => navigate(`#/players/${player.id}`)} className="font-medium text-white hover:underline truncate">
                                        {player.name}
                                    </button>
                                    <div className="font-mono text-primary-300 flex-shrink-0 ml-4">{player.elo} ELO</div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold mb-4 text-white">Doubles Pair Performance</h2>
                        <div className="bg-slate-800 rounded-lg shadow-lg overflow-hidden">
                           <div className="overflow-x-auto max-h-96">
                                <table className="min-w-full divide-y divide-slate-700">
                                    <thead className="bg-slate-800 sticky top-0">
                                        <tr>
                                            <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestDoublesSort('pairNames')}>Pair{getDoublesSortIndicator('pairNames')}</th>
                                            <th className="px-4 py-3 text-center text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestDoublesSort('played')}>P{getDoublesSortIndicator('played')}</th>
                                            <th className="px-4 py-3 text-center text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestDoublesSort('wins')}>W{getDoublesSortIndicator('wins')}</th>
                                            <th className="px-4 py-3 text-center text-xs font-medium uppercase text-slate-400 cursor-pointer" onClick={() => requestDoublesSort('winRate')}>Win %{getDoublesSortIndicator('winRate')}</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-700">
                                        {sortedDoublesStats.map(stat => (
                                            <tr key={stat.pair.join('-')} className="hover:bg-slate-700/50">
                                                <td className="px-4 py-3 whitespace-nowrap text-sm">
                                                    <div className="flex flex-col">
                                                        <span className="font-medium text-white">{stat.pairNames[0]}</span>
                                                        <span className="text-slate-400">& {stat.pairNames[1]}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-center whitespace-nowrap text-sm">{stat.played}</td>
                                                <td className="px-4 py-3 text-center whitespace-nowrap text-sm text-emerald-400">{stat.wins}</td>
                                                <td className="px-4 py-3 text-center whitespace-nowrap text-sm font-mono">{stat.winRate.toFixed(1)}%</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                    {teamUpcomingMatches.length > 0 && (
                        <div>
                            <h2 className="text-2xl font-bold mb-4 text-white">Upcoming Fixtures</h2>
                            <div className="bg-slate-800 rounded-lg shadow-lg overflow-hidden">
                                <ul className="divide-y divide-slate-700">
                                    {teamUpcomingMatches.map(m => {
                                        const opponentId = m.homeTeamId === teamId ? m.awayTeamId : m.homeTeamId;
                                        const opponentName = teamsMap.get(opponentId) || 'Unknown';
                                        const isHome = m.homeTeamId === teamId;
                                        return (
                                            <li key={m.id} className="px-4 py-4 flex justify-between items-center">
                                                <div>
                                                    <span className="text-sm text-slate-400">{isHome ? 'vs.' : '@'}</span>
                                                    <button onClick={() => navigate(`#/teams/${opponentId}`)} className="ml-2 font-medium text-white hover:underline">
                                                        {opponentName}
                                                    </button>
                                                </div>
                                                <div className="text-sm text-slate-400 flex items-center">
                                                    <CalendarIcon className="w-4 h-4 mr-2" />
                                                    {m.date}
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};