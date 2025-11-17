import React, { useContext, useMemo } from 'react';
import { DataContext, Player, SinglesUpset, WeeklyAwardWinners, PowerRanking, Team, Match } from '../types';
import { StatCard } from '../components/StatCard';
import { ShieldIcon, UsersIcon, DartsIcon, CalendarIcon, BombIcon, FlameIcon, ArrowUpIcon, ArrowDownIcon, MinusIcon, CrosshairIcon, AwardIcon, StarIcon } from '../components/icons';
import { findBiggestSinglesUpset, getWeeklyTopPerformers, calculateTeamPowerRankings } from '../services/dataProcessor';

const MyTeamCard: React.FC<{ team: Team, rank: number, upcomingMatch?: Match, matches: Match[], teamsMap: Map<string, string>, navigate: (path: string) => void }> = ({ team, rank, upcomingMatch, matches, teamsMap, navigate }) => {
    
    const teamMatches = matches
        .filter(m => !m.isUpcoming && (m.homeTeamId === team.id || m.awayTeamId === team.id))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5)
        .reverse();

    return (
        <div className="bg-gradient-to-br from-primary-900/50 to-slate-900/50 border border-primary-500/30 rounded-xl shadow-2xl p-6 relative overflow-hidden">
             <StarIcon className="absolute -top-4 -right-4 w-24 h-24 text-primary-500/10" />
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center">
               <StarIcon className="w-6 h-6 mr-3 text-amber-400 fill-current" />
               Meine Mannschaft
            </h2>
            <div className="flex flex-col sm:flex-row justify-between sm:items-center">
                <div onClick={() => navigate(`#/teams/${team.id}`)} className="cursor-pointer group">
                    <p className="text-3xl font-extrabold text-white group-hover:text-primary-300 transition-colors">{team.name}</p>
                    <p className="text-lg text-slate-400">Rank #{rank} • {team.points} Points</p>
                </div>
                <div className="mt-4 sm:mt-0 flex items-center space-x-1.5">
                    <span className="text-xs text-slate-400 mr-2">Form:</span>
                     {teamMatches.length > 0 ? teamMatches.map((match, index) => {
                        const isHome = match.homeTeamId === team.id;
                        let result = 'D';
                        let color = 'bg-slate-600';
                        if ((isHome && match.legs_home! > match.legs_away!) || (!isHome && match.legs_away! > match.legs_home!)) {
                            result = 'W'; color = 'bg-emerald-500';
                        } else if ((isHome && match.legs_home! < match.legs_away!) || (!isHome && match.legs_away! < match.legs_home!)) {
                            result = 'L'; color = 'bg-rose-500';
                        }
                        return (
                            <div key={`${match.id}-${index}`} className={`h-6 w-6 flex items-center justify-center rounded-full text-xs font-bold text-white ${color} ring-2 ring-slate-900/50`}>
                                {result}
                            </div>
                        );
                    }) : <span className="text-xs text-slate-500">N/A</span>}
                </div>
            </div>
             {upcomingMatch && (
                <div className="mt-6 bg-slate-800/50 p-4 rounded-lg">
                    <p className="text-xs uppercase text-slate-400 font-semibold tracking-wider">Nächstes Spiel</p>
                    <div className="flex justify-between items-center mt-2">
                        <p className="font-medium text-white">{upcomingMatch.homeTeamId === team.id ? 'vs.' : '@'} {teamsMap.get(upcomingMatch.homeTeamId === team.id ? upcomingMatch.awayTeamId : upcomingMatch.homeTeamId)}</p>
                        <p className="text-sm text-slate-300 flex items-center"><CalendarIcon className="w-4 h-4 mr-2"/>{upcomingMatch.date}</p>
                    </div>
                </div>
            )}
        </div>
    )
}


