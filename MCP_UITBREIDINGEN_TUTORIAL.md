# MCP Server Uitbreidingen - Database, Files & Web Search

## 📚 Overzicht

Je hebt nu een werkende MCP server met calculator. Nu gaan we **drie essentiële tools** toevoegen:
1. **Database Tool** - Query SQLite databases
2. **File Reader Tool** - Lees files van je systeem
3. **Web Search Tool** - Zoek informatie op het web

**Tijdsinvestering:** 1-2 uur voor alle drie

---

## 🗄️ Deel 1: Database Tool (30 min)

### Stap 1.1: Begrijp Wat We Bouwen

**Wat kan deze tool?**
- SQL queries uitvoeren op een SQLite database
- Data ophalen voor de AI
- Veilig omgaan met queries

**Use cases:**
```
User: "Hoeveel cities hebben we in de database?"
AI:   *gebruikt database_tool*
      "We hebben 150 cities in de database."

User: "Wat is de grootste city?"
AI:   *gebruikt database_tool*
      "De grootste city is Tokyo met 37 miljoen inwoners."
```

### Stap 1.2: Installeer SQLite Package

```bash
npm install better-sqlite3
npm install -D @types/better-sqlite3
```

**Wat is better-sqlite3?**
- Een snelle SQLite library voor Node.js
- Synchrone API (makkelijker te gebruiken)
- Type-safe met TypeScript

### Stap 1.3: Maak Een Test Database

Maak `cities.db` in je project root:

```bash
# Installeer sqlite3 CLI (als je die nog niet hebt)
# macOS:
brew install sqlite3

# Linux:
sudo apt-get install sqlite3

# Maak database
sqlite3 cities.db
```

In de SQLite prompt:

```sql
-- Maak een tabel
CREATE TABLE cities (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    country TEXT NOT NULL,
    population INTEGER,
    area REAL
);

-- Voeg test data toe
INSERT INTO cities (name, country, population, area) VALUES
    ('Amsterdam', 'Netherlands', 872680, 219.3),
    ('Rotterdam', 'Netherlands', 651446, 324.1),
    ('Tokyo', 'Japan', 37400068, 2194.0),
    ('New York', 'USA', 8336817, 783.8),
    ('London', 'UK', 9002488, 1572.0),
    ('Paris', 'France', 2165423, 105.4),
    ('Berlin', 'Germany', 3769495, 891.8),
    ('Madrid', 'Spain', 3223334, 604.3),
    ('Rome', 'Italy', 2872800, 1285.0),
    ('Brussels', 'Belgium', 1208542, 161.4);

-- Verifieer
SELECT * FROM cities LIMIT 3;

-- Exit
.quit
```

**Alternatief: Gebruik je lecture database**

Als je de `cities.db` van je lectures hebt, kopieer die gewoon naar je project root!

### Stap 1.4: Voeg Database Tool Toe Aan Server

Update `src/index.ts`:

```typescript
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import Database from 'better-sqlite3';
import * as path from 'path';

const server = new Server(
  { name: "mijn-eerste-server", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

// Database pad (relatief aan project root)
const DB_PATH = path.join(process.cwd(), 'cities.db');

// ============================================
// TOOL REGISTRATIE
// ============================================

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "zeg_hallo",
        description: "Zegt hallo tegen een naam",
        inputSchema: {
          type: "object",
          properties: {
            naam: { type: "string", description: "De naam" }
          },
          required: ["naam"]
        }
      },
      {
        name: "calculator",
        description: "Voert rekenkundige operaties uit: add, subtract, multiply, divide",
        inputSchema: {
          type: "object",
          properties: {
            operation: {
              type: "string",
              description: "De operatie om uit te voeren",
              enum: ["add", "subtract", "multiply", "divide"]
            },
            a: { type: "number", description: "Het eerste getal" },
            b: { type: "number", description: "Het tweede getal" }
          },
          required: ["operation", "a", "b"]
        }
      },
      // ===== NIEUWE TOOL: DATABASE =====
      {
        name: "query_database",
        description: "Voer een SQL query uit op de cities database. Retourneert de resultaten als JSON. Gebruik SELECT queries om data op te halen. Voorbeelden: 'SELECT * FROM cities', 'SELECT name, population FROM cities WHERE country = \"Netherlands\"'",
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "De SQL query om uit te voeren. Alleen SELECT queries zijn toegestaan voor veiligheid."
            }
          },
          required: ["query"]
        }
      }
    ]
  };
});

// ============================================
// TOOL EXECUTION
// ============================================

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  // Zeg hallo tool
  if (name === "zeg_hallo") {
    const naam = args.naam as string;
    const resultaat = `Hallo, ${naam}! Welkom bij je eerste MCP server! 🎉`;
    
    return {
      content: [{ type: "text", text: resultaat }]
    };
  }
  
  // Calculator tool
  if (name === "calculator") {
    const operation = args.operation as string;
    const a = args.a as number;
    const b = args.b as number;
    
    console.error(`Calculating: ${a} ${operation} ${b}`);
    
    let result: number;
    
    switch (operation) {
      case "add":
        result = a + b;
        break;
      case "subtract":
        result = a - b;
        break;
      case "multiply":
        result = a * b;
        break;
      case "divide":
        if (b === 0) {
          return {
            content: [{ type: "text", text: "Error: Kan niet delen door 0" }],
            isError: true
          };
        }
        result = a / b;
        break;
      default:
        throw new Error(`Onbekende operatie: ${operation}`);
    }
    
    return {
      content: [
        {
          type: "text",
          text: `Het resultaat van ${a} ${operation} ${b} is: ${result}`
        }
      ]
    };
  }
  
  // ===== NIEUWE TOOL: DATABASE =====
  if (name === "query_database") {
    const query = args.query as string;
    
    console.error(`Executing query: ${query}`);
    
    try {
      // Veiligheidscheck: alleen SELECT queries
      if (!query.trim().toLowerCase().startsWith('select')) {
        return {
          content: [
            {
              type: "text",
              text: "Error: Alleen SELECT queries zijn toegestaan voor veiligheid. Gebruik geen INSERT, UPDATE, DELETE, of DROP."
            }
          ],
          isError: true
        };
      }
      
      // Open database
      const db = new Database(DB_PATH, { readonly: true });
      
      // Voer query uit
      const stmt = db.prepare(query);
      const results = stmt.all();
      
      // Sluit database
      db.close();
      
      console.error(`Query returned ${results.length} rows`);
      
      // Return resultaten
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(results, null, 2)
          }
        ]
      };
      
    } catch (error) {
      // Error handling
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      console.error(`Database error: ${errorMessage}`);
      
      return {
        content: [
          {
            type: "text",
            text: `Database error: ${errorMessage}`
          }
        ],
        isError: true
      };
    }
  }
  
  throw new Error(`Onbekende tool: ${name}`);
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Server is running with database tool!");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
```

