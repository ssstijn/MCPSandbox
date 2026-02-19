"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
var child_process_1 = require("child_process");
var readline = require("readline");
// MCP server communicatie
var McpClient = /** @class */ (function () {
    function McpClient() {
        this.messageId = 0;
        console.log("Starting MCP server...");
        this.serverProcess = (0, child_process_1.spawn)("node", ["build/index.js"], {
            stdio: ["pipe", "pipe", "inherit"],
        });
        console.log("MCP server started with PID:", this.serverProcess.pid);
    }
    // stuur req naar MCP
    McpClient.prototype.sendRequest = function (method_1) {
        return __awaiter(this, arguments, void 0, function (method, params) {
            var request;
            var _this = this;
            if (params === void 0) { params = {}; }
            return __generator(this, function (_a) {
                this.messageId++;
                request = {
                    jsonrpc: "2.0",
                    id: this.messageId,
                    method: method,
                    params: params,
                };
                console.log("Sending request to MCP server:", request);
                //write naaar server stdin
                this.serverProcess.stdin.write(JSON.stringify(request) + "\n");
                //erad van server stdout
                return [2 /*return*/, new Promise(function (resolve, reject) {
                        var timeout = setTimeout(function () {
                            reject(new Error("MCP server response timeout"));
                        }, 5000);
                        _this.serverProcess.stdout.once("data", function (data) {
                            clearTimeout(timeout);
                            try {
                                var response = JSON.parse(data.toString());
                                console.log("Received response from MCP server:", response.result ? "Success" : "Error");
                                resolve(response.result);
                            }
                            catch (error) {
                                reject(error);
                            }
                        });
                    })];
            });
        });
    };
    McpClient.prototype.getTools = function () {
        return __awaiter(this, void 0, void 0, function () {
            var result;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.sendRequest("tools/list")];
                    case 1:
                        result = _a.sent();
                        return [2 /*return*/, result.tools || []];
                }
            });
        });
    };
    McpClient.prototype.callTool = function (name, args) {
        return __awaiter(this, void 0, void 0, function () {
            var result;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.sendRequest("tools/call", {
                            name: name,
                            arguments: args,
                        })];
                    case 1:
                        result = _a.sent();
                        if (result.content && result.content[0]) {
                            return [2 /*return*/, result.content[0].text];
                        }
                        return [2 /*return*/, JSON.stringify(result)];
                }
            });
        });
    };
    McpClient.prototype.stop = function () {
        this.serverProcess.kill();
    };
    return McpClient;
}());
// ollama communication
function callOllama(messages, tools) {
    return __awaiter(this, void 0, void 0, function () {
        var response, data;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    console.log("calling ollama");
                    return [4 /*yield*/, fetch("http://localhost:11434/api/chat", {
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
                        })];
                case 1:
                    response = _a.sent();
                    return [4 /*yield*/, response.json()];
                case 2:
                    data = _a.sent();
                    if ((data === null || data === void 0 ? void 0 : data.error) && tools.length > 0) {
                        console.warn("Model does not support tools; retrying without tools.");
                        return [2 /*return*/, callOllama(messages, [])];
                    }
                    console.log("Received response from Ollama:", data);
                    return [2 /*return*/, data];
            }
        });
    });
}
// ============================================
// TOOLS CONVERTER (MCP format → Ollama format)
// ============================================
function convertMcpToolsToOllamaTools(mcpTools) {
    return mcpTools.map(function (tool) { return ({
        type: "function",
        function: {
            name: tool.name,
            description: tool.description,
            parameters: {
                type: "object",
                properties: tool.inputSchema.properties,
                required: tool.inputSchema.required || [],
            },
        },
    }); });
}
function main() {
    return __awaiter(this, void 0, void 0, function () {
        var mcpClient, mcpTools, ollamaTools, messages, rl, ask, userInput, response, _i, _a, toolCall, toolName, toolArgs, toolResult;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    console.log("Starting ai chat with MCP");
                    mcpClient = new McpClient();
                    return [4 /*yield*/, new Promise(function (resolve) { return setTimeout(resolve, 1000); })];
                case 1:
                    _b.sent();
                    return [4 /*yield*/, mcpClient.getTools()];
                case 2:
                    mcpTools = _b.sent();
                    ollamaTools = convertMcpToolsToOllamaTools(mcpTools);
                    console.log("Tools available from MCP server:", mcpTools);
                    messages = [];
                    rl = readline.createInterface({
                        input: process.stdin,
                        output: process.stdout,
                    });
                    ask = function (question) {
                        return new Promise(function (resolve) {
                            rl.question(question, resolve);
                        });
                    };
                    console.log("You can start chatting with the assistant. Type 'exit' to quit.");
                    _b.label = 3;
                case 3:
                    if (!true) return [3 /*break*/, 13];
                    return [4 /*yield*/, ask("You: ")];
                case 4:
                    userInput = _b.sent();
                    if (userInput.toLowerCase() === "exit") {
                        return [3 /*break*/, 13];
                    }
                    messages.push({ role: "user", content: userInput });
                    return [4 /*yield*/, callOllama(messages, ollamaTools)];
                case 5:
                    response = _b.sent();
                    if (response.error) {
                        console.error("Ollama error:", response.error);
                        return [3 /*break*/, 13];
                    }
                    if (!response.message) {
                        console.error("Ollama response missing message:", response);
                        return [3 /*break*/, 13];
                    }
                    if (!response.message.tool_calls) {
                        messages.push(response.message);
                        console.log("Assistant:", response.message.content);
                        return [3 /*break*/, 3];
                    }
                    _b.label = 6;
                case 6:
                    if (!response.message.tool_calls) return [3 /*break*/, 12];
                    console.log("Assistant wants to call a tool:", response.message.tool_calls);
                    messages.push(response.message);
                    _i = 0, _a = response.message.tool_calls;
                    _b.label = 7;
                case 7:
                    if (!(_i < _a.length)) return [3 /*break*/, 10];
                    toolCall = _a[_i];
                    toolName = toolCall.function.name;
                    toolArgs = toolCall.function.arguments;
                    console.log("Calling tool ".concat(toolName, " with arguments:"), JSON.stringify(toolArgs));
                    return [4 /*yield*/, mcpClient.callTool(toolName, toolArgs)];
                case 8:
                    toolResult = _b.sent();
                    console.log("Result from tool ".concat(toolName, ":"), toolResult);
                    messages.push({
                        role: "assistant",
                        content: toolResult,
                    });
                    _b.label = 9;
                case 9:
                    _i++;
                    return [3 /*break*/, 7];
                case 10: return [4 /*yield*/, callOllama(messages, ollamaTools)];
                case 11:
                    response = _b.sent();
                    messages.push(response.message);
                    console.log("Assistant:", response.message.content);
                    return [3 /*break*/, 6];
                case 12:
                    rl.close();
                    mcpClient.stop();
                    return [3 /*break*/, 3];
                case 13: return [2 /*return*/];
            }
        });
    });
}
main().catch(function (error) {
    console.error("Fatal error:", error);
    process.exit(1);
});
