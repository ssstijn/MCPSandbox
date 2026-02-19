# MCP Server Bouwen Vanaf Scratch - Ultra Gedetailleerde Tutorial

## 🎯 Wat Ga Je Leren?

Je gaat **ALLES** vanaf nul bouwen en elk detail begrijpen:
1. Wat is een MCP server precies?
2. Hoe werkt de communicatie tussen AI en tools?
3. Hoe bouw je een server stap-voor-stap?
4. Hoe test je het?
5. Hoe breid je het uit?

**Tijdsinvestering:** 2-3 uur voor volledige begrip

---

## 📖 Deel 1: Theoretische Basis (30 min)

### 1.1 Wat Is Een MCP Server? (Analogie)

Stel je voor: je hebt een **assistent** (de AI) die slim is maar geen handen heeft.

```
Jij:        "Hoeveel is 5 + 3?"

Assistent:  "Ik weet hoe ik moet rekenen, maar ik heb een 
             calculator nodig om het uit te voeren."

MCP Server: "Hier is een calculator tool! Je kunt hem gebruiken."

Assistent:  *gebruikt calculator(5, 3)*
            "Het antwoord is 8!"
```

**MCP Server** = De gereedschapskist die de AI kan gebruiken
**Tools** = De individuele gereedschappen (calculator, database query, file reader, etc.)

### 1.2 Hoe Werkt De Communicatie?

```
┌─────────────────────────────────────────────────────────┐
│                    COMPLETE FLOW                         │
└─────────────────────────────────────────────────────────┘

Stap 1: User stelt vraag
    User: "What's 5 + 3?"
         │
         ▼

Stap 2: AI (LLM) analyseert de vraag
    AI: "Deze vraag vereist een berekening.
         Ik moet de 'calculator' tool gebruiken."
         │
         ▼

Stap 3: AI vraagt "Welke tools zijn beschikbaar?"
    AI → MCP Server: "LIST_TOOLS"
         │
         ▼

Stap 4: MCP Server antwoordt met beschikbare tools
    MCP Server → AI: 
    {
      "tools": [
        {
          "name": "calculator",
          "description": "Performs math operations",
          "parameters": {
            "operation": "string",
            "a": "number",
            "b": "number"
          }
        }
      ]
    }
         │
         ▼

Stap 5: AI besluit een tool te gebruiken
    AI → MCP Server: "CALL_TOOL"
    {
      "name": "calculator",
      "arguments": {
        "operation": "add",
        "a": 5,
        "b": 3
      }
    }
         │
         ▼

Stap 6: MCP Server voert de tool uit
    MCP Server: 
    - Ontvangt de aanvraag
    - Valideert de parameters
    - Voert calculator functie uit
    - Result: 8
         │
         ▼

Stap 7: MCP Server stuurt resultaat terug
    MCP Server → AI:
    {
      "content": [
        {
          "type": "text",
          "text": "8"
        }
      ]
    }
         │
         ▼

Stap 8: AI gebruikt het resultaat in zijn antwoord
    AI → User: "The answer is 8!"
```

### 1.3 De Drie Hoofdcomponenten

```typescript
// 1. SERVER - Beheert alles
const server = new Server(...)

// 2. TOOLS REGISTRATIE - Vertelt wat beschikbaar is
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: [...] }  // "Dit zijn mijn tools"
})

// 3. TOOL EXECUTION - Voert tools uit
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  // Hier wordt je functie aangeroepen
  return { content: [...] }
})
```

**Belangrijke vragen die je jezelf moet stellen:**
- Q: "Waarom twee handlers?"
- A: "Eén om te VERTELLEN welke tools er zijn, één om ze uit te VOEREN"

- Q: "Wie besluit wanneer een tool gebruikt wordt?"
- A: "De AI (LLM) - de server biedt alleen aan, beslist niet"

---

## 🛠️ Deel 2: Setup Van Nul (15 min)

### Stap 2.1: Maak Een Lege Folder

```bash
# Maak een nieuwe folder
mkdir mijn-eerste-mcp-server
cd mijn-eerste-mcp-server

# Maak subfolders
mkdir src
```

**Wat gebeurt hier?**
- Je maakt een schone werkruimte
- `src` = waar je TypeScript code komt

### Stap 2.2: Initialiseer NPM Project

```bash
npm init -y
```

**Wat gebeurt hier?**
- NPM maakt een `package.json` bestand
- Dit bestand houdt bij:
  - Welke dependencies je gebruikt
  - Scripts om je project te runnen
  - Metadata (naam, versie, etc.)

**Output:**
```json
{
  "name": "mijn-eerste-mcp-server",
  "version": "1.0.0",
  "description": "",
  "main": "index.js",
  "scripts": {
    "test": "echo \"Error: no test specified\" && exit 1"
  },
  "keywords": [],
  "author": "",
  "license": "ISC"
}
```

### Stap 2.3: Installeer Dependencies

```bash
npm install @modelcontextprotocol/sdk zod
npm install -D typescript @types/node tsx
```

**Wat gebeurt hier? Laten we elke package uitleggen:**

1. **@modelcontextprotocol/sdk**
   - Dit is de officiële MCP library
   - Bevat: `Server` class, transport layers, request schemas
   - Zonder deze kan je geen MCP server maken

2. **zod**
   - Een TypeScript library voor schema validatie
   - Controleert of parameters correct zijn
   - Voorbeeld: `z.number()` zorgt dat een parameter een getal is

