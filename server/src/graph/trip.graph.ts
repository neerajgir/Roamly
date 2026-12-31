import { END, START, StateGraph } from "@langchain/langgraph";
import { budgetAgent } from "../agents/budget.agent.js";
import { imageAgent } from "../agents/image.agent.js";
import { itineraryAgent } from "../agents/itinerary.agent.js";
import { mapAgent } from "../agents/map.agent.js";
import { researchAgent } from "../agents/research.agent.js";
import { TripGraphState, TripState } from "./trip.state.js";

const researchNode = async (state:TripGraphState) => {
    const research = await researchAgent(state.input);

    return {research}
}

const ititneraryNode = async (state:TripGraphState) => {
    const itinerary = await itineraryAgent(state.input, state.research)
    return {itinerary}
}
const budgetNode = async (state:TripGraphState) => {
    const budget = await budgetAgent(state.input, state.research, state.itinerary)
    return {budget}
}
const imageNode = async (state:TripGraphState) => {
    const images = await imageAgent(state.input, state.budget)
    return {images}
}
const mapNode = async (state:TripGraphState) => {
    const map = await mapAgent(state.input, state.images)
    return {map}
}

export const tripGraph = new StateGraph(TripState)
.addNode("research_node", researchNode)
.addNode("itinerary_node", ititneraryNode)
.addNode("budget_node", budgetNode)
.addNode("image_node", imageNode)
.addNode("map_node", mapNode)
.addEdge(START, "research_node")
.addEdge("research_node", "itinerary_node")
.addEdge("itinerary_node", "budget_node")
.addEdge("budget_node", "image_node")
.addEdge("image_node", "map_node")
.addEdge("map_node", END)
.compile()


