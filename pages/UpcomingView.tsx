import React, { useContext } from 'react';
import { DataContext } from '../types';
import { CalendarIcon, ShieldIcon, UploadIcon } from '../components/icons';

interface UpcomingViewProps {
    onUploadFixturesClick: () => void;
}

export const UpcomingView: React.FC<UpcomingViewProps> = ({ onUploadFixturesClick }) => {
    const { upcomingMatches, teams, navigate } = useContext(DataContext);
    const teamsMap = new Map(teams.map(t => [t.id, t.name]));

    return (
        <div className="animate-fade-in">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
                <h1 className="text-3xl font-bold tracking-tight text-white">Upcoming Fixtures</h1>
                <button
                    onClick={onUploadFixturesClick}
                    type="button"
                    className="mt-4 sm:mt-0 inline-flex items-center rounded-md border border-transparent bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-slate-800"
                >
                    <UploadIcon className="mr-2 -ml-1 h-5 w-5" />
                    Upload Fixtures
                </button>
            </div>
            {upcomingMatches.length > 0 ? (
                <div className="space-y-4">
                    {upcomingMatches.map(match => {
                        const homeTeamName = teamsMap.get(match.homeTeamId) || match.homeTeamId;
                        const awayTeamName = teamsMap.get(match.awayTeamId) || match.awayTeamId;
                        return (
                             <div key={match.id} className="bg-slate-800 rounded-lg shadow-lg p-5">
                                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                                    <div className="flex-1">
                                        <div className="flex items-center text-lg font-bold text-white">
                                            <button onClick={() => navigate(`#/teams/${match.homeTeamId}`)} className="flex items-center hover:underline">
                                                <ShieldIcon className="w-5 h-5 mr-2 text-primary-400" />
                                                <span>{homeTeamName}</span>
                                            </button>
                                            <span className="mx-4 text-slate-500">vs</span>
                                            <button onClick={() => navigate(`#/teams/${match.awayTeamId}`)} className="flex items-center hover:underline">
                                                <ShieldIcon className="w-5 h-5 mr-2 text-rose-400" />
                                                <span>{awayTeamName}</span>
                                            </button>
                                        </div>
                                    </div>
                                    <div className="mt-3 sm:mt-0 text-sm text-slate-400 flex items-center flex-shrink-0 sm:ml-6">
                                        <CalendarIcon className="w-4 h-4 mr-2" />
                                        <span>{match.date}</span>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            ) : (
                <div className="text-center py-16 px-6 bg-slate-800 rounded-lg">
                    <CalendarIcon className="mx-auto h-16 w-16 text-slate-600" />
                    <h2 className="mt-4 text-2xl font-bold tracking-tight text-white mb-2">No Fixtures Scheduled</h2>
                    <p className="text-lg text-slate-400">Upload a match schedule to see upcoming games here.</p>
                </div>
            )}
        </div>
    );
};