3. **typescript** (dev dependency)
   - Compileert TypeScript → JavaScript
   - Je schrijft in TypeScript, Node.js runt JavaScript

4. **@types/node** (dev dependency)
   - TypeScript definities voor Node.js
   - Geeft je autocomplete voor `fs`, `path`, etc.

5. **tsx** (dev dependency)
   - Runt TypeScript bestanden direct (zonder compileren)
   - Handig voor development

**Na installatie zie je:**
```
node_modules/      ← Alle geïnstalleerde packages
package-lock.json  ← Exacte versies van dependencies
package.json       ← Nu met dependencies toegevoegd
```

### Stap 2.4: Setup TypeScript Config

Maak `tsconfig.json`:

```bash
npx tsc --init
```

**Wat gebeurt hier?**
- TypeScript compiler genereert een configuratie bestand
- Dit vertelt TypeScript hoe je code te compileren

Vervang de inhoud met:

```json
{
  "compilerOptions": {
    "target": "ES2022",           // Modern JavaScript features
    "module": "Node16",            // Node.js module systeem
    "moduleResolution": "Node16",  // Hoe imports worden gevonden
    "outDir": "./build",           // Waar gecompileerde JS komt
    "rootDir": "./src",            // Waar je TS broncode staat
    "strict": true,                // Strikte type checking (GOED!)
    "esModuleInterop": true,       // Beter import gedrag
    "skipLibCheck": true           // Snellere compilatie
  },
  "include": ["src/**/*"],         // Compileer alles in src/
  "exclude": ["node_modules"]      // Negeer dependencies
}
```

**Waarom deze instellingen?**
- `target: ES2022` - Moderne syntax zoals `async/await`
- `module: Node16` - MCP SDK gebruikt ES modules
- `strict: true` - Vangt bugs vroeg op
- `outDir: ./build` - Houdt source en compiled gescheiden

### Stap 2.5: Update package.json

Open `package.json` en voeg toe:

```json
{
  "name": "mijn-eerste-mcp-server",
  "version": "1.0.0",
  "type": "module",  // ← BELANGRIJK: Enables ES modules
  "main": "build/index.js",
  "scripts": {
    "build": "tsc",              // Compileer TS → JS
    "dev": "tsx src/index.ts",   // Run direct (development)
    "start": "node build/index.js" // Run compiled (production)
  },
  "dependencies": {
    "@modelcontextprotocol/sdk": "^1.0.0",
    "zod": "^3.23.0"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "typescript": "^5.6.0",
    "tsx": "^4.19.0"
  }
}
```

**Wat doen deze scripts?**
- `npm run build` - Compileert je TypeScript naar JavaScript
- `npm run dev` - Runt je server direct (voor development)
- `npm start` - Runt de gecompileerde versie (voor production)

---

## 💻 Deel 3: Je Eerste MCP Server (45 min)

### Stap 3.1: De Minimale Server (Lege Server)

Maak `src/index.ts`:

```typescript
// Import 1: De Server class
import { Server } from "@modelcontextprotocol/sdk/server/index.js";

// Import 2: Transport laag (hoe communiceren we?)
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

// Import 3: Schema definities voor requests
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

// STAP 1: Maak een server instance
const server = new Server(
  // Server informatie
  {
    name: "mijn-eerste-server",    // Naam van je server
    version: "1.0.0",               // Versie
  },
  // Server capabilities (wat kan deze server?)
  {
    capabilities: {
      tools: {},  // Deze server kan tools aanbieden
    },
  }
);

// STAP 2: Start de server
async function main() {
  // Maak een transport (stdio = standard input/output)
  const transport = new StdioServerTransport();
  
  // Verbind de server met het transport
  await server.connect(transport);
  
  // Log naar stderr (stdout is voor MCP communicatie)
  console.error("Server is running!");
}

// STAP 3: Run de main functie
main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
```

**Gedetailleerde uitleg van elk deel:**

#### Import 1: Server Class
```typescript
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
```
- `Server` is de hoofd class die alles beheert
- Het is het "brein" van je MCP server
- Zonder deze heb je geen server

#### Import 2: Transport
```typescript
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
```
- **Transport** = hoe data verstuurd wordt
- `StdioServerTransport` = via standard input/output (terminal)
- Alternatieven: HTTP, WebSockets (voor later)

**Waarom stdio?**
```
┌─────────────┐         stdin/stdout        ┌─────────────┐
│   Client    │ ←─────────────────────────→ │  MCP Server │
│ (MCP tool)  │    JSON messages via pipe   │  (jouw code)│
└─────────────┘                              └─────────────┘
```

#### Import 3: Request Schemas
```typescript
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
```
- Deze definities vertellen TypeScript welk soort requests er zijn
- `ListToolsRequestSchema` = "Geef me een lijst van tools"
- `CallToolRequestSchema` = "Voer deze tool uit"

#### Server Instantie
```typescript
const server = new Server(
  { name: "mijn-eerste-server", version: "1.0.0" },
  { capabilities: { tools: {} } }
);
```

**Eerste parameter - Info:**
- `name`: Identificeert je server
- `version`: Voor updates en debugging

**Tweede parameter - Capabilities:**
```typescript
{
  capabilities: {
    tools: {},      // Deze server heeft tools
    resources: {},  // (optioneel) Kan resources aanbieden
    prompts: {}     // (optioneel) Kan prompts aanbieden
  }
}
```

We gebruiken alleen `tools: {}` voor nu.

#### Main Functie
```typescript
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Server is running!");
}
```

