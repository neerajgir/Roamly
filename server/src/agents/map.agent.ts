import { redis } from "../config/redis.js";
import { ImageData } from "../schemas/image.schema.js";
import { mapResultSchema, type MapData } from "../schemas/map.schema.js";
import { TripInput } from "../schemas/trip.schema.js";
import { geocodingTool } from "../tools/geocoding.tool.js";

const emptyCoordinates = {
  lat: null,
  lng: null,
};

const isValidCoordinate = (lat: unknown, lng: unknown) => {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
};
const getCoordinates = async (place: string, destination: string) => {
  const genericActivities =
    /^(check[- ]?in|check[- ]?out|departure|arrival|breakfast|lunch|dinner|rest|free time|local restaurant)\b/i;
  if (genericActivities.test(place.trim())) {
    console.log("Skipping generic activity:", place);
    return emptyCoordinates;
  }
  const key = `geo:world:${place}:${destination}`.toLowerCase().trim();
  try {
    const cached = await redis.get(key);
    if (cached) {
      const coordinates = JSON.parse(cached);
      if (isValidCoordinate(coordinates.lat, coordinates.lng)) {
        console.log("Map cache hit:", place);
        return coordinates;
      }
      await redis.del(key);
    }
    console.log("Searching coordinates:", place);
    const result = await geocodingTool.invoke({
      place,
      destination,
    });

    if (!isValidCoordinate(result.lat, result.lng)) {
      console.log("Invalid or unavailable location: ", place);
      return emptyCoordinates;
    }
    await redis.set(key, JSON.stringify(result), "EX", 604800);
    console.log("Coordinate found: ", {
      place,
      lat: result.lat,
      lng: result.lng,
    });

    return result;
  } catch (error) {
    console.error("location search failed", place, error);
    return emptyCoordinates;
  }
};

const mapWithConcurrency = async <T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> => {
  const results = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await fn(items[index]);
      }
    }),
  );
  return results;
};

export const mapAgent = async (
  input: TripInput,
  imageData: ImageData,
): Promise<MapData> => {
  console.log("Generating map coordinates");
  const keys = new Map<string, string>();
  for (const day of imageData.itinerary) {
    for (const activity of day.activities) {
      const key = `${activity.placeName}:${input.destination}`.toLowerCase().trim();
      if (!keys.has(key)) keys.set(key, activity.placeName);
    }
  }

  const coordinates = new Map<string, { lat: number | null; lng: number | null }>();
  await mapWithConcurrency([...keys], 4, async ([key, place]) => {
    coordinates.set(key, await getCoordinates(place, input.destination));
  });

  const itinerary = imageData.itinerary.map((day) => ({
    ...day,
    activities: day.activities.map((activity) => ({
      ...activity,
      ...coordinates.get(
        `${activity.placeName}:${input.destination}`.toLowerCase().trim(),
      ),
    })),
  }));
  console.log("Map coordinates generated successfully")
  return mapResultSchema.parse({
    ...imageData,
    itinerary,
  })
};
