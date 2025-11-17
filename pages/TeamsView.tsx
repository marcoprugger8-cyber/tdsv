import React, { useContext, useMemo } from 'react';
import { DataContext } from '../types';
import { Team, Match } from '../types';
import { ShieldIcon, TrophyIcon, StarIcon } from '../components/icons';

const FormIndicator: React.FC<{ teamId: string; matches: Match[] }> = ({ teamId, matches }) => {
    const teamMatches = matches
        .filter(m => !m.isUpcoming && (m.homeTeamId === teamId || m.awayTeamId === teamId))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5)
        .reverse();

    return (
        <div className="flex space-x-1.5">
            {teamMatches.length > 0 ? teamMatches.map((match, index) => {
                const isHome = match.homeTeamId === teamId;
                let result = 'D';
                let color = 'bg-slate-600';
                
                if ((isHome && match.legs_home! > match.legs_away!) || (!isHome && match.legs_away! > match.legs_home!)) {
                    result = 'W';
                    color = 'bg-emerald-500';
                } else if ((isHome && match.legs_home! < match.legs_away!) || (!isHome && match.legs_away! < match.legs_home!)) {
                    result = 'L';
                    color = 'bg-rose-500';
                }
                
                return (
                    <div key={`${match.id}-${index}`} className={`h-5 w-5 flex items-center justify-center rounded-full text-xs font-bold text-white ${color} ring-2 ring-slate-900/50`} title={`${match.date}: ${result} (${isHome ? match.legs_home : match.legs_away}:${isHome ? match.legs_away : match.legs_home})`}>
                        {result}
                    </div>
                );
            }) : <div className="text-xs text-slate-500">No recent matches</div>}
        </div>
    );
};

const RankBadge: React.FC<{ rank: number }> = ({ rank }) => {
    const rankColor = rank === 1 ? 'text-amber-400' : rank === 2 ? 'text-slate-300' : rank === 3 ? 'text-amber-600' : 'text-slate-500';
    const bgColor = rank === 1 ? 'bg-amber-400/10' : rank === 2 ? 'bg-slate-300/10' : rank === 3 ? 'bg-amber-600/10' : 'bg-slate-800/50';
    if (rank <= 3) {
        return (
            <div className={`absolute top-4 right-4 flex items-center justify-center h-8 w-8 rounded-full ${bgColor}`}>
                <TrophyIcon className={`h-5 w-5 ${rankColor}`} />
            </div>
        );
    }
    return (
        <div className={`absolute top-4 right-4 flex items-center justify-center h-8 w-8 rounded-full ${bgColor}`}>
            <span className={`font-bold text-sm ${rankColor}`}>{rank}</span>
        </div>
    );
}

const TeamCard: React.FC<{ team: Team; matches: Match[]; rank: number; isFavorited: boolean; onFavoriteToggle: (teamId: string) => void; }> = ({ team, matches, rank, isFavorited, onFavoriteToggle }) => {
    const { navigate } = useContext(DataContext);

    const handleFavoriteClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        onFavoriteToggle(team.id);
    }

    return (
        <div 
            onClick={() => navigate(`#/teams/${team.id}`)} 
            className="relative cursor-pointer group block bg-slate-900/70 backdrop-blur-xl border border-slate-800 rounded-xl shadow-lg hover:shadow-primary-500/10 transition-all duration-300 ease-in-out transform hover:-translate-y-1"
            style={{ transformStyle: 'preserve-3d' }}
        >
            <div className="absolute -inset-px rounded-xl border-2 border-transparent opacity-0 [background:linear-gradient(var(--quick-links-hover-bg,transparent),var(--quick-links-hover-bg,transparent))_padding-box,linear-gradient(to_right,theme(colors.emerald.400),theme(colors.primary.400))_border-box] group-hover:opacity-100 transition-opacity duration-300 [--quick-links-hover-bg:theme(colors.slate.800)]"
                 style={{ transform: 'translateZ(-1px)' }}
            ></div>
            
            <div className="relative p-5">
                <RankBadge rank={rank} />
                <button 
                    onClick={handleFavoriteClick}
                    className="absolute top-4 left-4 p-2 text-slate-500 hover:text-amber-400 transition-colors z-10"
                    title={isFavorited ? "Remove from favorites" : "Add to favorites"}
                >
                    <StarIcon className={`w-5 h-5 ${isFavorited ? 'text-amber-400 fill-current' : ''}`} />
                </button>
                <div className="flex items-center">
                     <div className="flex-shrink-0 bg-slate-800/80 p-3 rounded-lg border border-slate-700">
                        <ShieldIcon className="h-7 w-7 text-primary-400"/>
                    </div>
                    <div className="ml-4">
                        <h3 className="text-lg font-bold text-white truncate pr-8">{team.name}</h3>
                    </div>
                </div>
                <div className="mt-5 flex justify-between items-end">
                    <div>
                        <div className="text-xs text-slate-500 font-medium mb-2 uppercase tracking-wider">Form</div>
                        <FormIndicator teamId={team.id} matches={matches} />
                    </div>
                    <div className="text-right">
                         <div className="text-5xl font-extrabold text-white bg-clip-text text-transparent bg-gradient-to-br from-slate-200 to-slate-400">{team.points}</div>
                        <div className="text-sm font-medium text-slate-400 -mt-1">Points</div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export const TeamsView: React.FC = () => {
    const { teams, matches, favoritedTeamId, setFavoritedTeamId } = useContext(DataContext);
    
    const handleFavoriteToggle = (teamId: string) => {
        setFavoritedTeamId(favoritedTeamId === teamId ? null : teamId);
    };

    // Create a stable, correctly sorted list for ranking purposes. This prevents bugs if the `teams` array from context is unsorted.
    const rankedTeams = useMemo(() => {
        return [...teams].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
    }, [teams]);

    // Create a map from team ID to its correct rank.
    const teamRanks = useMemo(() => {
        return new Map(rankedTeams.map((team, index) => [team.id, index + 1]));
    }, [rankedTeams]);

    // This list is for display, with the favorited team at the top. It uses the guaranteed sorted list as its base.
    const displayTeams = useMemo(() => {
        if (!favoritedTeamId) return rankedTeams;
        
        const favorited = rankedTeams.find(t => t.id === favoritedTeamId);
        const others = rankedTeams.filter(t => t.id !== favoritedTeamId);
        
        return favorited ? [favorited, ...others] : rankedTeams;
    }, [rankedTeams, favoritedTeamId]);

    return (
        <div className="animate-fade-in">
            <h1 className="text-4xl font-extrabold tracking-tight text-white mb-8 [text-wrap:balance]">Team Rankings</h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {displayTeams.map((team) => {
                    // Use the reliable rank from the map, ensuring it's always correct.
                    const rank = teamRanks.get(team.id) || 0;
                    return (
                        <TeamCard 
                            key={team.id} 
                            team={team} 
                            matches={matches} 
                            rank={rank} 
                            isFavorited={team.id === favoritedTeamId}
                            onFavoriteToggle={handleFavoriteToggle}
                        />
                    )
                })}
            </div>
        </div>
    );
};