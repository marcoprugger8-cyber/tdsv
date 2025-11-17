

import { GoogleGenAI, Type } from "@google/genai";
// Fix: Removed 'Partial' from import as it's a built-in TypeScript utility type.
import { Match, ProcessedImport, ReviewItem, ProcessedTableImport, Team } from '../types';

const fileToGenerativePart = async (file: File) => {
  const base64EncodedData = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: {
      data: base64EncodedData,
      mimeType: file.type,
    },
  };
};

// FIX: Removed markdown bolding and quoted schema keys to avoid confusing the TypeScript parser.
const PROMPT_TABLE = `
You are an expert OCR and data extraction agent for dart league tables. Analyze the provided image of a league standings table. Your task is to extract all teams listed and their corresponding points.

Follow these rules strictly:
1.  "JSON Structure": Your entire response MUST be a single JSON object with one key: "teams".
    - "teams": An array of Team objects you have extracted.
2.  "Team Object Schema": Each object in the "teams" array must follow this schema:
    - "name": (string) The full name of the team.
    - "points": (number) The total points the team has. This is the most important value to find for each team.
3.  "Data Extraction Logic":
    - Scan the table for columns that typically represent "Team Name" and "Points" (might be labeled "Punkte", "Pts", etc.).
    - For each row, extract the team name and its points.
    - If you cannot find a points column, return an empty array for "teams".
4.  "Normalization": Normalize team names by trimming whitespace and ensuring consistent capitalization (Title Case).
5.  "Empty Response": If no valid team data can be extracted, return an empty JSON object: {"teams": []}.
6.  "Critical": Do not include any explanatory text, markdown formatting, or anything outside of the main JSON object. Your response must be parsable with JSON.parse().
`;

// FIX: Added explicit rules for handling "Lastname, Firstname" format and identifying singles games to fix major data extraction errors.
const PROMPT_MATCHES = `
You are an expert OCR and data extraction agent for German dart league match reports. Your task is to analyze an image of a match report and extract the data according to very specific rules.

IMPORTANT: First, determine the document type. A "Match Report" shows a single, completed match with player names and individual game scores (e.g., 3:1, 3:2). A "Fixture List" shows multiple future matches with dates but NO individual game scores.

IF THE IMAGE IS A FIXTURE LIST AND NOT A COMPLETED MATCH REPORT:
- You MUST create a single item in the "reviewItems" array.
- The "reason" for the review item MUST be exactly: "This appears to be a list of upcoming fixtures. Please use the 'Upload Fixtures' option instead."
- The "matchData" object within the review item can contain placeholder data (e.g., 'Team A' vs 'Team B').
- The "matches" array MUST be empty.
- Stop here and do not proceed with the rules below.

IF THE IMAGE IS A MATCH REPORT, proceed with the following extraction rules:

League Rules - Read Carefully:
1.  A "team match" is between a Home Team and an Away Team.
2.  A team match ideally consists of 10 individual games (singles or doubles).
3.  An individual "game" is won by the first player/pair to win 3 legs. The score for a single game will look like 3:0, 3:1, or 3:2.
4.  The winner of an individual game earns 1 point for their team for the overall team match.
5.  The top-level score for the team match represents the total number of games won. The final score will be between 10:0 and 5:5 (e.g., 6:4).

Your Task & JSON Output Rules:
1.  "JSON Structure": Your entire response MUST be a single JSON object with two keys: "matches" and "reviewItems".
    - "matches": An array of successfully parsed Match objects (only if confidence is high).
    - "reviewItems": An array for matches where you have low confidence or find inconsistencies.
2.  "Match Object Schema":
    - "id": (string) A temporary unique ID.
    - "date": (string) The date of the match in YYYY-MM-DD format.
    - "homeTeamId": (string) The name of the home team. Be precise with the name.
    - "awayTeamId": (string) The name of the away team. Be precise with the name.
    - "legs_home": (number) Total games won by the home team (e.g., 6).
    - "legs_away": (number) Total games won by the away team (e.g., 4).
    - "games": (array) An array of all individual game objects you can find.
        - "type": (string) "singles" or "doubles".
        - "homePlayerId" / "homePair": (string / array of string) Name(s) of home player(s). Be precise with names.
        - "awayPlayerId" / "awayPair": (string / array of string) Name(s) of away player(s). Be precise with names.
        - "legs_home": (number) Legs won by home player/pair in this specific game (e.g., 3).
        - "legs_away": (number) Legs won by away player/pair in this specific game (e.g., 2).
    - "importSource": (string) Leave empty.
    - "timestamp": (number) Use 0.
3.  "Review Item Schema": If uncertain, use this schema:
    - "id": (string) A temporary unique ID.
    - "reason": (string) A brief explanation (e.g., "Score mismatch: 6-4 reported, but game wins calculate to 5-4.", "Only found 8 of 10 games.").
    - "matchData": (object) Your best attempt at the Match object.
    - "originalFileName": (string) Leave empty.
4.  "Extraction & Verification Logic (Crucial!)":
    - Step 1: Your primary goal is to extract ALL VISIBLE individual games and their leg scores. This includes both singles and doubles games.
    - Step 2: For each game, determine the winner (the one with 3 legs).
    - Step 3: Count the total number of games won by the home team and away team based on the games you extracted.
    - Step 4 (Verification):
        - If the number of games you found is NOT 10, OR if the calculated game wins from Step 3 do NOT match the main score reported at the top of the sheet, you MUST place the entire result in the "reviewItems" array.
        - In the "reason" field, explain the discrepancy (e.g., "Only found 9 games", "Score mismatch").
        - Even if putting it in review, you MUST still provide your best effort at extracting all the data in the "matchData" field. DO NOT return an empty "matches" array if you can extract partial data. The goal is to avoid data loss.
    - Game Type Identification: A game is "singles" if it involves one player against another. A game is "doubles" if it involves a pair of players against another pair.
    - Doubles Detection: Recognize pairs using patterns like "Player A & Player B", "Player A / Player B", or two names in one cell.
    - Normalization:
        - Player Name Normalization (CRITICAL): Player names may be written as "Lastname, Firstname". You MUST reformat these to "Firstname Lastname" before outputting them in the JSON. For example, if you see "Hüseyn, Marco", you must return "Marco Hüseyn".
        - General: Trim all whitespace from names and use Title Case for all names.
5.  "Empty Response": Only if the image is completely unreadable, return \`{"matches": [], "reviewItems": []}\`.
6.  "Critical": Your response must be ONLY the JSON object, nothing else.
`;

