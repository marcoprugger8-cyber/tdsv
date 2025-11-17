import React, { useContext, useState, useMemo } from 'react';
import { DataContext } from '../types';
import { Player } from '../types';
import { TrophyIcon, FlameIcon, SnowflakeIcon } from '../components/icons';
import { calculatePlayerStreaks } from '../services/dataProcessor';

type SortableKeys = keyof Player | 'teamName';

const RankBadge: React.FC<{ rank: number }> = ({ rank }) => {
    const rankColor = rank === 1 ? 'text-amber-400' : rank === 2 ? 'text-slate-300' : rank === 3 ? 'text-amber-600' : 'text-slate-500';
    if (rank <= 3) {
        return <TrophyIcon className={`w-5 h-5 ${rankColor}`} />;
    }
    return <span className={`text-sm font-semibold ${rankColor}`}>{rank}</span>;
}

const StreakIndicator: React.FC<{ playerId: string }> = ({ playerId }) => {
    const { matches } = useContext(DataContext);
    const streak = useMemo(() => calculatePlayerStreaks(playerId, matches), [playerId, matches]);

    if (!streak || streak.count < 3) return null;
    
    const baseClass = "ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium";
    if (streak.type === 'win') {
        return (
            <span className={`${baseClass} bg-amber-500/10 text-amber-300`} title={`On Fire: ${streak.count} wins in a row`}>
                <FlameIcon className="w-3 h-3 mr-1" /> {streak.count}
            </span>
        );
    }
    if (streak.type === 'loss') {
         return (
            <span className={`${baseClass} bg-cyan-500/10 text-cyan-300`} title={`Cold Streak: ${streak.count} losses in a row`}>
                <SnowflakeIcon className="w-3 h-3 mr-1" /> {streak.count}
            </span>
        );
    }
    return null;
}

export const PlayersView: React.FC = () => {
    const { players, teams, navigate } = useContext(DataContext);
    const [sortConfig, setSortConfig] = useState<{ key: SortableKeys; direction: 'ascending' | 'descending' } | null>({ key: 'elo', direction: 'descending' });

    const teamsMap = useMemo(() => new Map(teams.map(t => [t.id, t.name])), [teams]);

    const sortedPlayers = useMemo(() => {
        let sortablePlayers = [...players];
        if (sortConfig !== null) {
            sortablePlayers.sort((a, b) => {
                let aValue, bValue;
                if (sortConfig.key === 'teamName') {
                    aValue = teamsMap.get(a.teamId) || '';
                    bValue = teamsMap.get(b.teamId) || '';
                } else {
                    aValue = a[sortConfig.key as keyof Player];
                    bValue = b[sortConfig.key as keyof Player];
                }

                if (aValue < bValue) {
                    return sortConfig.direction === 'ascending' ? -1 : 1;
                }
                if (aValue > bValue) {
                    return sortConfig.direction === 'ascending' ? 1 : -1;
                }
                // Secondary sort by name
                if (a.name < b.name) return -1;
                if (a.name > b.name) return 1;
                return 0;
            });
        }
        return sortablePlayers;
    }, [players, sortConfig, teamsMap]);

    const playerRanks = useMemo(() => {
        const eloSorted = [...players].sort((a,b) => b.elo - a.elo);
        return new Map(eloSorted.map((p, index) => [p.id, index + 1]));
    }, [players]);

    const requestSort = (key: SortableKeys) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const getSortIndicator = (key: SortableKeys) => {
        if (!sortConfig || sortConfig.key !== key) {
            return null;
        }
        return sortConfig.direction === 'ascending' ? ' ▲' : ' ▼';
    };
    
    const SortButton: React.FC<{ sortKey: SortableKeys, label: string }> = ({ sortKey, label }) => (
        <button onClick={() => requestSort(sortKey)} className={`flex-shrink-0 px-3 py-1 text-sm rounded-full transition-colors ${sortConfig?.key === sortKey ? 'bg-primary-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
            {label}{getSortIndicator(sortKey)}
        </button>
    );

    return (
        <div className="animate-fade-in">
            <h1 className="text-4xl font-extrabold tracking-tight text-white mb-8 [text-wrap:balance]">Player Leaderboard</h1>
            <div className="bg-slate-900/70 backdrop-blur-xl border border-slate-800 rounded-xl shadow-lg overflow-hidden">
                {/* Desktop Table */}
                <table className="hidden min-w-full md:table">
                    <thead className="bg-slate-800/50">
                        <tr>
                             <th scope="col" className="px-6 py-4 text-center text-xs font-medium text-slate-400 uppercase tracking-wider cursor-pointer" onClick={() => requestSort('elo')}>
                                Rank{getSortIndicator('elo')}
                            </th>
                            <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-slate-400 uppercase tracking-wider cursor-pointer" onClick={() => requestSort('name')}>
                                Name{getSortIndicator('name')}
                            </th>
                            <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-slate-400 uppercase tracking-wider cursor-pointer" onClick={() => requestSort('teamName')}>
                                Team{getSortIndicator('teamName')}
                            </th>
                             <th scope="col" className="px-6 py-4 text-center text-xs font-medium text-slate-400 uppercase tracking-wider cursor-pointer" onClick={() => requestSort('elo')}>
                                ELO{getSortIndicator('elo')}
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                        {sortedPlayers.map((player, index) => (
                            <tr key={player.id} className="hover:bg-slate-800/60 transition-colors duration-200">
                                <td className="px-6 py-4 whitespace-nowrap text-center">
                                    <div className="flex justify-center">
                                        <RankBadge rank={playerRanks.get(player.id) || 0} />
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="flex items-center">
                                        <button onClick={() => navigate(`#/players/${player.id}`)} className="text-primary-400 hover:underline font-semibold text-left">
                                            {player.name}
                                        </button>
                                        <StreakIndicator playerId={player.id} />
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-400">
                                    <button onClick={() => navigate(`#/teams/${player.teamId}`)} className="hover:underline text-left">
                                        {teamsMap.get(player.teamId) || 'N/A'}
                                    </button>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-lg text-slate-300 font-mono font-semibold text-center">
                                    {player.elo}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Mobile List */}
                <div className="md:hidden">
                     <div className="p-3 bg-slate-800/50 border-b border-slate-800 flex items-center justify-start space-x-2 overflow-x-auto">
                        <span className="text-xs font-medium text-slate-400 uppercase mr-2 flex-shrink-0">Sort by:</span>
                        <SortButton sortKey="elo" label="Rank" />
                        <SortButton sortKey="name" label="Name" />
                        <SortButton sortKey="teamName" label="Team" />
                    </div>
                    <ul className="divide-y divide-slate-800">
                        {sortedPlayers.map((player) => (
                             <li key={player.id} onClick={() => navigate(`#/players/${player.id}`)} className="p-4 flex justify-between items-center active:bg-slate-800/60 transition-colors">
                                <div className="flex items-center">
                                    <div className="w-8 text-center mr-4 flex-shrink-0">
                                        <RankBadge rank={playerRanks.get(player.id) || 0} />
                                    </div>
                                    <div>
                                        <div className="flex items-center">
                                            <p className="font-semibold text-white text-lg">{player.name}</p>
                                        </div>
                                        <p className="text-sm text-slate-400">{teamsMap.get(player.teamId) || 'N/A'}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="font-mono text-lg font-semibold text-primary-400">{player.elo}</p>
                                     <div className="flex items-center justify-end">
                                       <StreakIndicator playerId={player.id} />
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
};