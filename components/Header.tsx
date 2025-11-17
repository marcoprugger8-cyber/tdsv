import React, { useContext, useState, useRef, useEffect } from 'react';
import { DataContext } from '../types';
import { UploadIcon, UsersIcon, ShieldIcon, AlertTriangleIcon, TableIcon, DatabaseIcon, DownloadIcon, SearchIcon, CalendarIcon, MoreVerticalIcon, DartsIcon, HomeIcon, LineChartIcon } from './icons';

interface HeaderProps {
    onUploadMatchesClick: () => void;
    onUpdateTableClick: () => void;
    onUploadFixturesClick: () => void;
    reviewCount: number;
    onImport: () => void;
    onExport: () => void;
    onSearchClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onUploadMatchesClick, onUpdateTableClick, reviewCount, onImport, onExport, onSearchClick, onUploadFixturesClick }) => {
    const { navigate } = useContext(DataContext);
    const [isUploadMenuOpen, setIsUploadMenuOpen] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const uploadMenuRef = useRef<HTMLDivElement>(null);
    const mobileMenuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (uploadMenuRef.current && !uploadMenuRef.current.contains(event.target as Node)) {
                setIsUploadMenuOpen(false);
            }
            if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target as Node)) {
                setIsMobileMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);


    const NavLink: React.FC<{ path: string; icon: React.ReactNode; text: string; isBadge?: boolean }> = ({ path, icon, text, isBadge }) => {
        const currentHash = window.location.hash || '#/';
        let isActive = false;
        if (path === '#/') {
            isActive = currentHash === '#/' || currentHash === '' || currentHash === '#/dashboard';
        } else {
            isActive = currentHash.startsWith(path);
        }

        return (
            <button onClick={() => navigate(path)} className={`relative group flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive ? 'bg-slate-700/50 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-700/30'}`}>
                {icon}
                <span className="ml-3">{text}</span>
                {isBadge && reviewCount > 0 && (
                     <span className="absolute top-0 right-0 -mt-1 -mr-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-xs font-semibold text-white ring-2 ring-slate-900">
                        {reviewCount}
                    </span>
                )}
            </button>
        );
    }

    return (
        <header className="bg-slate-900/70 backdrop-blur-lg sticky top-0 z-40 border-b border-slate-800">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex h-16 items-center justify-between">
                    <div className="flex items-center">
                        <button onClick={() => navigate('#/')} className="flex-shrink-0 flex items-center text-white transition-transform hover:scale-105 group">
                            <DartsIcon className="h-8 w-8 text-primary-500 group-hover:text-primary-400 transition-colors" />
                            <span className="ml-3 text-xl font-bold tracking-wider group-hover:text-slate-200 transition-colors">TDSV</span>
                        </button>
                        <div className="hidden md:ml-6 md:flex md:items-center">
                            <nav className="flex items-baseline space-x-2">
                                <NavLink path="#/" icon={<HomeIcon className="h-5 w-5" />} text="Dashboard" />
                                <NavLink path="#/teams" icon={<ShieldIcon className="h-5 w-5" />} text="Teams" />
                                <NavLink path="#/players" icon={<UsersIcon className="h-5 w-5" />} text="Players" />
                                <NavLink path="#/stats" icon={<LineChartIcon className="h-5 w-5" />} text="Stats" />
                                <NavLink path="#/review" icon={<AlertTriangleIcon className="h-5 w-5" />} text="Review" isBadge />
                            </nav>
                        </div>
                    </div>
                    {/* Desktop Buttons */}
                    <div className="hidden md:flex items-center space-x-2 sm:space-x-3">
                         <button
                            onClick={onSearchClick}
                            type="button"
                            className="flex items-center text-left text-sm text-slate-400 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 px-3 py-2 transition-colors"
                            title="Search (⌘K or /)"
                        >
                            <SearchIcon className="h-4 w-4 mr-2 flex-shrink-0" />
                            <span className="flex-auto">Suche...</span>
                            <kbd className="ml-4 text-xs font-sans text-slate-500 hidden lg:inline-block">
                                <abbr title="Command" className="no-underline">⌘</abbr>K
                            </kbd>
                        </button>
                        <div className="relative" ref={uploadMenuRef}>
                            <button
                                onClick={() => setIsUploadMenuOpen(prev => !prev)}
                                type="button"
                                className="inline-flex items-center rounded-lg bg-gradient-to-br from-primary-600 to-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:scale-105 transition-transform"
                            >
                                <UploadIcon className="mr-2 -ml-1 h-5 w-5" />
                                <span>Upload</span>
                                <svg className={`-mr-1 ml-2 h-5 w-5 transform transition-transform duration-200 ${isUploadMenuOpen ? 'rotate-180' : ''}`} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                                </svg>
                            </button>

                            {isUploadMenuOpen && (
                                <div className="origin-top-right absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-slate-800/80 backdrop-blur-md ring-1 ring-slate-700 focus:outline-none z-50 animate-fade-in-down">
                                    <div className="py-1" role="menu" aria-orientation="vertical" aria-labelledby="options-menu">
                                        <button
                                            onClick={() => { onUploadMatchesClick(); setIsUploadMenuOpen(false); }}
                                            className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-700/50"
                                            role="menuitem"
                                        >
                                            <UploadIcon className="mr-3 h-5 w-5 text-slate-400" />
                                            <span>Match Results</span>
                                        </button>
                                        <button
                                            onClick={() => { onUploadFixturesClick(); setIsUploadMenuOpen(false); }}
                                            className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-700/50"
                                            role="menuitem"
                                        >
                                            <CalendarIcon className="mr-3 h-5 w-5 text-slate-400" />
                                            <span>Upcoming Fixtures</span>
                                        </button>
                                        <div className="border-t border-slate-700 my-1"></div>
                                        <button
                                            onClick={() => { onUpdateTableClick(); setIsUploadMenuOpen(false); }}
                                            className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-700/50"
                                            role="menuitem"
                                        >
                                            <TableIcon className="mr-3 h-5 w-5 text-slate-400" />
                                            <span>League Table</span>
                                        </button>
                                        <div className="border-t border-slate-700 my-1"></div>
                                        <button onClick={() => { onImport(); setIsUploadMenuOpen(false); }} className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-700/50" role="menuitem">
                                            <DatabaseIcon className="mr-3 h-5 w-5 text-slate-400" /><span>Import from File</span>
                                        </button>
                                        <button onClick={() => { onExport(); setIsUploadMenuOpen(false); }} className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-700/50" role="menuitem">
                                            <DownloadIcon className="mr-3 h-5 w-5 text-slate-400" /><span>Export to File</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                    {/* Mobile Buttons */}
                    <div className="flex items-center space-x-2 md:hidden">
                        <button
                            onClick={onSearchClick}
                            type="button"
                            className="inline-flex items-center justify-center rounded-md p-2 text-slate-300 hover:bg-slate-700"
                            title="Search"
                        >
                            <SearchIcon className="h-5 w-5" />
                        </button>
                        <div className="relative" ref={mobileMenuRef}>
                            <button onClick={() => setIsMobileMenuOpen(prev => !prev)} className="inline-flex items-center justify-center rounded-md p-2 text-slate-300 hover:bg-slate-700">
                                <MoreVerticalIcon className="h-5 w-5" />
                            </button>
                             {isMobileMenuOpen && (
                                <div className="origin-top-right absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-slate-800/80 backdrop-blur-md ring-1 ring-slate-700 focus:outline-none z-50 animate-fade-in-down">
                                    <div className="py-1" role="menu" aria-orientation="vertical" aria-labelledby="options-menu">
                                        <div className="px-4 pt-2 pb-1 text-xs font-semibold uppercase text-slate-400">Upload</div>
                                        <button onClick={() => { onUploadMatchesClick(); setIsMobileMenuOpen(false); }} className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-700/50" role="menuitem">
                                            <UploadIcon className="mr-3 h-5 w-5 text-slate-400" /><span>Match Results</span>
                                        </button>
                                        <button onClick={() => { onUploadFixturesClick(); setIsMobileMenuOpen(false); }} className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-700/50" role="menuitem">
                                            <CalendarIcon className="mr-3 h-5 w-5 text-slate-400" /><span>Upcoming Fixtures</span>
                                        </button>
                                        <button onClick={() => { onUpdateTableClick(); setIsMobileMenuOpen(false); }} className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-700/50" role="menuitem">
                                            <TableIcon className="mr-3 h-5 w-5 text-slate-400" /><span>League Table</span>
                                        </button>
                                        <div className="border-t border-slate-700 my-1"></div>
                                        <div className="px-4 pt-2 pb-1 text-xs font-semibold uppercase text-slate-400">Data</div>
                                        <button onClick={() => { onImport(); setIsMobileMenuOpen(false); }} className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-700/50" role="menuitem">
                                            <DatabaseIcon className="mr-3 h-5 w-5 text-slate-400" /><span>Import from File</span>
                                        </button>
                                        <button onClick={() => { onExport(); setIsMobileMenuOpen(false); }} className="w-full text-left flex items-center px-4 py-2 text-sm text-slate-200 hover:bg-slate-700/50" role="menuitem">
                                            <DownloadIcon className="mr-3 h-5 w-5 text-slate-400" /><span>Export to File</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
};