const PROMPT_FIXTURES = `
You are an expert OCR agent for dart league fixture lists. Your task is to analyze an image of a schedule or list of upcoming matches and extract the fixtures.

Follow these rules strictly:
1.  "JSON Structure": Your entire response MUST be a single JSON object with one key: "matches".
    - "matches": An array of Match objects you have extracted.
2.  "Match Object Schema": Each object in the "matches" array must follow this schema:
    - "date": (string) The date of the match in YYYY-MM-DD format.
    - "homeTeamId": (string) The full name of the home team (usually the one listed first).
    - "awayTeamId": (string) The full name of the away team (usually the one listed second).
3.  "Data Extraction Logic":
    - For each line or entry that represents a match, extract the date, the home team, and the away team.
    - IGNORE any scores, points, player names, or other data. You are only interested in future matches.
    - If a date is mentioned for a group of matches, apply that date to all matches in that group.
4.  "Normalization": Normalize team names by trimming whitespace and ensuring consistent capitalization (Title Case).
5.  "Empty Response": If no valid fixture data can be extracted, return an empty JSON object: {"matches": []}.
6.  "Critical": Do not include any explanatory text, markdown formatting, or anything outside of the main JSON object. Your response must be parsable with JSON.parse().
`;


export const extractTableDataFromImage = async (file: File): Promise<ProcessedTableImport> => {
     if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    try {
        const imagePart = await fileToGenerativePart(file);
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [{ parts: [imagePart, { text: PROMPT_TABLE }] }],
            config: {
                responseMimeType: "application/json",
            }
        });
        const jsonString = response.text.trim();
        const parsed = JSON.parse(jsonString) as { teams: Partial<Team>[] };
        return parsed || { teams: [] };

    } catch (error) {
         console.error(`Error processing table file ${file.name}:`, error);
         throw new Error(`Failed to extract data from table. Please check the image and try again. Error: ${error instanceof Error ? error.message : 'Unknown'}`);
    }
}

export const extractDataFromImages = async (files: File[]): Promise<ProcessedImport> => {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    let allMatches: Match[] = [];
    let allReviewItems: ReviewItem[] = [];

    for (const file of files) {
        try {
            const imagePart = await fileToGenerativePart(file);
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: [{ parts: [imagePart, { text: PROMPT_MATCHES }] }],
                config: {
                    responseMimeType: "application/json",
                }
            });

            const jsonString = response.text.trim();
            const parsed = JSON.parse(jsonString) as { matches: Match[], reviewItems: ReviewItem[] };

            if (parsed.matches) {
                const matchesWithSource = parsed.matches.map(m => ({...m, importSource: file.name, id: `match_${Date.now()}_${Math.random()}`}));
                allMatches.push(...matchesWithSource);
            }
            if (parsed.reviewItems) {
                const reviewItemsWithSource = parsed.reviewItems.map(r => ({ ...r, id: `rev_${Date.now()}_${Math.random()}`, originalFileName: file.name, matchData: {...r.matchData, importSource: file.name} }));
                allReviewItems.push(...reviewItemsWithSource);
            }
        } catch (error) {
            console.error(`Error processing file ${file.name}:`, error);
            // Create a review item for failed files
            allReviewItems.push({
                id: `rev_err_${Date.now()}_${Math.random()}`,
                reason: `Failed to process image with error: ${error instanceof Error ? error.message : 'Unknown error'}. Please enter data manually.`,
                matchData: { id: '', date: new Date().toISOString().split('T')[0], homeTeamId: 'Team A', awayTeamId: 'Team B', legs_home: 0, legs_away: 0, games: [], importSource: file.name, timestamp: 0 },
                originalFileName: file.name,
            });
        }
    }
    
    return { matches: allMatches, reviewItems: allReviewItems };
};

export const extractFixturesFromImages = async (files: File[]): Promise<{matches: Match[]}> => {
     if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    let allFixtures: Match[] = [];

    for (const file of files) {
        try {
            const imagePart = await fileToGenerativePart(file);
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: [{ parts: [imagePart, { text: PROMPT_FIXTURES }] }],
                config: {
                    responseMimeType: "application/json",
                }
            });
            const jsonString = response.text.trim();
            const parsed = JSON.parse(jsonString) as { matches: Omit<Match, 'id' | 'importSource' | 'timestamp'>[] };
            
            if (parsed.matches) {
                const fixturesWithMetadata = parsed.matches.map(m => ({
                    ...m,
                    importSource: file.name,
                    timestamp: Date.now(),
                    isUpcoming: true
                })) as Match[];
                allFixtures.push(...fixturesWithMetadata);
            }

        } catch (error) {
             console.error(`Error processing fixture file ${file.name}:`, error);
             // Optionally, you could create a review item or just throw an error for the batch
             throw new Error(`Failed to extract fixtures from ${file.name}. Error: ${error instanceof Error ? error.message : 'Unknown'}`);
        }
    }
    return { matches: allFixtures };
}