### Stap 1.5: Gedetailleerde Uitleg Van Database Code

#### Import Statement
```typescript
import Database from 'better-sqlite3';
import * as path from 'path';
```

**Wat importeren we?**
- `Database` - De SQLite class
- `path` - Node.js module om bestandspaden te bouwen

#### Database Pad
```typescript
const DB_PATH = path.join(process.cwd(), 'cities.db');
```

**Wat gebeurt hier?**
- `process.cwd()` = Current Working Directory (waar je `npm run dev` draait)
- `path.join()` = Bouwt een veilig pad (werkt op Windows én Unix)
- Resultaat: `/Users/jij/mijn-project/cities.db`

**Waarom niet gewoon `'cities.db'`?**
- Relatieve paden kunnen verwarrend zijn
- `path.join()` is platform-onafhankelijk

#### Tool Schema
```typescript
{
  name: "query_database",
  description: "Voer een SQL query uit op de cities database...",
  inputSchema: {
    type: "object",
    properties: {
      query: {
        type: "string",
        description: "De SQL query om uit te voeren..."
      }
    },
    required: ["query"]
  }
}
```

**Waarom deze description?**
- Geeft voorbeelden van queries
- Vertelt AI wat mogelijk is
- Maakt duidelijk dat alleen SELECT werkt

#### Veiligheidscheck
```typescript
if (!query.trim().toLowerCase().startsWith('select')) {
  return {
    content: [{ type: "text", text: "Error: Alleen SELECT..." }],
    isError: true
  };
}
```

**Waarom deze check?**

**ZONDER check:**
```sql
DELETE FROM cities WHERE 1=1  -- AI kan per ongeluk je database wissen!
```

**MET check:**
```sql
DELETE FROM cities WHERE 1=1  -- BLOCKED! Alleen SELECT toegestaan
```

**Wat doet `.trim().toLowerCase().startsWith('select')`?**
1. `.trim()` - Verwijder spaties voor en na
2. `.toLowerCase()` - Zet alles naar lowercase
3. `.startsWith('select')` - Check of het met SELECT begint

```typescript
"  SELECT * FROM cities  ".trim().toLowerCase().startsWith('select')  // true
"SELECT * FROM cities".trim().toLowerCase().startsWith('select')      // true
"select * from cities".trim().toLowerCase().startsWith('select')      // true
"DELETE FROM cities".trim().toLowerCase().startsWith('select')        // false ✅
```

#### Database Connectie
```typescript
const db = new Database(DB_PATH, { readonly: true });
```

**Wat gebeurt hier?**
- Open de database
- `readonly: true` = Kan ALLEEN lezen, niet schrijven
- Extra veiligheidslaag!

**Waarom readonly?**
```typescript
// MET readonly: true
db.prepare("DELETE FROM cities").run();  // ERROR! Readonly database

// ZONDER readonly: true
db.prepare("DELETE FROM cities").run();  // WERKT! Gevaarlijk!
```

#### Query Execution
```typescript
const stmt = db.prepare(query);
const results = stmt.all();
```

**Wat gebeurt hier?**

**Stap 1: Prepare**
```typescript
const stmt = db.prepare("SELECT * FROM cities");
```
- Maakt een "prepared statement"
- SQL wordt geparsed en geoptimaliseerd
- Veiliger tegen SQL injection

**Stap 2: Execute**
```typescript
const results = stmt.all();
```
- Voert de query uit
- `.all()` = Geef ALLE resultaten terug
- Alternatief: `.get()` (één rij) of `.run()` (geen resultaten)

**Resultaat format:**
```typescript
[
  { id: 1, name: "Amsterdam", country: "Netherlands", population: 872680, area: 219.3 },
  { id: 2, name: "Rotterdam", country: "Netherlands", population: 651446, area: 324.1 },
  // ...
]
```

#### Close Database
```typescript
db.close();
```

**Waarom sluiten?**
- Geeft resources vrij
- Voorkomt locks
- Best practice!

#### Return Format
```typescript
return {
  content: [
    {
      type: "text",
      text: JSON.stringify(results, null, 2)
    }
  ]
};
```

**Waarom `JSON.stringify(results, null, 2)`?**

**Zonder stringify:**
```
[object Object],[object Object]  // AI kan dit niet lezen!
```

**Met stringify:**
```json
[
  {
    "id": 1,
    "name": "Amsterdam",
    "population": 872680
  }
]
```

**Parameters uitgelegd:**
- `results` - De data om te converteren
- `null` - Geen replacer functie
- `2` - Indentatie (maakt het leesbaar)

### Stap 1.6: Test Database Tool

Build en test met inspector:

```bash
npm run build
npx @modelcontextprotocol/inspector build/index.js
```

**Test queries:**

1. **Alle cities:**
   ```json
   {
     "name": "query_database",
     "arguments": {
       "query": "SELECT * FROM cities"
     }
   }
   ```

