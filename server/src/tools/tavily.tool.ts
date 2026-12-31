import "dotenv/config";
import { TavilySearch } from "@langchain/tavily";

const createTavilyTool = (options: { maxResults: number; includeImages?: boolean }) =>
  new TavilySearch({
    tavilyApiKey: process.env.TAVILY_API_KEY!,
    maxResults: options.maxResults,
    searchDepth: "basic",
    ...(options.includeImages
      ? { includeImages: true, includeImageDescriptions: true }
      : { topic: "general" as const }),
  });

export const searchTool = createTavilyTool({ maxResults: 5 });
export const imageTool = createTavilyTool({ maxResults: 3, includeImages: true });
