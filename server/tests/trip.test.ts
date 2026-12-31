import assert from "node:assert/strict";
import { after, mock, test } from "node:test";

const zeroExpenses = {
  transportation: 0,
  accommodation: 0,
  food: 0,
  activities: 0,
  shopping: 0,
  miscellaneous: 0,
};

mock.module("../src/config/llm.js", {
  exports: {
    default: {
      pipe: () => ({
        invoke: async () => ({
          dailyCosts: [
            { day: 1, otherExpenses: zeroExpenses, activityCosts: [{ activityNumber: 1, expenses: zeroExpenses }] },
          ],
        }),
      }),
      withStructuredOutput: (schema: { shape: Record<string, unknown> }) => ({
        invoke: async () =>
          "summary" in schema.shape
            ? {
                summary: "Rome",
                highlights: ["Colosseum"],
                attraction: ["Colosseum"],
                stays: ["Hotel"],
                food: ["Pasta"],
                transport: ["Walk"],
                tips: ["Book ahead"],
              }
            : {
                title: "Rome trip",
                itinerary: [
                  {
                    title: "Rome",
                    transport: "Walk",
                    activities: [
                      { time: "10:00 AM", placeName: "Colosseum", description: "Arena tour", duration: "2h" },
                    ],
                  },
                ],
              },
      }),
    },
  },
});

mock.module("../src/config/redis.js", {
  exports: {
    redis: {
      get: async () => null,
      set: async () => "OK",
      del: async () => 1,
    },
  },
});

mock.module("../src/tools/tavily.tool.js", {
  exports: {
    searchTool: {
      invoke: async () => ({
        results: [{ title: "Rome guide", url: "https://example.com/rome", content: "Colosseum info" }],
      }),
    },
    imageTool: {
      invoke: async () => ({ images: [{ url: "https://example.com/cover.jpg" }] }),
    },
  },
});

const realFetch = globalThis.fetch;
const requestedUrls: string[] = [];

mock.method(globalThis, "fetch", async (url: string | URL) => {
  const href = url.toString();
  requestedUrls.push(href);
  return new Response(
    JSON.stringify({
      results: [
        {
          name: "Colosseum",
          lat: 41.8902,
          lon: 12.4922,
          country_code: "it",
          rank: { confidence: 0.9 },
          result_type: "poi",
        },
      ],
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
});

after(() => {
  globalThis.fetch = realFetch;
});

test("trip graph finishes with budget, cover image, and world coordinates", async () => {
  const { tripGraph } = await import("../src/graph/trip.graph.js");
  const result = await tripGraph.invoke({
    input: {
      origin: "Italy",
      destination: "Rome",
      startDate: "2026-12-31",
      endDate: "2026-12-31",
      travelers: 2,
      budget: 1500,
      style: "Comfortable",
      interests: ["History"],
    },
  });

  assert.equal(result.budget?.estimated, 0);
  assert.equal(result.budget?.budgetBreakdown.length, 6);
  assert.equal(result.images?.coverImage, "https://example.com/cover.jpg");
  assert.equal(result.map?.budgetBreakdown.length, 6);
  assert.equal(result.map?.coverImage, "https://example.com/cover.jpg");
  assert.equal(result.map?.itinerary[0].activities[0].lat, 41.8902);
  assert.equal(result.map?.itinerary[0].activities[0].lng, 12.4922);
  assert.ok(!requestedUrls.some((u) => u.includes("countrycode:in")));
});
