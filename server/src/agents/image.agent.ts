import { redis } from "../config/redis.js";
import { BudgetData } from "../schemas/budget.schema.js";
import { ImageData, imageResultSchema } from "../schemas/image.schema.js";
import { TripInput } from "../schemas/trip.schema.js";
import { imageTool } from "../tools/tavily.tool.js";

const MAX_IMAGES = 5;

const normalize = (value: string): string =>
  value
    .normalize("NFKC")
    .toLocaleLowerCase()
    .trim()
    .replace(/[\u2010-\u2015-]/g, "-")
    .replace(/\s+/g, "-");

const blockedDomains: string[] = [
  "instagram.com",
  "cdninstagram.com",
  "facebook.com",
  "fbcdn.net",
  "fbsbx.com",
  "pinterest.com",
  "pinimg.com",
  "istockphoto.com",
  "shutterstock.com",
  "gettyimages.com",
  "alamy.com",
  "dreamstime.com",
  "depositphotos.com",
  "tiktok.com",
  "youtube.com",
  "ytimg.com",
];

const isValidImage = (value: unknown): value is string => {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !blockedDomains.some(
        (domain) =>
          url.hostname === domain || url.hostname.endsWith(`.${domain}`),
      ) &&
      !/crawler|tracking|pixel|placeholder/i.test(url.pathname)
    );
  } catch {
    return false;
  }
};

const NON_TOURIST_REGEX =
  /\b(hotels?|guest\s*houses?|hostels?|home\s*stays?|restaurants?|cafes?|shacks?|eater(?:y|ies)|airports?|flights?|taxis?|breakfast|lunch|dinner|check[\s-]*(?:in|out)|railway\s*stations?|bus\s*stands?|lobb(?:y|ies)|receptions?)\b/i;

const isTouristPlace = (place: string): boolean => {
  const trimmed = place.trim();
  return Boolean(trimmed) && !NON_TOURIST_REGEX.test(trimmed);
};

const HIGH_PRIORITY_KEYWORDS = [
  "beach",
  "fort",
  "waterfall",
  "temple",
  "church",
  "cathedral",
  "basilica",
  "museum",
  "sanctuary",
  "palace",
  "lake",
  "mountain",
  "monument",
  "national park",
  "market",
  "garden",
  "viewpoint",
  "cave",
  "island",
  "zoo",
  "wildlife",
];

const priorityRegex = new RegExp(
  `\\b(${HIGH_PRIORITY_KEYWORDS.join("|")})(es|s)?\\b`,
  "i",
);

const priority = (place: string): number =>
  priorityRegex.test(normalize(place).replace(/-/g, " ")) ? 2 : 1;

const getImage = async (
  place: string,
  destination: string,
): Promise<string | null> => {
  const key = `image:${normalize(destination)}:${normalize(place)}`;
  const cache = await redis.get(key).catch(() => null);

  if (isValidImage(cache)) {
    console.log("Image cache hit:", place);
    return cache;
  }

  try {
    console.log("Searching image:", place);
    const response = await imageTool.invoke({
      query:
        place.toLowerCase() === destination.toLowerCase()
          ? `${destination} tourist photography`
          : `${place}, ${destination} tourist photography`,
    });

    const imageUrl =
      (response.images ?? [])
        .map((image: { url: string } | string) =>
          typeof image === "string" ? image : image.url,
        )
        .find(isValidImage) ?? null;

    if (imageUrl) {
      await redis
        .set(key, imageUrl, "EX", 86400)
        .catch(() => console.warn("Image cache unavailable"));
    }

    return imageUrl;
  } catch (error) {
    console.error("Image search failed", place, error);
    return null;
  }
};

export const imageAgent = async (
  input: TripInput,
  budgetData: BudgetData,
): Promise<ImageData> => {
  console.log("Generating trip images");

  let coverImage = await getImage(input.destination, input.destination);

  const dailyPlaces = budgetData.itinerary.map((day) =>
    day.activities
      .map((activity) => activity.placeName)
      .filter(
        (place) =>
          isTouristPlace(place) &&
          normalize(place) !== normalize(input.destination),
      )
      .sort((a, b) => priority(b) - priority(a)),
  );

  const selected = new Map<string, string>();

  // 1st pass: pick top priority tourist place per day
  for (const places of dailyPlaces) {
    if (selected.size >= MAX_IMAGES) break;
    const place = places.find((item) => !selected.has(normalize(item)));
    if (place) selected.set(normalize(place), place);
  }

  // 2nd pass: fill remaining slots up to MAX_IMAGES
  for (const place of dailyPlaces.flat()) {
    if (selected.size >= MAX_IMAGES) break;
    const normalized = normalize(place);
    if (!selected.has(normalized)) {
      selected.set(normalized, place);
    }
  }

  const images = new Map<string, string>();
  const entries = [...selected];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(3, entries.length) }, async () => {
      while (next < entries.length) {
        const [key, place] = entries[next++];
        const image = await getImage(place, input.destination);
        if (image) images.set(key, image);
      }
    }),
  );

  const finalCoverImage = coverImage ?? images.values().next().value ?? "";

  const itinerary = budgetData.itinerary.map((day) => ({
    ...day,
    activities: day.activities.map((activity) => ({
      ...activity,
      imageUrl: images.get(normalize(activity.placeName)) || finalCoverImage,
    })),
  }));

  console.log("Trip images generated successfully");

  return imageResultSchema.parse({
    ...budgetData,
    coverImage: finalCoverImage,
    itinerary,
  });
};