2. **Nederlandse cities:**
   ```json
   {
     "name": "query_database",
     "arguments": {
       "query": "SELECT name, population FROM cities WHERE country = 'Netherlands'"
     }
   }
   ```

3. **Grootste city:**
   ```json
   {
     "name": "query_database",
     "arguments": {
       "query": "SELECT name, population FROM cities ORDER BY population DESC LIMIT 1"
     }
   }
   ```

4. **Veiligheidstest (moet falen):**
   ```json
   {
     "name": "query_database",
     "arguments": {
       "query": "DELETE FROM cities"
     }
   }
   ```
   **Verwacht:** "Error: Alleen SELECT queries zijn toegestaan..."

### Stap 1.7: Test Met Ollama

Update `src/client.ts` - voeg niets toe! De client detecteert automatisch nieuwe tools.

Start alles:

```bash
# Terminal 1: Ollama
ollama serve

# Terminal 2: Client
npm run build
npx tsx src/client.ts
```

**Test conversaties:**

```
You: Hoeveel cities hebben we in de database?

🔧 AI wants to use tools...
   Calling: query_database({"query":"SELECT COUNT(*) as total FROM cities"})
   Result: [{"total":10}]

AI: We hebben 10 cities in de database.
```

```
You: Wat is de grootste city?

🔧 AI wants to use tools...
   Calling: query_database({"query":"SELECT name, population FROM cities ORDER BY population DESC LIMIT 1"})
   Result: [{"name":"Tokyo","population":37400068}]

AI: De grootste city is Tokyo met een bevolking van 37,400,068 mensen.
```

```
You: Geef me alle Nederlandse cities

🔧 AI wants to use tools...
   Calling: query_database({"query":"SELECT * FROM cities WHERE country = 'Netherlands'"})
   Result: [{"id":1,"name":"Amsterdam",...}, {"id":2,"name":"Rotterdam",...}]

AI: Hier zijn alle Nederlandse cities:
    - Amsterdam (872,680 inwoners)
    - Rotterdam (651,446 inwoners)
```

---

## 📁 Deel 2: File Reader Tool (30 min)

### Stap 2.1: Begrijp Wat We Bouwen

**Wat kan deze tool?**
- Files lezen van je filesystem
- Bestanden tonen aan de AI
- Optioneel: alleen een deel van het bestand lezen

**Use cases:**
```
User: "Lees mijn package.json"
AI:   *gebruikt read_file*
      "Je hebt deze dependencies: @modelcontextprotocol/sdk, zod..."

User: "Wat staat er in README.md?"
AI:   *gebruikt read_file*
      "Dit project is een MCP server voor..."
```

### Stap 2.2: Voeg File Reader Tool Toe

Update `src/index.ts`:

```typescript
// Voeg toe aan imports (bovenaan bestand)
import * as fs from 'fs/promises';

// Voeg toe aan tool registratie (in ListToolsRequestSchema handler)
{
  name: "read_file",
  description: "Leest de inhoud van een bestand. Kan gebruikt worden om configuratiebestanden, code, documentatie te lezen. Je kan optioneel een start en eind regel opgeven om alleen een deel te lezen.",
  inputSchema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "Pad naar het bestand, relatief aan de project root. Bijvoorbeeld: 'package.json', 'src/index.ts', 'README.md'"
      },
      start_line: {
        type: "number",
        description: "Optioneel: start lezen vanaf deze regel (1-indexed). Als niet opgegeven, start bij regel 1."
      },
      end_line: {
        type: "number",
        description: "Optioneel: stop lezen bij deze regel (inclusief). Als niet opgegeven, lees tot het einde."
      }
    },
    required: ["path"]
  }
}

// Voeg toe aan tool execution (in CallToolRequestSchema handler)
if (name === "read_file") {
  const filePath = args.path as string;
  const startLine = args.start_line as number | undefined;
  const endLine = args.end_line as number | undefined;
  
  console.error(`Reading file: ${filePath}`);
  
  try {
    // Bouw volledig pad
    const fullPath = path.join(process.cwd(), filePath);
    
    // Veiligheidscheck: zorg dat het pad binnen project blijft
    const resolvedPath = path.resolve(fullPath);
    const projectRoot = path.resolve(process.cwd());
    
    if (!resolvedPath.startsWith(projectRoot)) {
      return {
        content: [
          {
            type: "text",
            text: "Error: Toegang geweigerd. Je kan alleen bestanden binnen de project directory lezen."
          }
        ],
        isError: true
      };
    }
    
    // Lees het bestand
    const content = await fs.readFile(fullPath, 'utf-8');
    
    // Als start/end lines zijn opgegeven, filter de regels
    let finalContent = content;
    
    if (startLine !== undefined || endLine !== undefined) {
      const lines = content.split('\n');
      const start = (startLine || 1) - 1;  // Convert naar 0-indexed
      const end = endLine || lines.length;
      
      finalContent = lines
        .slice(start, end)
        .map((line, idx) => `${start + idx + 1}: ${line}`)  // Voeg regelnummers toe
        .join('\n');
    }
    
    console.error(`File read successfully (${finalContent.length} characters)`);
    
    return {
      content: [
        {
          type: "text",
          text: finalContent
        }
      ]
    };
    
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    
    console.error(`File read error: ${errorMessage}`);
    
    return {
      content: [
        {
          type: "text",
          text: `Error reading file: ${errorMessage}`
        }
      ],
      isError: true
    };
  }
}
```

### Stap 2.3: Gedetailleerde Uitleg Van File Reader Code

#### Import
```typescript
import * as fs from 'fs/promises';
```

**Wat importeren we?**
- `fs/promises` - File system module met async/await API
- Alternatief: `fs` (callback-based, ouderwets)

**Waarom promises?**
```typescript
// Met promises (modern):
const content = await fs.readFile('file.txt', 'utf-8');

// Zonder promises (ouderwets):
fs.readFile('file.txt', 'utf-8', (err, content) => {
  if (err) { /* error */ }
  // gebruik content
});
```

