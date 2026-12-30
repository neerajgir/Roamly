import "dotenv/config"
import { ChatGoogleGenerativeAI } from "@langchain/google-genai"

const llm = new ChatGoogleGenerativeAI({
    model: process.env.GOOGLE_MODEL!,
    apiKey: process.env.GOOGLE_API_KEY!,
    temperature: 0,
    maxRetries: 2,
});

export default llm