**Waarom `async`?**
- `server.connect()` is asynchroon (duurt tijd)
- We moeten wachten tot de verbinding klaar is

**Waarom `console.error` in plaats van `console.log`?**
```
stdout = Voor MCP protocol messages (JSON)
stderr = Voor logging/debugging (menselijke tekst)

Client leest: stdout  ← Moet proper JSON zijn!
Jij leest:    stderr  ← Kan gewone tekst zijn
```

### Stap 3.2: Test De Lege Server

```bash
npm run dev
```

**Wat gebeurt er?**
1. `tsx` start je TypeScript bestand
2. Server maakt verbinding via stdio
3. Je ziet: "Server is running!"
4. Het programma "hangt" - het wacht op input

**Probeer dit:**
```bash
# In een andere terminal:
echo '{"jsonrpc":"2.0","method":"ping","id":1}' | npm run dev
```

Je krijgt waarschijnlijk geen antwoord - dat is normaal! We hebben nog geen handlers geregistreerd.

Stop de server met `Ctrl+C`.

### Stap 3.3: Voeg Tool Registratie Toe

Update `src/index.ts`:

```typescript
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

const server = new Server(
  { name: "mijn-eerste-server", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

// ============================================
// NIEUW: TOOL REGISTRATIE HANDLER
// ============================================

server.setRequestHandler(ListToolsRequestSchema, async () => {
  console.error("Client vraagt: welke tools heb je?");
  
  return {
    tools: [
      {
        name: "zeg_hallo",
        description: "Zegt hallo tegen een naam",
        inputSchema: {
          type: "object",
          properties: {
            naam: {
              type: "string",
              description: "De naam om hallo tegen te zeggen"
            }
          },
          required: ["naam"]
        }
      }
    ]
  };
});

// Main functie blijft hetzelfde
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Server is running with 1 tool!");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
```

**Gedetailleerde uitleg van de handler:**

#### setRequestHandler Methode
```typescript
server.setRequestHandler(ListToolsRequestSchema, async () => { ... });
```

**Wat gebeurt hier?**
- `setRequestHandler` = "Registreer een functie die requests afhandelt"
- `ListToolsRequestSchema` = Het type request (tools lijst)
- `async () => { ... }` = De handler functie (wordt aangeroepen als iemand vraagt)

**Analogie:**
```
Het is alsof je een receptionist bent:

Client:  "Welke diensten bieden jullie aan?"
Handler: *kijkt in het menu*
         "We hebben: zeg_hallo, calculator, database_query"
```

#### Return Object
```typescript
return {
  tools: [
    {
      name: "zeg_hallo",
      description: "Zegt hallo tegen een naam",
      inputSchema: { ... }
    }
  ]
};
```

**Elk veld uitgelegd:**

**`name`**: De identifier van de tool
- Moet uniek zijn
- Gebruik underscores, geen spaties
- De AI gebruikt deze naam om de tool aan te roepen

**`description`**: Wat doet deze tool?
- Dit is wat de AI LEEST om te beslissen of deze tool nuttig is
- Wees zo specifiek mogelijk!
- Slechte beschrijving: "Doet iets met namen"
- Goede beschrijving: "Zegt hallo tegen een naam"

**`inputSchema`**: Welke parameters heeft deze tool nodig?
```typescript
inputSchema: {
  type: "object",           // Parameters zijn een object
  properties: {             // Welke properties heeft dit object?
    naam: {                 // Parameter 1: naam
      type: "string",       //   → Moet een string zijn
      description: "..."    //   → Wat is deze parameter?
    }
  },
  required: ["naam"]        // Welke parameters zijn verplicht?
}
```

**Waarom is dit belangrijk?**
De AI gebruikt dit schema om:
1. Te weten welke parameters nodig zijn
2. Te valideren of de parameters correct zijn
3. Te begrijpen wat elk parameter betekent

### Stap 3.4: Voeg Tool Execution Toe

Nu gaan we de DAADWERKELIJKE functie toevoegen:

```typescript
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

const server = new Server(
  { name: "mijn-eerste-server", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

// Tool registratie (blijft hetzelfde)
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
      }
    ]
  };
});

// ============================================
// NIEUW: TOOL EXECUTION HANDLER
// ============================================

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  console.error("Client roept een tool aan!");
  console.error("Request details:", JSON.stringify(request.params, null, 2));
  
  // Haal de tool naam en argumenten op
  const { name, arguments: args } = request.params;
  
  // Check welke tool wordt aangeroepen
  if (name === "zeg_hallo") {
    // Haal de naam parameter op
    const naam = args.naam as string;
    
    // Voer de actie uit
    const resultaat = `Hallo, ${naam}! Welkom bij je eerste MCP server! 🎉`;
    
    // Return het resultaat
    return {
      content: [
        {
          type: "text",
          text: resultaat
        }
      ]
    };
  }
  
  // Als de tool niet bestaat
  throw new Error(`Onbekende tool: ${name}`);
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Server is running with 1 working tool!");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
```

**Super gedetailleerde uitleg:**

#### CallToolRequestSchema Handler
```typescript
server.setRequestHandler(CallToolRequestSchema, async (request) => { ... });
```

**Wat is `request`?**
Het is een object dat eruit ziet als:
```typescript
{
  method: "tools/call",
  params: {
    name: "zeg_hallo",      // Welke tool?
    arguments: {            // Met welke parameters?
      naam: "Piet"
    }
  }
}
```

#### Destructuring
```typescript
const { name, arguments: args } = request.params;
```