#### Path Building
```typescript
const fullPath = path.join(process.cwd(), filePath);
```

**Wat gebeurt hier?**
- User geeft: `"package.json"`
- We maken: `/Users/jij/project/package.json`

**Voorbeelden:**
```typescript
// User input          → Full path
"package.json"         → "/Users/jij/project/package.json"
"src/index.ts"         → "/Users/jij/project/src/index.ts"
"../secret.txt"        → "/Users/jij/secret.txt"  // GEVAARLIJK!
```

#### Veiligheidscheck
```typescript
const resolvedPath = path.resolve(fullPath);
const projectRoot = path.resolve(process.cwd());

if (!resolvedPath.startsWith(projectRoot)) {
  return { /* error */ };
}
```

**Waarom deze check?**

**ZONDER check:**
```typescript
// User kan dit doen:
read_file({ path: "../../../etc/passwd" })  // Leest system files!
```

**MET check:**
```typescript
// Geblokkeerd:
resolvedPath = "/etc/passwd"
projectRoot = "/Users/jij/project"
"/etc/passwd".startsWith("/Users/jij/project")  // false → BLOCKED ✅
```

**Wat doen resolve() en startsWith()?**

```typescript
// path.resolve() - Maakt absoluut pad
path.resolve("../secret.txt")  // "/Users/jij/secret.txt"
path.resolve("package.json")   // "/Users/jij/project/package.json"

// .startsWith() - Check of pad binnen project is
"/Users/jij/project/src/index.ts".startsWith("/Users/jij/project")  // true ✅
"/Users/jij/secret.txt".startsWith("/Users/jij/project")            // false ✅
```

#### File Reading
```typescript
const content = await fs.readFile(fullPath, 'utf-8');
```

**Wat gebeurt hier?**
- `readFile` leest het bestand
- `'utf-8'` = Encoding (tekst formaat)
- `await` = Wacht tot klaar

**Zonder 'utf-8':**
```typescript
const content = await fs.readFile('file.txt');  // Buffer (bytes)
// Result: <Buffer 48 65 6c 6c 6f>

const content = await fs.readFile('file.txt', 'utf-8');  // String
// Result: "Hello"
```

#### Line Range Filtering
```typescript
if (startLine !== undefined || endLine !== undefined) {
  const lines = content.split('\n');
  const start = (startLine || 1) - 1;
  const end = endLine || lines.length;
  
  finalContent = lines
    .slice(start, end)
    .map((line, idx) => `${start + idx + 1}: ${line}`)
    .join('\n');
}
```

**Wat gebeurt hier stap-voor-stap?**

**Stap 1: Split in regels**
```typescript
const lines = content.split('\n');
// "line1\nline2\nline3" → ["line1", "line2", "line3"]
```

**Stap 2: Convert naar 0-indexed**
```typescript
const start = (startLine || 1) - 1;
// User zegt: "start bij regel 5"
// Array index: 4 (arrays beginnen bij 0!)
```

**Stap 3: Slice de array**
```typescript
lines.slice(start, end)
// lines.slice(4, 10)  → ["regel5", "regel6", ..., "regel10"]
```

**Stap 4: Voeg regelnummers toe**
```typescript
.map((line, idx) => `${start + idx + 1}: ${line}`)
// "regel5" → "5: regel5"
// "regel6" → "6: regel6"
```

**Stap 5: Join terug naar string**
```typescript
.join('\n')
// ["5: regel5", "6: regel6"] → "5: regel5\n6: regel6"
```

**Voorbeeld gebruik:**
```typescript
// Input:
{
  path: "package.json",
  start_line: 5,
  end_line: 10
}

// Output:
5: "dependencies": {
6:   "@modelcontextprotocol/sdk": "^1.0.0",
7:   "zod": "^3.23.0"
8: },
9: "devDependencies": {
10:   "typescript": "^5.6.0"
```

### Stap 2.4: Test File Reader Tool

Build en test:

```bash
npm run build
npx @modelcontextprotocol/inspector build/index.js
```

**Test cases:**

1. **Lees package.json:**
   ```json
   {
     "name": "read_file",
     "arguments": {
       "path": "package.json"
     }
   }
   ```

2. **Lees deel van een bestand:**
   ```json
   {
     "name": "read_file",
     "arguments": {
       "path": "src/index.ts",
       "start_line": 1,
       "end_line": 20
     }
   }
   ```

3. **Veiligheidstest (moet falen):**
   ```json
   {
     "name": "read_file",
     "arguments": {
       "path": "../../../etc/passwd"
     }
   }
   ```
   **Verwacht:** "Error: Toegang geweigerd..."

### Stap 2.5: Test Met Ollama

Start client:

```bash
npm run build
npx tsx src/client.ts
```

**Test conversaties:**

```
You: Lees mijn package.json

🔧 AI wants to use tools...
   Calling: read_file({"path":"package.json"})
   Result: { "name": "mijn-eerste-mcp-server", ... }

AI: Je package.json bevat de volgende dependencies:
    - @modelcontextprotocol/sdk
    - zod
    - better-sqlite3
```

```
You: Wat staat er in mijn README?

🔧 AI wants to use tools...
   Calling: read_file({"path":"README.md"})
   Result: # MCP Server...

AI: Je README beschrijft een MCP server project...
```

```
You: Laat me regel 1 tot 10 van index.ts zien

🔧 AI wants to use tools...
   Calling: read_file({"path":"src/index.ts","start_line":1,"end_line":10})
   Result: 1: import { Server } from ...

AI: Hier zijn de eerste 10 regels van index.ts:
    [toont de regels]
```

---

## 🔍 Deel 3: Web Search Tool (45 min)

### Stap 3.1: Begrijp Wat We Bouwen

**Wat kan deze tool?**
- Zoeken op het web via een API
- Recente informatie ophalen
- De AI toegang geven tot actuele data