const PowerRankingCard: React.FC<{ rankings: PowerRanking[], navigate: (path: string) => void }> = ({ rankings, navigate }) => {
    const RankChangeIcon = ({ change }: { change: number }) => {
        if (change > 0) return <ArrowUpIcon className="w-4 h-4 text-emerald-400" title={`Moved up ${change} places`} />;
        if (change < 0) return <ArrowDownIcon className="w-4 h-4 text-rose-400" title={`Moved down ${Math.abs(change)} places`} />;
        return <MinusIcon className="w-4 h-4 text-slate-500" title="No change" />;
    };

    const RankNumber: React.FC<{rank: number}> = ({rank}) => {
        const rankColor = rank === 1 ? 'text-amber-400' : rank === 2 ? 'text-slate-300' : rank === 3 ? 'text-amber-600' : 'text-slate-500';
        return <span className={`font-bold text-lg w-8 text-center ${rankColor}`}>{rank}</span>
    }

    return (
        <div>
            <h2 className="text-3xl font-bold mb-4 text-white">Power Rankings</h2>
            <div className="bg-slate-900/70 backdrop-blur-xl border border-slate-800 rounded-xl shadow-lg">
                <ul className="divide-y divide-slate-800">
                    {rankings.map(({ team, rank, rankChange }, index) => (
                         <li key={team.id} className="p-4 hover:bg-slate-800/60 cursor-pointer transition-colors duration-200 animate-slide-up" style={{ animationDelay: `${index * 30}ms`}} onClick={() => navigate(`#/teams/${team.id}`)}>
                            <div className="flex justify-between items-center">
                                <div className="flex items-center">
                                    <RankNumber rank={rank} />
                                    <p className="font-semibold text-white ml-3">{team.name}</p>
                                </div>
                                <div className="flex items-center space-x-4">
                                    <span className="font-mono text-sm font-semibold text-slate-300">{team.points} PTS</span>
                                    <RankChangeIcon change={rankChange} />
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    )
}

const HallOfFameCard: React.FC<{ awards: WeeklyAwardWinners, upset: SinglesUpset | null, navigate: (path: string) => void }> = ({ awards, upset, navigate }) => {
    const Award: React.FC<{ icon: React.ReactNode, title: string, player?: Player | null, value: string | number, valueLabel: string }> = ({ icon, title, player, value, valueLabel }) => (
        <div className="p-4 hover:bg-slate-800/60 rounded-lg cursor-pointer transition-colors duration-200 flex items-center justify-between" onClick={() => player && navigate(`/players/${player.id}`)}>
            <div className="flex items-center">
                {icon}
                <div className="ml-4">
                    <p className="text-xs uppercase text-slate-400 font-semibold tracking-wider">{title}</p>
                    <p className="font-bold text-white">{player?.name || 'N/A'}</p>
                </div>
            </div>
            <p className="text-right font-mono text-xl font-semibold">{value} <span className="text-sm text-slate-500">{valueLabel}</span></p>
        </div>
    );

    return (
        <div>
            <h2 className="text-3xl font-bold mb-4 text-white">Hall of Fame</h2>
            <div className="bg-slate-900/70 backdrop-blur-xl border border-slate-800 rounded-xl shadow-lg divide-y divide-slate-800">
                {awards.mvp && (
                     <Award 
                        icon={<AwardIcon className="w-8 h-8 text-amber-400"/>}
                        title="MVP of the Week"
                        player={awards.mvp.player}
                        value={`+${awards.mvp.eloChange}`}
                        valueLabel="ELO"
                    />
                )}
                {awards.sharpshooter && (
                     <Award 
                        icon={<CrosshairIcon className="w-8 h-8 text-primary-400"/>}
                        title="Sharpshooter"
                        player={awards.sharpshooter.player}
                        value={`+${awards.sharpshooter.legDiff}`}
                        valueLabel="Leg Diff"
                    />
                )}
                {awards.onFire && (
                    <Award 
                        icon={<FlameIcon className="w-8 h-8 text-rose-400"/>}
                        title="On Fire"
                        player={awards.onFire.player}
                        value={awards.onFire.streak}
                        valueLabel="Win Streak"
                    />
                )}
                 {upset && (
                    <div className="p-4 hover:bg-slate-800/60 rounded-b-lg cursor-pointer transition-colors duration-200" onClick={() => navigate(`/matches/${upset.match.id}`)}>
                        <div className="flex items-center">
                             <BombIcon className="w-8 h-8 text-rose-400"/>
                            <div className="ml-4">
                                <p className="text-xs uppercase text-slate-400 font-semibold tracking-wider">Upset of the Week</p>
                                <p className="font-bold text-white">{upset.player.name} <span className="font-normal text-slate-400">beat</span> {upset.opponent.name}</p>
                            </div>
                        </div>
                         <p className="text-right mt-2 font-mono text-xl font-semibold text-rose-400">-{Math.round(upset.eloDiff)} <span className="text-sm text-slate-500">ELO Diff</span></p>
                    </div>
                )}
                {!awards.mvp && !awards.sharpshooter && !awards.onFire && !upset && (
                    <p className="p-6 text-center text-slate-500">No notable performances in the last 7 days.</p>
                )}
            </div>
        </div>
    )
};

export const DashboardView: React.FC = () => {
    const { teams, players, matches, upcomingMatches, navigate, favoritedTeamId } = useContext(DataContext);
    
    const biggestUpset = useMemo(() => findBiggestSinglesUpset(matches, players, 7), [matches, players]);
    const weeklyAwards = useMemo(() => getWeeklyTopPerformers(matches, players, 7), [matches, players]);
    const powerRankings = useMemo(() => calculateTeamPowerRankings(matches, teams, players), [matches, teams, players]);
    const teamsMap = useMemo(() => new Map(teams.map(t => [t.id, t.name])), [teams]);

    const favoritedTeam = useMemo(() => favoritedTeamId ? teams.find(t => t.id === favoritedTeamId) : null, [favoritedTeamId, teams]);
    const favoritedTeamRank = useMemo(() => favoritedTeam ? powerRankings.find(pr => pr.team.id === favoritedTeam.id)?.rank || 0 : 0, [favoritedTeam, powerRankings]);
    const favoritedTeamUpcomingMatch = useMemo(() => favoritedTeam ? upcomingMatches.find(m => m.homeTeamId === favoritedTeam.id || m.awayTeamId === favoritedTeam.id) : undefined, [favoritedTeam, upcomingMatches]);


    return (
        <div className="animate-fade-in">
            <h1 className="text-4xl font-extrabold tracking-tight text-white mb-8 [text-wrap:balance]">League Dashboard</h1>
            
            {favoritedTeam && (
                <div className="mb-8">
                    <MyTeamCard 
                        team={favoritedTeam}
                        rank={favoritedTeamRank}
                        upcomingMatch={favoritedTeamUpcomingMatch}
                        matches={matches}
                        teamsMap={teamsMap}
                        navigate={navigate}
                    />
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatCard title="Active Teams" value={teams.length} icon={<ShieldIcon className="w-7 h-7 text-primary-400" />} />
                <StatCard title="Ranked Players" value={players.length} icon={<UsersIcon className="w-7 h-7 text-emerald-400" />} />
                <StatCard title="Matches Played" value={matches.length} icon={<DartsIcon className="w-7 h-7 text-rose-400" />} />
                <StatCard title="Upcoming" value={upcomingMatches.length} icon={<CalendarIcon className="w-7 h-7 text-slate-400" />} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                    <PowerRankingCard rankings={powerRankings} navigate={navigate} />
                </div>
                <div className="space-y-8">
                    <HallOfFameCard awards={weeklyAwards} upset={biggestUpset} navigate={navigate} />
                </div>
            </div>
        </div>
    );
};