**Wat gebeurt hier?**
- We pakken `name` en `arguments` uit `request.params`
- We hernoemen `arguments` naar `args` (omdat `arguments` een reserved keyword is)

**Voor/na vergelijking:**
```typescript
// Zonder destructuring:
const name = request.params.name;
const args = request.params.arguments;

// Met destructuring (korter!):
const { name, arguments: args } = request.params;
```

#### Tool Name Check
```typescript
if (name === "zeg_hallo") { ... }
```

**Waarom deze check?**
- Je server kan meerdere tools hebben
- We moeten weten WELKE tool aangeroepen wordt
- Elke tool heeft zijn eigen logica

**Later ziet het er zo uit:**
```typescript
if (name === "zeg_hallo") {
  // Hallo logica
} else if (name === "calculator") {
  // Calculator logica
} else if (name === "database_query") {
  // Database logica
} else {
  throw new Error("Onbekende tool");
}
```

#### Parameter Extractie
```typescript
const naam = args.naam as string;
```

**Wat gebeurt hier?**
- `args` is een object: `{ naam: "Piet" }`
- We pakken de `naam` property eruit
- `as string` is een TypeScript type assertion (we vertellen TypeScript: "vertrouw me, dit is een string")

**Waarom is dit veilig?**
Het inputSchema heeft al gevalideerd dat `naam` een string is!

#### Return Format
```typescript
return {
  content: [
    {
      type: "text",
      text: resultaat
    }
  ]
};
```

**Waarom dit format?**

MCP protocol vereist dat responses in dit formaat zijn:
- `content` = Een array van content blocks
- `type: "text"` = Dit is tekst (kan ook "image", "resource", etc. zijn)
- `text` = De daadwerkelijke tekst content

**Waarom een array?**
Je kan meerdere content blocks returnen:
```typescript
return {
  content: [
    { type: "text", text: "Hier is het resultaat:" },
    { type: "text", text: "De berekening is: 42" },
    { type: "image", data: "base64..." }
  ]
};
```

### Stap 3.5: Test Met MCP Inspector

Install de inspector globaal:

```bash
npm install -g @modelcontextprotocol/inspector
```

**Wat is de Inspector?**
- Een web-based debugging tool
- Laat je handmatig tools testen
- Visualiseert de communicatie

Run je server met de inspector:

```bash
npm run build
npx @modelcontextprotocol/inspector build/index.js
```

**Wat gebeurt er?**
1. Je terminal toont een URL (bijv. `http://localhost:6274`)
2. Open deze URL in je browser
3. Je ziet een web interface

**In de Inspector:**

1. **Links**: Zie je "mijn-eerste-server"
2. **Midden**: Zie je de "zeg_hallo" tool
3. **Klik op de tool**
4. **Vul in**: `naam: "Piet"`
5. **Klik "Call Tool"**
6. **Zie resultaat**: "Hallo, Piet! Welkom bij je eerste MCP server! 🎉"

**Achter de schermen gebeurt:**
```
Browser     →  Inspector  →  Your Server
"Call tool"    JSON msg      Execute tool
            ←             ←   Return result
```

---

## 🚀 Deel 4: Voeg Een Echte Tool Toe - Calculator (30 min)

Nu gaan we een nuttigere tool toevoegen:

### Stap 4.1: Voeg Calculator Tool Schema Toe

```typescript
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
      // ===== NIEUWE TOOL =====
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
            a: {
              type: "number",
              description: "Het eerste getal"
            },
            b: {
              type: "number",
              description: "Het tweede getal"
            }
          },
          required: ["operation", "a", "b"]
        }
      }
    ]
  };
});
```

**Nieuwe concepten hier:**

#### Enum Property
```typescript
enum: ["add", "subtract", "multiply", "divide"]
```

**Wat doet dit?**
- Beperkt de waarde tot deze opties
- De AI kan ALLEEN deze operaties kiezen
- Voorkomt typos of ongeldige waarden

**Zonder enum:**
```typescript
operation: "addd"  // Typo! Zou crashen
```

**Met enum:**
```typescript
operation: "addd"  // REJECTED! Niet in de lijst
```

#### Number Type
```typescript
type: "number"
```
- Accepteert: `5`, `3.14`, `-10`
- Rejects: `"5"`, `true`, `null`

### Stap 4.2: Implementeer Calculator Logica

```typescript
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  if (name === "zeg_hallo") {
    const naam = args.naam as string;
    const resultaat = `Hallo, ${naam}! Welkom bij je eerste MCP server! 🎉`;
    
    return {
      content: [{ type: "text", text: resultaat }]
    };
  }
  
  // ===== NIEUWE TOOL IMPLEMENTATION =====
  if (name === "calculator") {
    // Extract parameters
    const operation = args.operation as string;
    const a = args.a as number;
    const b = args.b as number;
    
    console.error(`Calculating: ${a} ${operation} ${b}`);
    
    // Perform calculation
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
          // ERROR HANDLING!
          return {
            content: [
              {
                type: "text",
                text: "Error: Kan niet delen door 0"
              }
            ],
            isError: true
          };
        }
        result = a / b;
        break;
      default:
        throw new Error(`Onbekende operatie: ${operation}`);
    }
    
    // Return result
    return {
      content: [
        {
          type: "text",
          text: `Het resultaat van ${a} ${operation} ${b} is: ${result}`
        }
      ]
    };
  }
  
  throw new Error(`Onbekende tool: ${name}`);
});
```