**Use cases:**
```
User: "Wat is de huidige koers van Bitcoin?"
AI:   *gebruikt web_search*
      "Bitcoin staat momenteel op $43,521"

User: "Wie heeft de Nobelprijs gewonnen dit jaar?"
AI:   *gebruikt web_search*
      "De Nobelprijs voor Literatuur 2024 ging naar..."
```

### Stap 3.2: Kies Een Search API

**Opties:**

1. **DuckDuckGo** (Gratis, geen API key nodig)
   - ✅ Eenvoudig
   - ✅ Privacy-vriendelijk
   - ❌ Beperkte resultaten

2. **Brave Search** (Gratis tier beschikbaar)
   - ✅ Goede resultaten
   - ❌ API key nodig
   - 💰 2000 queries/maand gratis

3. **SerpAPI** (Betaald)
   - ✅ Google resultaten
   - ✅ Veel features
   - ❌ Betaald vanaf eerste query

**Voor deze tutorial gebruiken we DuckDuckGo (geen setup nodig!)**

### Stap 3.3: Installeer Dependencies

```bash
npm install node-fetch cheerio
npm install -D @types/node-fetch
```

**Wat installeren we?**
- `node-fetch` - Om HTTP requests te maken
- `cheerio` - Om HTML te parsen (jQuery-like API)

### Stap 3.4: Maak Web Search Helper

Maak `src/helpers/webSearch.ts`:

```typescript
import fetch from 'node-fetch';
import * as cheerio from 'cheerio';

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
    // Bouw DuckDuckGo URL
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    
    console.error(`Searching web for: "${query}"`);
    
    // Maak request
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; MCPBot/1.0)'
      }
    });
    
    if (!response.ok) {
      throw new Error(`Search failed: ${response.statusText}`);
    }
    
    // Parse HTML
    const html = await response.text();
    const $ = cheerio.load(html);
    
    // Extract resultaten
    const results: SearchResult[] = [];
    
    $('.result').each((index, element) => {
      if (results.length >= maxResults) return false;  // Stop als we genoeg hebben
      
      // Extract title
      const titleEl = $(element).find('.result__title');
      const title = titleEl.text().trim();
      
      // Extract URL
      const linkEl = $(element).find('.result__url');
      const url = linkEl.attr('href') || '';
      
      // Extract snippet
      const snippetEl = $(element).find('.result__snippet');
      const snippet = snippetEl.text().trim();
      
      if (title && url) {
        results.push({ title, url, snippet });
      }
    });
    
    console.error(`Found ${results.length} results`);
    
    return results;
    
  } catch (error) {
    console.error(`Web search error: ${error}`);
    throw error;
  }
}

/**
 * Formatteert search results naar leesbare tekst
 */
export function formatSearchResults(results: SearchResult[]): string {
  if (results.length === 0) {
    return "Geen resultaten gevonden.";
  }
  
  return results
    .map((result, index) => {
      return `
${index + 1}. ${result.title}
   URL: ${result.url}
   ${result.snippet}
      `.trim();
    })
    .join('\n\n');
}
```

### Stap 3.5: Gedetailleerde Uitleg Van Web Search Code

#### Export Interface
```typescript
export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}
```

**Wat is dit?**
- TypeScript type definitie
- Beschrijft de structuur van een search result
- Gebruikt door andere code voor type safety

#### URL Building
```typescript
const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
```

**Wat gebeurt hier?**

**Zonder encodeURIComponent:**
```typescript
const url = `https://duckduckgo.com/?q=hello world`;
// FOUT! Spaties zijn niet toegestaan in URLs
```

**Met encodeURIComponent:**
```typescript
const url = `https://duckduckgo.com/?q=${encodeURIComponent('hello world')}`;
// CORRECT: https://duckduckgo.com/?q=hello%20world
```

**Wat doet encodeURIComponent?**
- Zet speciale karakters om naar URL-safe formaat
- Spaties → `%20`
- `&` → `%26`
- Etc.

#### Fetch Request
```typescript
const response = await fetch(url, {
  headers: {
    'User-Agent': 'Mozilla/5.0 (compatible; MCPBot/1.0)'
  }
});
```

**Wat gebeurt hier?**
- `fetch(url)` - Maak HTTP GET request
- `headers` - Extra info die we meesturen

**Waarom User-Agent?**
```typescript
// Zonder User-Agent:
// DuckDuckGo denkt: "Dit is een bot, block!"

// Met User-Agent:
// DuckDuckGo denkt: "Dit is een browser, allow!"
```

Sommige websites blokkeren requests zonder User-Agent header.

#### HTML Parsing Met Cheerio
```typescript
const html = await response.text();
const $ = cheerio.load(html);
```

**Wat is cheerio?**
- jQuery-like API voor Node.js
- Parse en navigeer door HTML
- Super handig voor web scraping

**Voorbeeld:**
```typescript
// HTML:
// <div class="result">
//   <h2 class="title">Hello</h2>
// </div>

const $ = cheerio.load(html);
const title = $('.result .title').text();  // "Hello"
```

#### Extracting Results
```typescript
$('.result').each((index, element) => {
  const titleEl = $(element).find('.result__title');
  const title = titleEl.text().trim();
  // ...
});
```

**Wat gebeurt hier stap-voor-stap?**

**Stap 1: Vind alle resultaten**
```typescript
$('.result')  // Vind alle elementen met class "result"
```

**Stap 2: Loop door elk resultaat**
```typescript
.each((index, element) => { ... })
// index = 0, 1, 2, ...
// element = Het HTML element
```

**Stap 3: Vind title binnen result**
```typescript
$(element).find('.result__title')
// Zoek binnen dit element naar class "result__title"
```

**Stap 4: Extract tekst**
```typescript
.text()   // Haal de text content op
.trim()   // Verwijder spaties voor en na
```

**Stap 5: Stop als we genoeg hebben**
```typescript
if (results.length >= maxResults) return false;
```

#### Format Results
```typescript
export function formatSearchResults(results: SearchResult[]): string {
  return results
    .map((result, index) => {
      return `
${index + 1}. ${result.title}
   URL: ${result.url}
   ${result.snippet}
      `.trim();
    })
    .join('\n\n');
}
```

**Wat doet deze functie?**

**Input:**
```typescript
[
  { title: "Bitcoin Price", url: "...", snippet: "Current price..." },
  { title: "Crypto News", url: "...", snippet: "Latest news..." }
]
```

**Output:**
```
1. Bitcoin Price
   URL: https://example.com/bitcoin
   Current price...

