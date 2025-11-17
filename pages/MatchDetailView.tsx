import React, { useContext, useMemo } from 'react';
import { DataContext } from '../types';
import { Match, Game, Player } from '../types';
import { CalendarIcon, ShieldIcon, UsersIcon, TrendingUpIcon, AwardIcon } from '../components/icons';
import { getEloChangesForMatch } from '../services/dataProcessor';

// Component to render a single game within the match
const GameCard: React.FC<{ game: Game }> = ({ game }) => {
    const { players, navigate } = useContext(DataContext);
    const playersMap = useMemo(() => new Map(players.map(p => [p.id, p.name])), [players]);

    const renderPlayerName = (playerId: string) => (
        <button onClick={() => navigate(`#/players/${playerId}`)} className="font-medium text-white hover:underline">
            {playersMap.get(playerId) || 'Unknown Player'}
        </button>
    );

    const renderPair = (pairIds: string[]) => (
        <div className="flex flex-col items-start space-y-1">
            {pairIds.map(id => <div key={id}>{renderPlayerName(id)}</div>)}
        </div>
    );
    
    const renderPairRight = (pairIds: string[]) => (
         <div className="flex flex-col items-end space-y-1">
            {pairIds.map(id => <div key={id}>{renderPlayerName(id)}</div>)}
        </div>
    );

    const homePlayerContent = game.type === 'singles' ? renderPlayerName(game.homePlayerId!) : renderPair(game.homePair!);
    const awayPlayerContent = game.type === 'singles' ? renderPlayerName(game.awayPlayerId!) : renderPairRight(game.awayPair!);
    
    const homeWon = game.legs_home > game.legs_away;

    return (
        <div className="bg-slate-800 rounded-lg p-4 flex items-center justify-between text-sm sm:text-base">
            <div className={`w-2/5 text-left ${homeWon ? 'font-bold' : ''}`}>
                {homePlayerContent}
            </div>
            <div className="w-1/5 text-center flex-shrink-0">
                 <span className={`px-3 py-1 sm:px-4 sm:py-1 inline-flex text-base sm:text-lg leading-5 font-semibold rounded-full ${homeWon ? 'bg-emerald-900/50 text-emerald-300' : 'bg-slate-700 text-slate-300'}`}>
                    {game.legs_home}
                 </span>
                 <span className="mx-1 sm:mx-2 text-slate-500">:</span>
                  <span className={`px-3 py-1 sm:px-4 sm:py-1 inline-flex text-base sm:text-lg leading-5 font-semibold rounded-full ${!homeWon ? 'bg-emerald-900/50 text-emerald-300' : 'bg-slate-700 text-slate-300'}`}>
                    {game.legs_away}
                 </span>
            </div>
            <div className={`w-2/5 text-right ${!homeWon ? 'font-bold' : ''}`}>
                {awayPlayerContent}
            </div>
        </div>
    );
};

const KeyPerformances: React.FC<{ match: Match }> = ({ match }) => {
    const { matches, players } = useContext(DataContext);
    const eloChanges = useMemo(() => getEloChangesForMatch(match, matches, players), [match, matches, players]);

    const playerOfTheMatch = eloChanges.length > 0 ? eloChanges[0] : null;

    if (!playerOfTheMatch) return null;

    return (
        <div>
            <h2 className="text-2xl font-bold mb-4 text-white flex items-center">
                <TrendingUpIcon className="w-6 h-6 mr-3 text-primary-400" />
                Key Performances
            </h2>
             <div className="bg-slate-800 rounded-lg shadow-lg">
                <div className="p-4 bg-gradient-to-r from-amber-500/10 to-slate-800/0 border-l-4 border-amber-400 rounded-t-lg">
                    <div className="flex items-center">
                        <AwardIcon className="w-8 h-8 text-amber-400 mr-4"/>
                        <div>
                            <p className="text-xs uppercase text-amber-400 font-semibold tracking-wider">Player of the Match</p>
                            <p className="text-xl font-bold text-white">{playerOfTheMatch.playerName}</p>
                        </div>
                    </div>
                </div>
                <ul className="divide-y divide-slate-700">
                    {eloChanges.map(p => (
                        <li key={p.playerId} className="p-4 flex justify-between items-center text-sm">
                            <p className="font-medium text-white">{p.playerName}</p>
                            <div className="flex items-center space-x-4">
                                <span className="font-mono text-slate-400">{p.eloBefore}</span>
                                <span className={`font-bold font-mono text-lg ${p.change > 0 ? 'text-emerald-400' : p.change < 0 ? 'text-rose-400' : 'text-slate-500'}`}>
                                    {p.change > 0 ? '+' : ''}{p.change}
                                </span>
                                <span className="font-mono w-12 text-right">{p.eloAfter}</span>
                            </div>
                        </li>
                    ))}
                </ul>
             </div>
        </div>
    );
};


export const MatchDetailView: React.FC<{ matchId: string }> = ({ matchId }) => {
    const { matches, teams, navigate } = useContext(DataContext);
    const teamsMap = useMemo(() => new Map(teams.map(t => [t.id, t.name])), [teams]);
    
    const match = useMemo(() => matches.find(m => m.id === matchId), [matches, matchId]);

    if (!match) return <div className="text-center py-10">Match not found.</div>;

    const homeTeamName = teamsMap.get(match.homeTeamId) || 'Unknown Team';
    const awayTeamName = teamsMap.get(match.awayTeamId) || 'Unknown Team';

    return (
        <div className="animate-fade-in">
            <button onClick={() => window.history.back()} className="text-sm text-primary-400 hover:underline mb-4 inline-block">&larr; Back</button>
            
            <div className="bg-slate-800 rounded-lg shadow-lg p-6 mb-8">
                <div className="flex flex-col md:flex-row justify-between items-center text-center md:text-left">
                    <button onClick={() => navigate(`#/teams/${match.homeTeamId}`)} className="flex items-center group mb-4 md:mb-0">
                        <ShieldIcon className="h-10 w-10 text-primary-400" />
                        <span className="ml-4 text-3xl font-bold text-white group-hover:underline">{homeTeamName}</span>
                    </button>

                    <div className="font-mono text-5xl font-extrabold text-white tracking-tighter my-4 md:my-0">
                        {match.legs_home} : {match.legs_away}
                    </div>

                    <button onClick={() => navigate(`#/teams/${match.awayTeamId}`)} className="flex items-center group flex-row-reverse md:flex-row">
                         <span className="mr-4 md:ml-4 text-3xl font-bold text-white group-hover:underline">{awayTeamName}</span>
                        <ShieldIcon className="h-10 w-10 text-rose-400" />
                    </button>
                </div>
                 <div className="text-center mt-4 text-slate-400 flex items-center justify-center">
                    <CalendarIcon className="w-4 h-4 mr-2" />
                    <span>{match.date}</span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                 <div className="lg:col-span-2 space-y-3">
                    <h2 className="text-2xl font-bold mb-1 text-white flex items-center">
                        <UsersIcon className="w-6 h-6 mr-3 text-primary-400" />
                        Individual Games
                    </h2>
                    {match.games.map((game, index) => (
                        <GameCard key={index} game={game} />
                    ))}
                </div>
                 <div className="lg:col-span-1">
                    <KeyPerformances match={match} />
                </div>
            </div>
        </div>
    );
};