**Belangrijke concepten:**

#### Switch Statement
```typescript
switch (operation) {
  case "add":
    result = a + b;
    break;
  // ...
}
```

**Waarom switch in plaats van if/else?**
```typescript
// Met if/else (lelijk):
if (operation === "add") {
  result = a + b;
} else if (operation === "subtract") {
  result = a - b;
} else if ...

// Met switch (schoner):
switch (operation) {
  case "add": result = a + b; break;
  case "subtract": result = a - b; break;
}
```

#### Error Handling
```typescript
if (b === 0) {
  return {
    content: [{ type: "text", text: "Error: ..." }],
    isError: true  // ← Markeert dit als error
  };
}
```

**Waarom dit belangrijk is:**
- De AI kan zien dat er een error is
- `isError: true` vertelt de client: "Dit ging fout"
- De AI kan reageren met: "Sorry, ik kan niet delen door 0"

### Stap 4.3: Test Calculator

Build en run inspector:

```bash
npm run build
npx @modelcontextprotocol/inspector build/index.js
```

**Test cases:**

1. **Normale berekening:**
   - Tool: calculator
   - operation: add
   - a: 5
   - b: 3
   - **Verwacht:** "Het resultaat van 5 add 3 is: 8"

2. **Delen door 0:**
   - Tool: calculator
   - operation: divide
   - a: 10
   - b: 0
   - **Verwacht:** "Error: Kan niet delen door 0"

3. **Vermenigvuldigen:**
   - Tool: calculator
   - operation: multiply
   - a: 7
   - b: 6
   - **Verwacht:** "Het resultaat van 7 multiply 6 is: 42"

---

## 🔗 Deel 5: Integreer Met Ollama (1 uur)

Nu gaan we een **client** bouwen die Ollama (lokale AI) verbindt met je MCP server!

### Stap 5.1: Begrijp De Architectuur

```
┌──────────────────────────────────────────────────┐
│                 VOLLEDIGE SETUP                  │
└──────────────────────────────────────────────────┘

         ┌─────────────┐
         │    User     │
         │ "Wat is     │
         │  5 + 3?"    │
         └──────┬──────┘
                │
                ▼
         ┌─────────────┐
         │   Client    │  ← Dit gaan we bouwen!
         │ (jouw app)  │
         └──────┬──────┘
                │
         ┌──────┴──────┐
         │             │
         ▼             ▼
  ┌───────────┐  ┌───────────┐
  │  Ollama   │  │    MCP    │
  │   (AI)    │  │  Server   │
  │           │  │ (je tools)│
  └───────────┘  └───────────┘
```

**De flow:**
1. User stelt vraag aan Client
2. Client stuurt vraag naar Ollama
3. Ollama denkt: "Ik heb een tool nodig"
4. Client roept MCP server aan
5. MCP server voert tool uit, geeft resultaat
6. Client stuurt resultaat terug naar Ollama
7. Ollama formuleert antwoord met het resultaat
8. Client toont antwoord aan User

### Stap 5.2: Installeer Ollama

```bash
# macOS:
brew install ollama

# Linux:
curl -fsSL https://ollama.com/install.sh | sh

# Windows:
# Download van https://ollama.com/download
```

Start Ollama:

```bash
ollama serve
```

Pull een model:

```bash
# Kies één van deze:
ollama pull llama3.2        # Snel, klein (3GB)
ollama pull qwen2.5-coder   # Beter voor code (7GB)
ollama pull mistral         # Goede allrounder (4GB)
```

### Stap 5.3: Maak Een Client File

Maak `src/client.ts`:

```typescript
// ============================================
// IMPORTS
// ============================================

// Om Ollama aan te roepen
import fetch from 'node-fetch';

// Om externe processen te starten (onze MCP server)
import { spawn } from 'child_process';

// Om user input te lezen
import * as readline from 'readline';

// ============================================
// TYPE DEFINITIES
// ============================================

// Ollama message format
interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

// Ollama tool definition
interface Tool {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: {
      type: 'object';
      properties: { [key: string]: any };
      required: string[];
    };
  };
}

// MCP Tool format (wat onze server returned)
interface McpTool {
  name: string;
  description: string;
  inputSchema: {
    type: string;
    properties: { [key: string]: any };
    required?: string[];
  };
}

// ============================================
// MCP SERVER COMMUNICATIE
// ============================================

class McpClient {
  private serverProcess: any;
  private messageId: number = 0;
  
  constructor() {
    console.log("Starting MCP server...");
    
    // Start onze MCP server als subprocess
    this.serverProcess = spawn('node', ['build/index.js'], {
      stdio: ['pipe', 'pipe', 'inherit']  // stdin, stdout, stderr
    });
    
    console.log("MCP server started!");
  }
  
  // Stuur een request naar de MCP server
  private async sendRequest(method: string, params: any = {}): Promise<any> {
    this.messageId++;
    
    const request = {
      jsonrpc: '2.0',
      id: this.messageId,
      method: method,
      params: params
    };
    
    console.log("→ Sending to MCP:", method);
    
    // Write naar server's stdin
    this.serverProcess.stdin.write(JSON.stringify(request) + '\n');
    
    // Read van server's stdout
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('MCP request timeout'));
      }, 5000);
      
      this.serverProcess.stdout.once('data', (data: Buffer) => {
        clearTimeout(timeout);
        try {
          const response = JSON.parse(data.toString());
          console.log("← Received from MCP:", response.result ? 'Success' : 'Error');
          resolve(response.result);
        } catch (error) {
          reject(error);
        }
      });
    });
  }
  
  // Haal lijst van tools op
  async getTools(): Promise<McpTool[]> {
    const result = await this.sendRequest('tools/list');
    return result.tools || [];
  }
  
  // Roep een tool aan
  async callTool(name: string, args: any): Promise<string> {
    const result = await this.sendRequest('tools/call', {
      name: name,
      arguments: args
    });
    
    // Extract text from content array
    if (result.content && result.content[0]) {
      return result.content[0].text;
    }
    
    return JSON.stringify(result);
  }
  
  // Stop de server
  stop() {
    this.serverProcess.kill();
  }
}

// ============================================
// OLLAMA COMMUNICATIE
// ============================================

async function callOllama(
  messages: Message[],
  tools: Tool[]
): Promise<any> {
  console.log("→ Calling Ollama...");
  
  const response = await fetch('http://localhost:11434/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'llama3.2',  // Of je gekozen model
      messages: messages,
      tools: tools,
      stream: false
    })
  });
  
  const data = await response.json();
  console.log("← Ollama responded");
  
  return data;
}

// ============================================
// TOOLS CONVERTER (MCP format → Ollama format)
// ============================================

function convertMcpToolsToOllamaTools(mcpTools: McpTool[]): Tool[] {
  return mcpTools.map(tool => ({
    type: 'function' as const,
    function: {
      name: tool.name,
      description: tool.description,
      parameters: {
        type: 'object',
        properties: tool.inputSchema.properties,
        required: tool.inputSchema.required || []
      }
    }
  }));
}

// ============================================
// MAIN CHAT LOOP
// ============================================

async function main() {
  console.log("🚀 Starting AI Chat with MCP Tools\n");
  
  // Start MCP client
  const mcpClient = new McpClient();
  
  // Wait a bit for server to start
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Get available tools
  console.log("📦 Loading tools from MCP server...");
  const mcpTools = await mcpClient.getTools();
  const ollamaTools = convertMcpToolsToOllamaTools(mcpTools);
  
  console.log(`✅ Loaded ${mcpTools.length} tools:`);
  mcpTools.forEach(tool => {
    console.log(`   - ${tool.name}: ${tool.description}`);
  });
  console.log();
  
  // Conversation history
  const messages: Message[] = [];
  
  // Setup readline for user input
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  // Helper to ask user
  const ask = (question: string): Promise<string> => {
    return new Promise(resolve => {
      rl.question(question, resolve);
    });
  };
  
  console.log("💬 Chat started! Type 'exit' to quit.\n");
  
  // Chat loop
  while (true) {
    // Get user input
    const userInput = await ask('You: ');
    
    if (userInput.toLowerCase() === 'exit') {
      console.log("\n👋 Goodbye!");
      break;
    }
    
    // Add to history
    messages.push({
      role: 'user',
      content: userInput
    });
    
    // Call Ollama
    let response = await callOllama(messages, ollamaTools);
    
    // Check if AI wants to use tools
    while (response.message.tool_calls) {
      console.log("🔧 AI wants to use tools...");
      
      // Add AI's message to history
      messages.push(response.message);
      
      // Execute each tool call
      for (const toolCall of response.message.tool_calls) {
        const toolName = toolCall.function.name;
        const toolArgs = toolCall.function.arguments;
        
        console.log(`   Calling: ${toolName}(${JSON.stringify(toolArgs)})`);
        
        // Call MCP server
        const toolResult = await mcpClient.callTool(toolName, toolArgs);
        
        console.log(`   Result: ${toolResult}`);
        
        // Add tool result to history
        messages.push({
          role: 'assistant',  // Tool results as assistant messages
          content: toolResult
        });
      }
      
      // Call Ollama again with tool results
      response = await callOllama(messages, ollamaTools);
    }
    
    // Add final AI response to history
    messages.push(response.message);
    
    // Show response to user
    console.log(`\nAI: ${response.message.content}\n`);
  }
  
  // Cleanup
  rl.close();
  mcpClient.stop();
}

// ============================================
// RUN IT!
// ============================================

main().catch(error => {
  console.error("Fatal error:", error);
  process.exit(1);
});
```

**Uitleg van elk belangrijk deel:**

#### McpClient Class
```typescript
class McpClient {
  private serverProcess: any;
  // ...
}
```

**Wat doet deze class?**
- Start je MCP server als subprocess
- Communiceert via stdin/stdout
- Vertaalt requests naar JSON-RPC formaat

#### Spawn Server
```typescript
this.serverProcess = spawn('node', ['build/index.js'], {
  stdio: ['pipe', 'pipe', 'inherit']
});
```

**Wat gebeurt hier?**
- `spawn` = Start een nieuw proces
- `'node'` = Wat te runnen
- `['build/index.js']` = Argumenten
- `stdio`:
  - `'pipe'` voor stdin = We kunnen schrijven
  - `'pipe'` voor stdout = We kunnen lezen
  - `'inherit'` voor stderr = Logs komen naar ons

#### SendRequest Method
```typescript
this.serverProcess.stdin.write(JSON.stringify(request) + '\n');
```

**Wat gebeurt hier?**
- We schrijven JSON naar de stdin van onze server
- `\n` = Newline (scheidt messages)

```typescript
this.serverProcess.stdout.once('data', (data: Buffer) => {
  const response = JSON.parse(data.toString());
  resolve(response.result);
});
```