2. Crypto News
   URL: https://example.com/news
   Latest news...
```

### Stap 3.6: Voeg Web Search Tool Toe Aan Server

Update `src/index.ts`:

```typescript
// Voeg toe aan imports
import { searchWeb, formatSearchResults } from './helpers/webSearch.js';

// Voeg toe aan tool registratie
{
  name: "web_search",
  description: "Zoekt informatie op het web. Gebruik dit voor actuele informatie, nieuws, prijzen, of alles wat niet in je kennis zit. Retourneert top resultaten met titles, URLs en snippets.",
  inputSchema: {
    type: "object",
    properties: {
      query: {
        type: "string",
        description: "De zoekterm. Bijvoorbeeld: 'Bitcoin price', 'weather Amsterdam', 'latest AI news'"
      },
      max_results: {
        type: "number",
        description: "Maximum aantal resultaten (default: 5, max: 10)",
        default: 5
      }
    },
    required: ["query"]
  }
}

// Voeg toe aan tool execution
if (name === "web_search") {
  const query = args.query as string;
  const maxResults = (args.max_results as number) || 5;
  
  console.error(`Web search: "${query}"`);
  
  try {
    // Limiteer max results
    const limit = Math.min(maxResults, 10);
    
    // Zoek op het web
    const results = await searchWeb(query, limit);
    
    if (results.length === 0) {
      return {
        content: [
          {
            type: "text",
            text: `Geen resultaten gevonden voor "${query}"`
          }
        ]
      };
    }
    
    // Formatteer resultaten
    const formatted = formatSearchResults(results);
    
    return {
      content: [
        {
          type: "text",
          text: formatted
        }
      ]
    };
    
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    
    console.error(`Web search error: ${errorMessage}`);
    
    return {
      content: [
        {
          type: "text",
          text: `Error performing web search: ${errorMessage}`
        }
      ],
      isError: true
    };
  }
}
```

### Stap 3.7: Test Web Search Tool

Build en test:

```bash
npm run build
npx @modelcontextprotocol/inspector build/index.js
```

**Test queries:**

1. **Simpele search:**
   ```json
   {
     "name": "web_search",
     "arguments": {
       "query": "Bitcoin price"
     }
   }
   ```

2. **Nieuws:**
   ```json
   {
     "name": "web_search",
     "arguments": {
       "query": "latest AI news",
       "max_results": 3
     }
   }
   ```

3. **Weer:**
   ```json
   {
     "name": "web_search",
     "arguments": {
       "query": "weather Amsterdam"
     }
   }
   ```

### Stap 3.8: Test Met Ollama

Start client:

```bash
npm run build
npx tsx src/client.ts
```

**Test conversaties:**

```
You: Wat is de huidige Bitcoin prijs?

🔧 AI wants to use tools...
   Calling: web_search({"query":"Bitcoin price current"})
   Result: 
   1. Bitcoin Price Live
      URL: ...
      Bitcoin is currently trading at $43,521...

AI: Volgens de meest recente informatie staat Bitcoin op ongeveer $43,521.
```

```
You: Wat is het weer in Amsterdam?

🔧 AI wants to use tools...
   Calling: web_search({"query":"weather Amsterdam"})
   Result:
   1. Weather Amsterdam - Current
      URL: ...
      Current temperature: 12°C, Partly cloudy...

AI: Het weer in Amsterdam is momenteel 12°C met deels bewolkt.
```

```
You: Zoek informatie over MCP protocol

🔧 AI wants to use tools...
   Calling: web_search({"query":"MCP Model Context Protocol"})
   Result:
   1. Model Context Protocol - Anthropic
      URL: ...
      MCP is a protocol that enables...

AI: Het Model Context Protocol (MCP) is een protocol ontwikkeld door 
    Anthropic dat AI modellen in staat stelt om...
```

---

## 🎯 Deel 4: Combineer Alle Tools (15 min)

### Stap 4.1: Test Multi-Tool Queries

Nu je alle drie de tools hebt, kan de AI ze **combineren**!

**Start je client:**
```bash
npm run build
npx tsx src/client.ts
```

**Test complexe queries:**

1. **Database + Calculator:**
   ```
   You: Wat is de gemiddelde populatie van Nederlandse cities?
   
   🔧 AI wants to use tools...
      Calling: query_database({"query":"SELECT population FROM cities WHERE country='Netherlands'"})
      Result: [{"population":872680},{"population":651446}]
   
   🔧 AI wants to use tools...
      Calling: calculator({"operation":"add","a":872680,"b":651446})
      Result: Het resultaat van 872680 add 651446 is: 1524126
   
   🔧 AI wants to use tools...
      Calling: calculator({"operation":"divide","a":1524126,"b":2})
      Result: Het resultaat van 1524126 divide 2 is: 762063
   
   AI: De gemiddelde populatie van Nederlandse cities is 762,063 inwoners.
   ```

2. **File + Web Search:**
   ```
   You: Lees mijn package.json en zoek informatie over de dependencies
   
   🔧 AI wants to use tools...
      Calling: read_file({"path":"package.json"})
      Result: { "dependencies": { "@modelcontextprotocol/sdk": "^1.0.0", ... } }
   
   🔧 AI wants to use tools...
      Calling: web_search({"query":"Model Context Protocol SDK"})
      Result: 1. MCP SDK Documentation...
   
   AI: Je package.json bevat de volgende dependencies:
       - @modelcontextprotocol/sdk: Dit is de officiële SDK voor...
       - zod: Een TypeScript schema validatie library...
   ```

3. **Database + File + Web:**
   ```
   You: Vergelijk de populatie in mijn database met actuele cijfers van het web
   
   🔧 AI wants to use tools...
      Calling: query_database({"query":"SELECT name, population FROM cities WHERE name='Tokyo'"})
      Result: [{"name":"Tokyo","population":37400068}]
   
   🔧 AI wants to use tools...
      Calling: web_search({"query":"Tokyo population 2024"})
      Result: 1. Tokyo Population...
   
   AI: In je database staat Tokyo met 37,4 miljoen inwoners.
       Volgens actuele gegevens van het web heeft Tokyo momenteel...
   ```

### Stap 4.2: Complete Server Code

Hier is je volledige `src/index.ts` met alle drie de tools:

```typescript
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import Database from 'better-sqlite3';
import * as path from 'path';
import * as fs from 'fs/promises';
import { searchWeb, formatSearchResults } from './helpers/webSearch.js';

