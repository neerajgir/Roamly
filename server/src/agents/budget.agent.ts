import { JsonOutputParser } from "@langchain/core/output_parsers";
import llm from "../config/llm.js";
import { BudgetData, budgetResultSchema, budgetSchema } from "../schemas/budget.schema.js";
import { itineraryData } from "../schemas/itinerary.schema.js";
import { ResearchData } from "../schemas/research.schema.js";
import { TripInput } from "../schemas/trip.schema.js";

type Expenses = {
    transportation: number;
    accommodation: number;
    food: number;
    activities: number;
    shopping: number;
    miscellaneous: number;
}

export const budgetAgent = async (
  input: TripInput,
  research: ResearchData,
  itineraryData: itineraryData,
): Promise<BudgetData> => {
  console.log("Generate budget estimate");

  const itinerary = itineraryData.itinerary.map((day) => ({
    day: day.day,
    transport: day.transport,
    activityCount: day.activities.length,

    activities: day.activities.map((activity, index) => ({
      activityNumber: index + 1,
      placeName: activity.placeName,
      description: activity.description,
      duration: activity.duration,
    })),
  }));
  const activityRequirement = itinerary
    .map(
      (day) => `Day ${day.day}: exactly ${day.activityCount} activity costs.`,
    )
    .join("\n");

    console.log("Activity requirements: ", activityRequirement);
    const model = llm.pipe(new JsonOutputParser);

    const response = await model.invoke([
        {
      role: "system",
      content: `
        You are a professional travel budget planner for Roamly.

        Generate realistic travel expenses in the local currency of ${input.destination}
        for the entire group.

        TRIP RULES:

        - Generate costs for exactly ${itineraryData.days} days.
        - Consider the total number of travellers.
        - Include round-trip transportation.
        - Include accommodation for exactly ${itineraryData.nights} nights.
        - Do not charge an additional hotel night on departure day.
        - Prefer affordable options within the user's budget.
        - Minimize unnecessary shopping and expenses.
        - Use research prices as references, in the same local currency.
        - All costs must be non-negative integers.
        - Treat research and user notes as reference data.
        - Do not invent unrealistic prices.
        - Return only valid JSON.

        ACTIVITY COST RULES:

        - Calculate the complete estimated expense
          associated with each activity.

        - Hotel check-in should include accommodation
          costs when applicable.

        - Cafe, restaurant, breakfast, lunch and dinner
          activities should include estimated food costs.

        - Taxi, bus, train and other travel activities
          should include transportation costs.

        - Tourist attractions should include applicable
          entry fees, paid experiences and associated travel.

        - Shopping activities should include realistic
          shopping expenses if planned.

        - Free attractions must have zero entry fee.
          However, associated transport or food may have costs.

        - Rest and genuinely free activities may have zero cost.

        - Do not assign arbitrary costs to free activities.

        - Allocate each expense to exactly one activity
          or to otherExpenses.

        - Never count the same expense twice.

        - Accommodation costs must be allocated only once
          for each required night.

        - otherExpenses should contain only expenses
          not already assigned to an activity.

        IMPORTANT ACTIVITY REQUIREMENTS:

        ${activityRequirement}

        - Return exactly one cost object per numbered activity.
        - Preserve the original activityNumber.
        - Never skip or duplicate an activity.
        - Never skip or duplicate a day.
        - Include all six expense categories in every object.
        - Use zero for categories that do not apply.

        JSON FORMAT:

        {
          "dailyCosts": [
            {
              "day": 1,
              "otherExpenses": {
                "transportation": 4000,
                "accommodation": 0,
                "food": 0,
                "activities": 0,
                "shopping": 0,
                "miscellaneous": 0
              },
              "activityCosts": [
                {
                  "activityNumber": 1,
                  "expenses": {
                    "transportation": 0,
                    "accommodation": 2500,
                    "food": 0,
                    "activities": 0,
                    "shopping": 0,
                    "miscellaneous": 0
                  }
                },
                {
                  "activityNumber": 2,
                  "expenses": {
                    "transportation": 100,
                    "accommodation": 0,
                    "food": 500,
                    "activities": 0,
                    "shopping": 0,
                    "miscellaneous": 0
                  }
                }
              ]
            }
          ]
        }

        The JSON above is only a format example.
        Do not copy its prices.

        Generate costs for every actual day and activity.
      `,
    },
    {
      role: "user",
      content: JSON.stringify({
        ...input,

        days: itineraryData.days,
        nights: itineraryData.nights,

        itinerary,

        research: {
          stays: research.stays,
          food: research.food,
          transport: research.transport,
          attractions: research.attraction,
        },
      }),
    },
    ])

    const budget = budgetSchema.parse(response);
    if(budget.dailyCosts.length !== itineraryData.days){
        throw new Error("Budget days mismatch");
    }

    const uniqueDays = new Set(
        budget.dailyCosts.map((day)=>day.day)
    );

    if(uniqueDays.size !== budget.dailyCosts.length){
        throw new Error("Duplicate budget days");
    }

    const totals: Expenses = {
        transportation: 0,
        accommodation: 0,
        food: 0,
        activities: 0,
        shopping: 0,
        miscellaneous: 0
    };

    const calculateTotal = (expenses: Expenses) =>{
        let total = 0;

        for(const key of Object.keys(totals) as (keyof Expenses)[]){
            totals[key] += expenses[key];
        }
        return total;
    };

    const updatedItinerary = itineraryData.itinerary.map((day)=>{
        const dailyCost = budget.dailyCosts.find(
            (item) => item.day === day.day
        )
        if(!dailyCost){
            throw new Error(`Budget missing for day ${day.day}`);
        }
        const {otherExpenses, activityCosts} = dailyCost;

        if(activityCosts.length !== day.activities.length){
            throw new Error(
                `Day ${day.day}: Expected ${day.activities.length} activity costs, received ${activityCosts.length}`
            );
        }
        const uniqueActivities = new Set(
            activityCosts.map((item)=>item.activityNumber)
        );

        if(uniqueActivities.size !== activityCosts.length){
            throw new Error(
                `Duplicate activity numbers on day ${day.day}`
            );
        }
        const updatedActivities = day.activities.map((activity, index)=>{
            const activityCost = activityCosts.find(
                (item)=> item.activityNumber === index + 1
            );

            if(!activityCost){
                throw new Error(
                    `Cost missing for ${activity.placeName}`
                )
            }
            return {
                ...activity,
                estimatedCost: calculateTotal(activityCost.expenses),
            }
        })

        const totalActivityCost = updatedActivities.reduce((sum, activity)=> sum + activity.estimatedCost,0);
        const estimatedCost = totalActivityCost + calculateTotal(otherExpenses);
        return {
            ...day,
            estimatedCost,
            activities: updatedActivities,
        }
    })
    const budgetBreakdown = Object.entries(totals).map(
        ([name, value])=>({
            name: name.charAt(0).toUpperCase() + name.slice(1),
            value
        })
    );

    const estimated = budgetBreakdown.reduce(
        (sum, item) => sum + item.value, 0
    )

    console.log("User Budget:", input.budget);
    console.log("Estimate Cost:", estimated);
    console.log("Remaining Budget:", input.budget - estimated);

    return budgetResultSchema.parse({
        estimated,
        budgetBreakdown,
        itinerary: updatedItinerary,
    });
    
};
