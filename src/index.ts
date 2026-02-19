import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListToolsResultSchema,
} from "@modelcontextprotocol/sdk/types.js";
import Database from "better-sqlite3";
import path from "path";
import { isError } from "util";
import * as fs from "fs/promises";
import { start } from "repl";
import { formatSearchResults, searchWeb } from "./helpers/webSearch.js";

const DB_PATH = path.join(process.cwd(), "cities.db");


const server = new Server(
  {
    name: "codebase-explorer",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  },
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  console.error('Client vraagt: welke tools heb je?');

  return {
    tools: [
      {
        name: "web_search",
        description:
          "Zoekt informatie op het web. Gebruik dit voor actuele informatie, nieuws, prijzen, of alles wat niet in je kennis zit. Retourneert top resultaten met titles, URLs en snippets.",
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description:
                "De zoekterm die je wilt gebruiken voor de web search. Wees specifiek en duidelijk in je zoekopdracht om relevante resultaten te krijgen.",
            },
            max_results: {
              type: "number",
              description:
                "Optioneel: het maximum aantal zoekresultaten dat je wilt ontvangen. Standaard is 5. Je kunt dit aanpassen op basis van hoeveel informatie je nodig hebt.",
              default: 5,
            },
          },
          required: ["query"],
        },
      },
      {
        name: "read_file",
        description:
          "leest de inhoud van een bestand. Kan gebruikt worde om code, documentatie te lezen. Optioneel kun je een start en eindregel opgeven om alleen een deel te lezen.",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description:
                "het pad naar het bestand die je wilt lezen, relatief aan de project root. Bijvoorbeeld: 'src/index.ts, 'README.md'.",
            },
            start_line: {
              type: "number",
              description:
                "optioneel: het lijnnummer om te starten met lezen (inclusief). Als niet opgegeven, wordt vanaf het begin van het bestand gelezen.",
            },
            end_line: {
              type: "number",
              description:
                "optioneel: het lijnnummer om te stoppen met lezen (inclusief). Als niet opgegeven, wordt tot het einde van het bestand gelezen.",
            },
          },
          required: ["path"],
        },
      },
      {
        name: "query_database",
        description:
          "voer een SQL query uit op de cities database en retourneer de resultaten als JSON. gebruik Gebruik SELECT queries om data op te halen. Voorbeelden: 'SELECT * FROM cities', 'SELECT name, population FROM cities WHERE country = \"Netherlands\"'",
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description:
                "De SQL query om uit te voeren op de cities database. Alleen SELECT queries zijn toegestaan.",
            },
          },
          required: ["query"],
        },
      },
      {
        name: "zeg_hallo",
        description: "Zegt hallo tegen de gebruiker",
        inputSchema: {
          type: "object",
          properties: {
            naam: {
              type: "string",
              description: "De naam van de gebruiker",
            },
          },
          required: ["naam"],
        },
      },
      {
        name: "calculator",
        description:
          "voert rekenkundige operatie uit van 2 getallen: add, subtract, multiply, divide ",
        inputSchema: {
          type: "object",
          properties: {
            operation: {
              type: "string",
              description:
                "De rekenkundige operatie: add, subtract, multiply, divide",
              enum: ["add", "subtract", "multiply", "divide"],
            },
            a: {
              type: "number",
              description: "Het eerste getal",
            },
            b: {
              type: "number",
              description: "Het tweede getal",
            },
          },
          required: ["operation", "a", "b"],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {

  const { name, arguments: args } = request.params;

  if(name === "web_search") {
    const query = args!.query as string;
    const maxResults = args!.max_results as number || 5;

    try {
      const limit = Math.min(maxResults, 10); // stel een harde limiet in van 10 resultaten
      const results = await searchWeb(query, limit);

      if(results.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: "Geen resultaten gevonden voor je zoekopdracht."
            }
          ]
        };
      }

      const formatted = formatSearchResults(results);
      return {
        content: [
          {
            type: "text",
            text: formatted,
          }
        ]
      };

    } catch(error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        content: [
          {
            type: "text",
            text: `Er is een fout opgetreden tijdens het uitvoeren van de web search: ${errorMessage}`,
          }
        ],
        isError: true,
      }

    }
  }

  if(name == 'read_file') {
    const filePath = args!.path as string;
    const startLine = args!.start_line as number | undefined;
    const endLine = args!.end_line as number | undefined;

    return readFileContent(filePath, startLine, endLine);
  }

  if(name == 'query_database') {
    const query = args!.query as string;

    return executeQuery(query);
  }

  if(name == 'zeg_hallo') {
    const naam = args!.naam as string;
    const resultaat = `Hallo, ${naam}! Leuk je te ontmoeten.`;

    return {
      content: [
        {
        type: "text",
        text: resultaat,
        }
      ]
    }
  }
  if(name == 'calculator') {
    const operation = args!.operation as string;
    const a = args!.a as number;
    const b = args!.b as number;

    let resultaat: number;
    switch(operation) {
      case "add":
        resultaat = a + b;
        break;
      case "subtract":
        resultaat = a - b;
        break;
      case "multiply":
        resultaat = a * b;
        break;
      case "divide":
        if (b === 0) {
          return {
            content: [
              {
                type: "text",
                text: "fout: delen door nul is niet toegestaan."
              }
            ],
            isError: true,
          };
        }
        resultaat = a / b;
        break;
      default:
        throw new Error(`Onbekende operatie: ${operation}`);
    }
    return {
      content: [
        {
          type: "text",
          text: `Het resultaat van ${operation} ${a} en ${b} is: ${resultaat}`,
        }
      ]
    }
  };

  throw new Error(`Onbekende tool: ${name}`);
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("server is running with 1 tool")
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});

async function readFileContent(filePath: string, startLine?: number, endLine?: number) { 
  try {
    const fullPath = path.join(process.cwd(), filePath);

    const resolvedPath = path.resolve(fullPath);
    const projectRoot = path.resolve(process.cwd());

    if (!resolvedPath.startsWith(projectRoot)) {
      return {
        content: [
          {
            type: "text",
            text: "Toegang geweigerd: het opgegeven pad bevindt zich buiten de project root."
          }
        ],
        isError: true,
      }
    }

    const content = await fs.readFile(fullPath, "utf-8");

    let finalContent = content;

    if (startLine !== undefined || endLine !== undefined) { 
      const lines = content.split("\n");
      const start = (startLine || 1) - 1;
      const end = endLine || lines.length;

      finalContent = lines.slice(start, end).map((line, index) => `${start + index + 1}: ${line}`).join("\n");
    }

    return {
      content: [
        {
          type: "text",
          text: finalContent,
        }
      ]
    }
  } catch(error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    return {
      content: [
        {
          type: "text",
          text: `Fout bij lezen bestand: ${errorMessage}`
        }
      ],
      isError: true,
    };
  }
}


async function executeQuery(query: string) {
  try {
    if(!query.trim().toLowerCase().startsWith("select")) {
      return {
        content: [
          {
            type: "text",
            text: "alleen select queries zijn toegestaan. gebruik geen INSERT, UPDATE, DELETE of DROP."
          }
        ],
        isError: true,
      }
    }

    const db = new Database(DB_PATH, { readonly: true });

    const stmnt = db.prepare(query);
    const result = stmnt.all();

    db.close();

    console.error('query resultaat:', result);

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        }
      ]
    }
  } catch(error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    console.error('query fout:', errorMessage);

    return {
      content: [
        {
          type: 'text',
          text: `Database error: ${errorMessage}`
        }
      ],
      isError: true,
    };
  }

}