const server = new Server(
  { name: "advanced-mcp-server", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

const DB_PATH = path.join(process.cwd(), 'cities.db');

// ============================================
// TOOL REGISTRATIE
// ============================================

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "zeg_hallo",
        description: "Zegt hallo tegen een naam",
        inputSchema: {
          type: "object",
          properties: {
            naam: { type: "string", description: "De naam" }
          },
          required: ["naam"]
        }
      },
      {
        name: "calculator",
        description: "Voert rekenkundige operaties uit: add, subtract, multiply, divide",
        inputSchema: {
          type: "object",
          properties: {
            operation: {
              type: "string",
              description: "De operatie",
              enum: ["add", "subtract", "multiply", "divide"]
            },
            a: { type: "number", description: "Het eerste getal" },
            b: { type: "number", description: "Het tweede getal" }
          },
          required: ["operation", "a", "b"]
        }
      },
      {
        name: "query_database",
        description: "Voer een SQL query uit op de cities database. Alleen SELECT queries toegestaan.",
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "De SQL query om uit te voeren"
            }
          },
          required: ["query"]
        }
      },
      {
        name: "read_file",
        description: "Leest de inhoud van een bestand. Kan gebruikt worden voor configuratie, code, documentatie.",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description: "Pad naar het bestand, relatief aan project root"
            },
            start_line: {
              type: "number",
              description: "Optioneel: start vanaf deze regel (1-indexed)"
            },
            end_line: {
              type: "number",
              description: "Optioneel: stop bij deze regel (inclusief)"
            }
          },
          required: ["path"]
        }
      },
      {
        name: "web_search",
        description: "Zoekt informatie op het web. Gebruik voor actuele informatie, nieuws, prijzen.",
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "De zoekterm"
            },
            max_results: {
              type: "number",
              description: "Maximum aantal resultaten (default: 5, max: 10)",
              default: 5
            }
          },
          required: ["query"]
        }
      }
    ]
  };
});

// ============================================
// TOOL EXECUTION
// ============================================

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  // Zeg hallo
  if (name === "zeg_hallo") {
    const naam = args.naam as string;
    return {
      content: [{ type: "text", text: `Hallo, ${naam}! 🎉` }]
    };
  }
  
  // Calculator
  if (name === "calculator") {
    const operation = args.operation as string;
    const a = args.a as number;
    const b = args.b as number;
    
    let result: number;
    
    switch (operation) {
      case "add": result = a + b; break;
      case "subtract": result = a - b; break;
      case "multiply": result = a * b; break;
      case "divide":
        if (b === 0) {
          return {
            content: [{ type: "text", text: "Error: Kan niet delen door 0" }],
            isError: true
          };
        }
        result = a / b;
        break;
      default:
        throw new Error(`Onbekende operatie: ${operation}`);
    }
    
    return {
      content: [{ type: "text", text: `Het resultaat van ${a} ${operation} ${b} is: ${result}` }]
    };
  }
  
  // Database query
  if (name === "query_database") {
    const query = args.query as string;
    
    try {
      if (!query.trim().toLowerCase().startsWith('select')) {
        return {
          content: [{ type: "text", text: "Error: Alleen SELECT queries toegestaan" }],
          isError: true
        };
      }
      
      const db = new Database(DB_PATH, { readonly: true });
      const stmt = db.prepare(query);
      const results = stmt.all();
      db.close();
      
      return {
        content: [{ type: "text", text: JSON.stringify(results, null, 2) }]
      };
      
    } catch (error) {
      return {
        content: [{ type: "text", text: `Database error: ${error}` }],
        isError: true
      };
    }
  }
  
  // Read file
  if (name === "read_file") {
    const filePath = args.path as string;
    const startLine = args.start_line as number | undefined;
    const endLine = args.end_line as number | undefined;
    
    try {
      const fullPath = path.join(process.cwd(), filePath);
      const resolvedPath = path.resolve(fullPath);
      const projectRoot = path.resolve(process.cwd());
      
      if (!resolvedPath.startsWith(projectRoot)) {
        return {
          content: [{ type: "text", text: "Error: Toegang geweigerd" }],
          isError: true
        };
      }
      
      const content = await fs.readFile(fullPath, 'utf-8');
      
      let finalContent = content;
      
      if (startLine !== undefined || endLine !== undefined) {
        const lines = content.split('\n');
        const start = (startLine || 1) - 1;
        const end = endLine || lines.length;
        
        finalContent = lines
          .slice(start, end)
          .map((line, idx) => `${start + idx + 1}: ${line}`)
          .join('\n');
      }
      
      return {
        content: [{ type: "text", text: finalContent }]
      };
      
    } catch (error) {
      return {
        content: [{ type: "text", text: `Error reading file: ${error}` }],
        isError: true
      };
    }
  }
  
  // Web search
  if (name === "web_search") {
    const query = args.query as string;
    const maxResults = (args.max_results as number) || 5;
    
    try {
      const limit = Math.min(maxResults, 10);
      const results = await searchWeb(query, limit);
      
      if (results.length === 0) {
        return {
          content: [{ type: "text", text: `Geen resultaten gevonden voor "${query}"` }]
        };
      }
      
      const formatted = formatSearchResults(results);
      
      return {
        content: [{ type: "text", text: formatted }]
      };
      
    } catch (error) {
      return {
        content: [{ type: "text", text: `Error performing web search: ${error}` }],
        isError: true
      };
    }
  }
  
  throw new Error(`Onbekende tool: ${name}`);
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("🚀 Advanced MCP Server running with 5 tools!");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
```

---

## 📝 Deel 5: Best Practices & Tips

### Tip 1: Error Handling

**Altijd try-catch gebruiken:**
```typescript
try {
  // Risky operation
  const result = await riskyFunction();
  return { content: [{ type: "text", text: result }] };
} catch (error) {
  return {
    content: [{ type: "text", text: `Error: ${error}` }],
    isError: true  // ← Belangrijk!
  };
}
```

### Tip 2: Input Validatie

**Valideer parameters vroeg:**
```typescript
if (name === "my_tool") {
  const param = args.param as string;
  
  // Valideer eerst!
  if (!param || param.length === 0) {
    return {
      content: [{ type: "text", text: "Error: param is verplicht" }],
      isError: true
    };
  }
  
  // Dan pas je logica
  // ...
}
```

### Tip 3: Logging

**Log naar stderr, niet stdout:**
```typescript
console.error(`Processing: ${query}`);  // ✅ Correct
console.log(`Processing: ${query}`);    // ❌ Breekt MCP protocol
```

**Waarom?**
- stdout is voor MCP JSON messages
- stderr is voor debugging

### Tip 4: Security

**Check altijd file paths:**
```typescript
const resolvedPath = path.resolve(fullPath);
const projectRoot = path.resolve(process.cwd());

