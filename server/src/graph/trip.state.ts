import { Annotation } from "@langchain/langgraph";
import { TripInput } from "../schemas/trip.schema.js";
import { ResearchData } from "../schemas/research.schema.js";
import { itineraryData } from "../schemas/itinerary.schema.js";
import { BudgetData } from "../schemas/budget.schema.js";
import { ImageData } from "../schemas/image.schema.js";
import { MapData } from "../schemas/map.schema.js";

export const TripState = Annotation.Root({
    input: Annotation<TripInput>(),
    research: Annotation<ResearchData>(), 
    itinerary: Annotation<itineraryData>(),
    budget: Annotation<BudgetData>(),
    images:Annotation<ImageData>(),
    map: Annotation<MapData>()
})

export type TripGraphState = typeof TripState.State;