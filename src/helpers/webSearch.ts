import fetch from "node-fetch";
import * as cheerio from "cheerio";


export interface SearchResult {
    title: string;
    url: string;
    snippet: string;
}

/**
 * Zoekt op het web via DuckDuckGo HTML scraping
 * 
 * @param query - De zoekterm
 * @param maxResults - Maximum aantal resultaten (default: 5)
 * @returns Array van search results
 */
export async function searchWeb(
    query: string,
    maxResults: number = 5 
): Promise<SearchResult[]> {
    try {
        const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;

        const response = await fetch(
            url, {
                headers: {
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
                }
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const html = await response.text();
            const $ = cheerio.load(html);

            const results: SearchResult[] = [];

            $(".result").each((index, element) => { // DuckDuckGo gebruikt de class "result" voor zoekresultaten dus vind alle elem met result class
                if(results.length >= maxResults) {
                    return false; // stop itereren als we genoeg resultaten hebben
                }

                const title = $(element).find(".result__title").text().trim();

                const snippet = $(element).find('.result__snippet').text().trim();

                const url = $(element).find('.result__url').attr('href') || '';

                if(title && url) {
                    results.push({
                        title,
                        url,
                        snippet
                    }); 
                }
            });

            return results;
    } catch(error) {
        throw error;
    }
}

export function formatSearchResults(results: SearchResult[]): string {
    if(results.length === 0) {
        return "Geen resultaten gevonden.";
    }

    return results.map((result, index) => {
        return `${index + 1}. ${result.title} URL: ${result.url}${result.snippet}`.trim();
    }).join("\n\n");
}