if (!resolvedPath.startsWith(projectRoot)) {
  throw new Error("Access denied");
}
```

**Check SQL queries:**
```typescript
if (!query.toLowerCase().startsWith('select')) {
  throw new Error("Only SELECT queries allowed");
}
```

### Tip 5: Performance

**Gebruik readonly databases:**
```typescript
const db = new Database(DB_PATH, { readonly: true });
```

**Limiteer resultaten:**
```typescript
const limit = Math.min(userLimit, MAX_LIMIT);
```

### Tip 6: Tool Descriptions

**Wees specifiek:**
```typescript
// ❌ Slecht
description: "Does something with files"

// ✅ Goed
description: "Reads file contents. Supports line ranges. Use for config files, code, or documentation."
```

**Geef voorbeelden:**
```typescript
description: "Query the database. Example: 'SELECT * FROM cities WHERE country = \"Netherlands\"'"
```

---

## 🎓 Deel 6: Checklist - Begrip Verificatie

Ga door deze checklist voor elke tool:

### Database Tool
- [ ] Wat doet `better-sqlite3`? (SQLite library voor Node.js)
- [ ] Waarom `readonly: true`? (Voorkomt schrijven naar DB)
- [ ] Wat doet `prepare()`? (Maakt prepared statement)
- [ ] Waarom alleen SELECT? (Veiligheid)
- [ ] Hoe format je results? (`JSON.stringify(results, null, 2)`)

### File Reader Tool
- [ ] Wat doet `fs/promises`? (Async file operations)
- [ ] Waarom path checking? (Voorkomt lezen buiten project)
- [ ] Wat doet `path.resolve()`? (Maakt absoluut pad)
- [ ] Hoe filter je regels? (`.split('\n').slice(start, end)`)
- [ ] Waarom `'utf-8'` parameter? (Text encoding)

### Web Search Tool
- [ ] Wat doet `cheerio`? (HTML parsing, jQuery-like)
- [ ] Waarom `encodeURIComponent()`? (URL-safe maken)
- [ ] Wat is User-Agent? (Browser identificatie)
- [ ] Hoe extract je HTML? (`.find()`, `.text()`)
- [ ] Waarom DuckDuckGo? (Geen API key nodig)

---

## 🚀 Deel 7: Volgende Stappen

### Uitdagingen Voor Jezelf

1. **Voeg caching toe aan web search**
   - Cache resultaten voor 1 uur
   - Vermijd duplicate searches

2. **Voeg meer database functies toe**
   - Count records
   - Get table schema
   - List all tables

3. **Verbeter file reader**
   - Zoek in files (grep-like)
   - List directory contents
   - File statistics (size, modified date)

4. **Voeg nieuwe tools toe**
   - Weather API
   - Translation
   - Code execution (sandbox!)

### Resources Voor Verder Leren

1. **Better SQLite3 Docs**
   - https://github.com/WiseLibs/better-sqlite3/wiki

2. **Cheerio Docs**
   - https://cheerio.js.org/

3. **MCP Specification**
   - https://modelcontextprotocol.io/

4. **Node.js fs Docs**
   - https://nodejs.org/api/fs.html

---

## 🎉 Conclusie

Je hebt nu:
1. ✅ Een database tool die SQL queries kan uitvoeren
2. ✅ Een file reader tool die bestanden kan lezen
3. ✅ Een web search tool die het internet kan doorzoeken
4. ✅ Begrip van security best practices
5. ✅ Ervaring met tool combinaties

**Je MCP server is nu production-ready!** 🚀

Elk van deze tools:
- Heeft proper error handling
- Valideert input
- Is veilig (security checks)
- Werkt met Ollama
- Kan gecombineerd worden met andere tools

**Volgende milestone: Deploy je server en deel met anderen!**

Succes! 💪