**Wat gebeurt hier?**
- We wachten op data van stdout
- `once` = Luister één keer
- Parse de JSON response
- Return het resultaat

#### Tools Converter
```typescript
function convertMcpToolsToOllamaTools(mcpTools: McpTool[]): Tool[] {
  return mcpTools.map(tool => ({
    type: 'function' as const,
    function: {
      name: tool.name,
      description: tool.description,
      parameters: { ... }
    }
  }));
}
```

**Waarom nodig?**
MCP format ≠ Ollama format:

```typescript
// MCP format:
{
  name: "calculator",
  inputSchema: { type: "object", properties: {...} }
}

// Ollama format:
{
  type: "function",
  function: {
    name: "calculator",
    parameters: { type: "object", properties: {...} }
  }
}
```

#### Chat Loop
```typescript
while (true) {
  const userInput = await ask('You: ');
  
  if (userInput === 'exit') break;
  
  messages.push({ role: 'user', content: userInput });
  
  let response = await callOllama(messages, ollamaTools);
  
  while (response.message.tool_calls) {
    // Execute tools
    // Get new response
  }
  
  console.log('AI:', response.message.content);
}
```

**De flow stap voor stap:**

1. **Vraag user input**
   ```
   You: Wat is 5 + 3?
   ```

2. **Voeg toe aan geschiedenis**
   ```typescript
   messages = [
     { role: 'user', content: 'Wat is 5 + 3?' }
   ]
   ```

3. **Roep Ollama aan**
   - Ollama krijgt: messages + tools
   - Ollama denkt: "Ik heb calculator nodig!"

4. **Check of AI tools wil gebruiken**
   ```typescript
   if (response.message.tool_calls) {
     // Ja! AI wil calculator gebruiken
   }
   ```

5. **Voer tool uit via MCP**
   ```typescript
   const result = await mcpClient.callTool(
     'calculator',
     { operation: 'add', a: 5, b: 3 }
   );
   // result = "Het resultaat van 5 add 3 is: 8"
   ```

6. **Voeg tool result toe aan geschiedenis**
   ```typescript
   messages = [
     { role: 'user', content: 'Wat is 5 + 3?' },
     { role: 'assistant', content: '[tool_call]' },
     { role: 'assistant', content: 'Het resultaat van 5 add 3 is: 8' }
   ]
   ```

7. **Roep Ollama WEER aan**
   - Nu met tool result
   - Ollama formuleert antwoord

8. **Toon antwoord**
   ```
   AI: Het antwoord is 8.
   ```

### Stap 5.4: Test Het Volledige Systeem

**Terminal 1** - Start Ollama:
```bash
ollama serve
```

**Terminal 2** - Build en run client:
```bash
# Build MCP server eerst
npm run build

# Install node-fetch voor client
npm install node-fetch

# Run de client
npx tsx src/client.ts
```

**Test conversaties:**

1. **Simpele berekening:**
   ```
   You: Wat is 10 + 5?
   
   🔧 AI wants to use tools...
      Calling: calculator({"operation":"add","a":10,"b":5})
      Result: Het resultaat van 10 add 5 is: 15
   
   AI: Het antwoord is 15.
   ```

2. **Multiple calculations:**
   ```
   You: Bereken 7 * 8 en deel het resultaat door 4
   
   🔧 AI wants to use tools...
      Calling: calculator({"operation":"multiply","a":7,"b":8})
      Result: Het resultaat van 7 multiply 8 is: 56
   
   🔧 AI wants to use tools...
      Calling: calculator({"operation":"divide","a":56,"b":4})
      Result: Het resultaat van 56 divide 4 is: 14
   
   AI: Eerst vermenigvuldigen we 7 met 8, wat 56 geeft.
       Dan delen we 56 door 4, wat 14 geeft.
       Het eindresultaat is 14.
   ```

3. **Conversation + calculation:**
   ```
   You: Hallo! Wat is je naam?
   
   AI: Hallo! Ik heb geen persoonlijke naam, maar je kunt me gewoon 
       "assistant" noemen. Hoe kan ik je helpen?
   
   You: Kun je 15 + 27 uitrekenen?
   
   🔧 AI wants to use tools...
      Calling: calculator({"operation":"add","a":15,"b":27})
      Result: Het resultaat van 15 add 27 is: 42
   
   AI: Het antwoord is 42.
   ```

---

## 🎓 Deel 6: Begrip Checklist

Ga door deze lijst en check of je alles begrijpt:

### Basis Concepten
- [ ] Wat is een MCP server? (Een toolbox voor AI)
- [ ] Wat is een tool? (Een functie die AI kan aanroepen)
- [ ] Wat is een transport? (Hoe data verstuurd wordt)
- [ ] Waarom twee handlers? (Eén voor lijst, één voor execution)

### Code Structuur
- [ ] Wat doet `Server`? (Beheert alles)
- [ ] Wat doet `setRequestHandler`? (Registreert handlers)
- [ ] Wat is `ListToolsRequestSchema`? (Type voor tool lijst request)
- [ ] Wat is `CallToolRequestSchema`? (Type voor tool execution request)

### Tool Definitie
- [ ] Wat is `name`? (Unieke identifier)
- [ ] Wat is `description`? (Wat doet de tool - AI leest dit!)
- [ ] Wat is `inputSchema`? (Welke parameters + validatie)
- [ ] Wat is `required`? (Welke parameters verplicht zijn)

