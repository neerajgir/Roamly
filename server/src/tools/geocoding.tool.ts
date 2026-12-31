import { tool } from "@langchain/core/tools";
import { z } from "zod";
import "dotenv/config"

export const geocodingTool = tool(
    async ({place,destination}) => {
        const params = new URLSearchParams({
            text: `${place}, ${destination}`,
            apiKey: process.env.GEOAPIFY_API!,
            format: "json",
            limit: "10",
        })
        const response = await fetch(`https://api.geoapify.com/v1/geocode/search?${params}`, {
            signal: AbortSignal.timeout(10000)
        })
        if(!response.ok){
            throw new Error("Geocoding failed");
        }

        const data = await response.json();
        const wanted = place.toLowerCase().trim();
        const location = data.results.find((item: any)=>{
            const name = item.name?.toLowerCase().trim()
            return (
                name && name.length >= 3 &&
                (name === wanted || name.includes(wanted) || wanted.includes(name)) &&
                item.rank?.confidence >= 0.5 &&
                item.result_type !== "city"
            );
        })
        if(!location){
            return {
                lat: null,
                lng: null
            };
        }

        console.log("Location found:",{
            place,
            address: location.formatted,
            lat: location.lat,
            lng: location.lon
        })
        return {
            lat:location.lat,
            lng: location.lon
        }
    },
    {
        name: "geocoding_tool",
        description: "Get coordinates of tourist places of World",
        schema: z.object({
            place: z.string(),
            destination: z.string()
        }),
    }
)