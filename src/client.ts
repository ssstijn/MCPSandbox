import { spawn } from "child_process";
import * as readline from "readline";

interface Message {
  role: "user" | "assistant" | "system" | "tool";
  content: string;
  name?: string;
  tool_call_id?: string;
}

// ollama tool def
interface Tool {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: {
      type: "object";
      properties: { [key: string]: any };
      required: string[];
    };
  };
}

// MCP tool format, wat server teruggeeft,
interface McpTool {
  name: string;
  description: string;
  inputSchema: {
    type: string;
    properties: { [key: string]: any };
    required?: string[];
  };
}

// MCP server communicatie

class McpClient {
  private serverProcess: any;
  private messageId: number = 0;

  constructor() {
    console.log("Starting MCP server...");
    this.serverProcess = spawn("node", ["build/index.js"], {
      stdio: ["pipe", "pipe", "inherit"],
    });
    console.log("MCP server started with PID:", this.serverProcess.pid);
  }
  // stuur req naar MCP
  private async sendRequest(method: string, params: any = {}): Promise<any> {
    this.messageId++;

    const request = {
      jsonrpc: "2.0",
      id: this.messageId,
      method: method,
      params: params,
    };

    console.log("Sending request to MCP server:", request);

    //write naaar server stdin
    this.serverProcess.stdin.write(JSON.stringify(request) + "\n");

    //erad van server stdout
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error("MCP server response timeout"));
      }, 5000);

      this.serverProcess.stdout.once("data", (data: Buffer) => {
        clearTimeout(timeout);
        try {
          const response = JSON.parse(data.toString());
          console.log(
            "Received response from MCP server:",
            response.result ? "Success" : "Error",
          );
          resolve(response.result);
        } catch (error) {
          reject(error);
        }
      });
    });
  }

  async getTools(): Promise<McpTool[]> {
    const result = await this.sendRequest("tools/list");
    return result.tools || [];
  }

  async callTool(name: string, args: any): Promise<string> {
    const result = await this.sendRequest("tools/call", {
      name: name,
      arguments: args,
    });

    if (result.content && result.content[0]) {
      return result.content[0].text;
    }

    return JSON.stringify(result);
  }

  stop() {
    this.serverProcess.kill();
  }
}

// ollama communication

async function callOllama(messages: Message[], tools: Tool[]): Promise<any> {
  console.log("calling ollama");

  const response = await fetch("http://localhost:11434/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "llama3.1",
      messages: messages,
      tools: tools,
      stream: false,
    }),
  });

  const data = await response.json();
  if (data?.error && tools.length > 0) {
    console.warn("Model does not support tools; retrying without tools.");
    return callOllama(messages, []);
  }

  console.log("Received response from Ollama:", data);
  return data;
}


// TOOLS CONVERTER (MCP format → Ollama format)


function convertMcpToolsToOllamaTools(mcpTools: McpTool[]): Tool[] {
  return mcpTools.map((tool) => ({
    type: "function" as const,
    function: {
      name: tool.name,
      description: tool.description,
      parameters: {
        type: "object",
        properties: tool.inputSchema.properties,
        required: tool.inputSchema.required || [],
      },
    },
  }));
}

async function main() {
  console.log("Starting ai chat with MCP");

  const mcpClient = new McpClient();

  await new Promise((resolve) => setTimeout(resolve, 1000));

  const mcpTools = await mcpClient.getTools();
  const ollamaTools = convertMcpToolsToOllamaTools(mcpTools);

  console.log("Tools available from MCP server:", mcpTools);

  const messages: Message[] = [
    {
      role: "system",
      content:
        "You are a precise assistant. If a tool returns data, use it as the source of truth. Do not invent or omit tool results. When you answer, ground your response in the latest tool output.",
    },
  ];

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const ask = (question: string): Promise<string> => {
    return new Promise((resolve) => {
      rl.question(question, resolve);
    });
  };

  console.log(
    "You can start chatting with the assistant. Type 'exit' to quit.",
  );

  while (true) {
    const userInput = await ask("You: ");

    if (userInput.toLowerCase() === "exit") {
      break;
    }
    messages.push({ role: "user", content: userInput });

    let response = await callOllama(messages, ollamaTools);

    if (response.error) {
      console.error("Ollama error:", response.error);
      break;
    }

    if (!response.message) {
      console.error("Ollama response missing message:", response);
      break;
    }

    if (!response.message.tool_calls) {
      messages.push(response.message);
      console.log("Assistant:", response.message.content);
      continue;
    }

    while (response.message.tool_calls) {
      console.log(
        "Assistant wants to call a tool:",
        response.message.tool_calls,
      );

      messages.push(response.message);

      for (const toolCall of response.message.tool_calls) {
        const toolName = toolCall.function.name;
        const toolArgs = toolCall.function.arguments;

        console.log(
          `Calling tool ${toolName} with arguments:`,
          JSON.stringify(toolArgs),
        );
        const toolResult = await mcpClient.callTool(toolName, toolArgs);
        console.log(`Result from tool ${toolName}:`, toolResult);

        messages.push({
          role: "tool",
          name: toolName,
          tool_call_id: toolCall.id,
          content: toolResult,
        });
      }

      response = await callOllama(messages, ollamaTools);

      messages.push(response.message);

      console.log("Assistant:", response.message.content);
    }
  }

  rl.close();
  mcpClient.stop();
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