### Tool Execution
- [ ] Wat is `request.params`? (De tool call details)
- [ ] Hoe haal je parameters eruit? (Destructuring + type assertion)
- [ ] Wat is het return format? (`{ content: [...] }`)
- [ ] Hoe handle je errors? (`isError: true`)

### Client Integratie
- [ ] Wat doet `McpClient`? (Communiceert met MCP server)
- [ ] Hoe start je de server? (`spawn`)
- [ ] Hoe stuur je requests? (JSON via stdin)
- [ ] Hoe lees je responses? (JSON via stdout)

### AI Flow
- [ ] Hoe weet AI welke tools er zijn? (Client vraagt lijst)
- [ ] Hoe besluit AI een tool te gebruiken? (Ollama analyseert vraag)
- [ ] Hoe wordt een tool aangeroepen? (Client → MCP server)
- [ ] Hoe krijgt AI het resultaat? (Client stuurt terug naar Ollama)

### Testing
- [ ] Wat is MCP Inspector? (Debug tool)
- [ ] Hoe test je tools? (Inspector web UI)
- [ ] Hoe debug je? (console.error logs)

---

## 🚀 Deel 7: Uitbreidingen (Voor Later)

Nu je de basis begrijpt, kun je dit uitbreiden:

### Idee 1: Database Tool
```typescript
{
  name: "query_database",
  description: "Run SQL query on SQLite database",
  inputSchema: {
    type: "object",
    properties: {
      query: { type: "string" }
    }
  }
}

// Implementation
import { Database } from '@db/sqlite';

if (name === "query_database") {
  const db = new Database('cities.db');
  const result = db.prepare(args.query).all();
  db.close();
  
  return {
    content: [{ type: "text", text: JSON.stringify(result) }]
  };
}
```

### Idee 2: File Reader Tool
```typescript
{
  name: "read_file",
  description: "Read contents of a file",
  inputSchema: {
    type: "object",
    properties: {
      path: { type: "string" }
    }
  }
}

// Implementation
import * as fs from 'fs/promises';

if (name === "read_file") {
  const content = await fs.readFile(args.path, 'utf-8');
  
  return {
    content: [{ type: "text", text: content }]
  };
}
```

### Idee 3: Web Search Tool
```typescript
{
  name: "web_search",
  description: "Search the web for information",
  inputSchema: {
    type: "object",
    properties: {
      query: { type: "string" }
    }
  }
}

// Implementation (pseudo-code)
if (name === "web_search") {
  const results = await searchGoogle(args.query);
  
  return {
    content: [{ type: "text", text: JSON.stringify(results) }]
  };
}
```

---

## 📝 Deel 8: Troubleshooting

### Probleem: "Cannot find module"
```bash
Error: Cannot find module '@modelcontextprotocol/sdk'
```

**Oplossing:**
```bash
npm install
npm run build
```

### Probleem: Server start niet
```bash
TypeError: Cannot read property 'connect' of undefined
```

**Check:**
1. Heb je `npm run build` gedaan?
2. Bestaat `build/index.js`?
3. Is `tsconfig.json` correct?

### Probleem: Ollama reageert niet
```bash
Error: ECONNREFUSED localhost:11434
```

**Oplossing:**
```bash
# Check of Ollama draait
ollama serve

# In andere terminal:
ollama list  # Zie je je model?
```

### Probleem: Tools worden niet aangeroepen
**Checklist:**
1. Is je tool description duidelijk genoeg?
2. Gebruikt je Ollama model tool calling? (llama3.2, mistral, qwen2.5)
3. Zie je logs in de terminal?

**Debug:**
```typescript
// Voeg toe aan client.ts
console.log("Available tools:", JSON.stringify(ollamaTools, null, 2));
console.log("Ollama response:", JSON.stringify(response, null, 2));
```

---

## 🎯 Deel 9: Wat Heb Je Geleerd?

Je hebt nu:
1. ✅ Een volledig werkende MCP server gebouwd
2. ✅ Tools gedefinieerd met proper schemas
3. ✅ Tool execution geïmplementeerd met error handling
4. ✅ Een client gebouwd die met Ollama praat
5. ✅ MCP en Ollama geïntegreerd
6. ✅ Een chat loop gemaakt voor conversaties

**Je begrijpt nu:**
- Hoe MCP protocol werkt (JSON-RPC over stdio)
- Hoe tool calling werkt (AI vraagt lijst, roept aan, krijgt resultaat)
- Hoe je een server en client bouwt
- Hoe Ollama met tools werkt
- Hoe je het allemaal test

---

## 📚 Volgende Stappen

1. **Voeg meer tools toe** - Database, files, web search
2. **Maak een web UI** - In plaats van terminal
3. **Deploy naar productie** - HTTP transport in plaats van stdio
4. **Verbeter error handling** - Betere error messages
5. **Add caching** - Voor snellere responses
6. **Add authentication** - Voor security

---

## 🙏 Conclusie

Je hebt nu alles **zelf gebouwd** en elk deel begrepen. Geen magic, geen boilerplate - pure kennis!

**Belangrijkste lessen:**
1. MCP = Standardized way om tools aan te bieden aan AI
2. Server = Tool provider (biedt aan)
3. Client = Tool consumer (gebruikt)
4. AI = Decision maker (beslist wanneer te gebruiken)

**Je kan nu:**
- Elke tool bouwen die je wilt
- Integreren met elke LLM (Ollama, OpenAI, Claude)
- Je eigen agentic systemen bouwen
- Begrijpen hoe andere MCP servers werken

Succes met je verdere ontwikkeling! 🚀