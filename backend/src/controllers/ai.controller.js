
const mongoose = require("mongoose");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const redis = require("../config/redis");
const Trip = require("../models/Trip");
const Member = require("../models/Member");
const axios = require("axios");

const {
  validateReceiptData,
  validateCompatibilityData,
  validateItineraryData,
  validateItineraryDayData,
} = require("../validations/ai.validator");

function tally(values) {
  const counts = new Map();
  values.filter(Boolean).forEach((v) => {
    const key = String(v).trim().toLowerCase();
    if (!key) return;
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  return [...counts.entries()]
    .map(([label, count]) => (count > 1 ? `${label} x${count}` : label))
    .join(", ");
}

function buildGroupProfileSummary(members = []) {
  const valid = members.filter(Boolean);
  if (!valid.length) return "No member profile details available yet.";

  const parts = [];
  const food = tally(valid.map((m) => m.compatibility?.foodPreference));
  const sleep = tally(valid.map((m) => m.compatibility?.sleepSchedule));
  const mornings = tally(valid.map((m) => m.compatibility?.morningStyle));
  const pace = tally(valid.map((m) => m.compatibility?.travelPace));
  const social = tally(valid.map((m) => m.compatibility?.socialEnergy));
  const activities = tally(valid.map((m) => m.compatibility?.activityPreference));
  const vibes = tally(valid.map((m) => m.preferences?.vibe));
  const boundaries = valid
    .map((m) => m.travelProfile?.boundaries?.trim())
    .filter(Boolean)
    .slice(0, 4);

  if (food) parts.push(`food preferences: ${food}`);
  if (sleep) parts.push(`sleep schedule: ${sleep}`);
  if (mornings) parts.push(`mornings: ${mornings}`);
  if (pace) parts.push(`pace: ${pace}`);
  if (social) parts.push(`social energy: ${social}`);
  if (activities) parts.push(`interests: ${activities}`);
  if (vibes) parts.push(`preferred vibes: ${vibes}`);
  if (boundaries.length) parts.push(`comfort notes: ${boundaries.join(" | ")}`);

  return parts.length
    ? `${valid.length} traveler(s) — ${parts.join("; ")}`
    : `${valid.length} traveler(s) with general flexible preferences.`;
}

const ALLOWED_RECEIPT_HOSTS = new Set(["res.cloudinary.com"]);

function assertTrustedReceiptUrl(receiptImage) {
  let parsedUrl;
  try {
    parsedUrl = new URL(receiptImage);
  } catch {
    const urlError = new Error("Receipt image must be a valid HTTPS Cloudinary URL");
    urlError.status = 400;
    urlError.code = "INVALID_RECEIPT_URL";
    throw urlError;
  }

  if (
    parsedUrl.protocol !== "https:" ||
    !ALLOWED_RECEIPT_HOSTS.has(parsedUrl.hostname)
  ) {
    const urlError = new Error("Receipt image must be a valid HTTPS Cloudinary URL");
    urlError.status = 400;
    urlError.code = "INVALID_RECEIPT_URL";
    throw urlError;
  }

  return parsedUrl.toString();
}



const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

function parseGeminiJson(text) {
  const cleanText = text
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  try {
    return JSON.parse(cleanText);
  } catch {
    const parseError = new Error("AI returned invalid JSON");
    parseError.status = 502;
    parseError.code = "AI_OUTPUT_INVALID";

    throw parseError;
  }
}

function getGeminiModel(temperature) {
  return genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL,
    generationConfig: {
      temperature,
      responseMimeType: "application/json",
    },
  });
}


//Using Gemini api at all
async function extractReceiptDataFromUrl(receiptImage) {
  const safeUrl = assertTrustedReceiptUrl(receiptImage);

  // Cloudinary gives us a URL. Gemini needs the image bytes as base64.
  const imageResponse = await axios.get(safeUrl, {
    responseType: "arraybuffer",
    timeout: 10000,
    maxContentLength: 5 * 1024 * 1024,
    maxRedirects: 2,
  });
  const imagetype = imageResponse.headers["content-type"] || "image/jpeg";
  const base64Image = Buffer.from(imageResponse.data).toString("base64");
  const model = getGeminiModel(0.2);

  const result = await model.generateContent([
    {
      inlineData: {
        data: base64Image,
        mimeType: imagetype,
      },
    },
    {
      text: `
Extract expense details from this receipt.

Return ONLY valid JSON in this exact format:

{
  "description": "",
  "amount": 0,
  "category": "Flights | Food | Hotel | Misc",
  "date": "",
  "confidence": "low | medium | high"
}
      `,
    },
  ]);

  const content = result.response.text();

  if (!content) {
    throw new Error("AI did not return any response");
  }

const parsedData = parseGeminiJson(content);

return validateReceiptData(parsedData);
}

function buildCompatibilityPrompt(trip, traveler) {
  return `
You are TripSync's group travel compatibility reviewer.
Compare this traveler profile with the trip plan and return a simple admin-friendly score.

Trip:
${JSON.stringify({
    title: trip.title,
    destination: trip.destination,
    description: trip.description,
    category: trip.category,
    budget: trip.budget,
    filters: trip.filters,
  })}

Traveler:
${JSON.stringify({
    name: traveler.name,
    bio: traveler.bio,
    preferences: traveler.preferences,
    travelProfile: traveler.travelProfile,
    compatibility: traveler.compatibility,
  })}

Return ONLY valid JSON in this exact shape:
{
  "score": 0,
  "label": "low | medium | high",
  "reason": ""
}

Rules:
- score must be 0 to 100
- reason must be one short sentence
`;
}

async function getAiCompatibilityScore(trip, traveler) {
  if (!process.env.GEMINI_API_KEY || !traveler) {
    return null;
  }

  // A low temperature keeps scoring more stable and less creative.
  const model = getGeminiModel(0.2);

  const result = await model.generateContent(
    buildCompatibilityPrompt(trip, traveler)
  );
  const content = result.response.text();

  if (!content) {
    return null;
  }

 const score = validateCompatibilityData(
  parseGeminiJson(content)
);

return score;
}

const generateTripPlan = async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Gemini API key is not configured",
      });
    }

    const { tripId, destination, days, budget, style } = req.body;
    if (!mongoose.Types.ObjectId.isValid(tripId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid trip id",
      });
    }

    const trip = await Trip.findById(tripId).populate(
      "currentMembers",
      "preferences travelProfile compatibility"
    );

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    if (trip.admin.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Only the trip admin can generate or update itinerary",
      });
    }

    const groupSummary = buildGroupProfileSummary(trip.currentMembers);
    const model = getGeminiModel(0.7);

    const prompt = `
You are TripSync's travel itinerary planner.
Generate a practical, safe, budget-aware ${days}-day trip plan tailored specifically to this group.

Destination: ${destination}
Budget: INR ${budget}
Traveler style: ${style}
Group profile summary: ${groupSummary}

Make sure food suggestions, start times, and pacing actually match the group profile above.

Return only valid JSON in this exact shape:
{
  "tripName": "",
  "estimatedBudget": "",
  "bestTimeToVisit": "",
  "tips": [],
  "days": [
    {
      "day": 1,
      "title": "",
      "activities": [],
      "foodSuggestions": [],
      "estimatedDailyBudget": ""
    }
  ]
}
    `;

    const result = await model.generateContent(prompt);
    const content = result.response.text();

    if (!content) {
      return res.status(502).json({
        success: false,
        message: "AI did not return a trip plan",
      });
    }

  const tripPlan = validateItineraryData(
  parseGeminiJson(content)
);

    trip.aiItinerary = {
      plan: tripPlan,
      style,
      generatedBy: req.user.id,
      generatedAt: new Date(),
    };
    await trip.save();
    try {
      await redis.del(`trip:${tripId}`);
    } catch (cacheError) {
      console.warn("Redis cache delete failed after AI plan save:", cacheError?.message || cacheError);
    }

    res.status(200).json({
      success: true,
      tripPlan,
      aiItinerary: trip.aiItinerary,
    });
  } catch (error) {
    console.error("AI TRIP ERROR:", error?.message || error);

    if (error.code === "AI_OUTPUT_INVALID") {
      return res.status(502).json({
        success: false,
        message: "AI returned an invalid itinerary format. Please try again.",
      });
    }

    if (error.status === 400) {
      return res.status(400).json({
        success: false,
        message: "Invalid trip plan request or AI configuration.",
      });
    }

    if (error.status === 429) {
      return res.status(429).json({
        success: false,
        message: "Gemini quota is exhausted. Please try again later.",
      });
    }

    res.status(500).json({
      success: false,
      message: "AI service is temporarily unavailable.",
    });
  }
};




const extractReceiptExpense = async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Gemini API key is not configured",
      });
    }

    const { tripId } = req.params;
    const { receiptImage } = req.body;

    if (!mongoose.Types.ObjectId.isValid(tripId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid trip id",
      });
    }

    const trip = await Trip.findById(tripId);

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    const isAdmin = trip.admin.toString() === req.user.id;
    const member = await Member.findOne({
      tripId,
      userId: req.user.id,
      status: "accepted",
    });

    if (!isAdmin && !member) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    if (!receiptImage) {
      return res.status(400).json({
        success: false,
        message: "Receipt image URL is required",
      });
    }

    const expenseData = await extractReceiptDataFromUrl(receiptImage);

    return res.status(200).json({
      success: true,
      expenseData,
    });
  } catch (error) {
    console.error("RECEIPT OCR ERROR:", error);

    if (error.code === "INVALID_RECEIPT_URL") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    if (error.status === 400) {
      return res.status(400).json({
        success: false,
        message: "Invalid Gemini API request",
      });
    }

    if (error.status === 429) {
      return res.status(429).json({
        success: false,
        message: "Gemini quota exceeded",
      });
    }

    if (error.code === "AI_OUTPUT_INVALID") {
  return res.status(502).json({
    success: false,
    message: "AI returned an invalid receipt response. Please try again.",
  });
}

    if (error.status === 503) {
      return res.status(503).json({
        success: false,
        message: "Gemini service temporarily overloaded",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to extract receipt data",
    });
  }
};

const regenerateItineraryDay = async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Gemini API key is not configured",
      });
    }

    const { tripId, day, feedback = "" } = req.body;
    const trip = await Trip.findById(tripId).populate(
      "currentMembers",
      "preferences travelProfile compatibility"
    );

    if (!trip) {
      return res.status(404).json({ success: false, message: "Trip not found" });
    }
    if (trip.admin.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Only the trip admin can update this itinerary",
      });
    }

    const currentPlan = trip.aiItinerary?.plan;
    if (!currentPlan?.days?.length) {
      return res.status(400).json({
        success: false,
        message: "Generate a full itinerary first before regenerating a single day",
      });
    }

    const targetIndex = currentPlan.days.findIndex((d) => Number(d.day) === Number(day));
    if (targetIndex === -1) {
      return res.status(404).json({ success: false, message: `Day ${day} not found` });
    }

    const otherDaysSummary = currentPlan.days
      .filter((d) => Number(d.day) !== Number(day))
      .map((d) => `Day ${d.day}: ${d.title}`)
      .join(" | ");
    const groupSummary = buildGroupProfileSummary(trip.currentMembers);
    const model = getGeminiModel(0.7);

    const prompt = `
You are TripSync's travel itinerary planner.
Regenerate ONLY Day ${day} of this existing trip plan without repeating activities from other days.

Destination: ${trip.destination}
Style: ${trip.aiItinerary?.style || trip.category || "peaceful"}
Other days: ${otherDaysSummary || "None"}
Current Day ${day}: ${JSON.stringify(currentPlan.days[targetIndex])}
Group profile summary: ${groupSummary}
User feedback for Day ${day}: ${feedback || "Offer a fresher, more practical version of this day."}

Return ONLY valid JSON for this single day in this exact shape:
{
  "day": ${day},
  "title": "",
  "activities": [],
  "foodSuggestions": [],
  "estimatedDailyBudget": ""
}
    `;

    const result = await model.generateContent(prompt);
    const content = result.response.text();
    if (!content) {
      return res.status(502).json({ success: false, message: "AI did not return a day plan" });
    }

    const updatedDay = validateItineraryDayData(parseGeminiJson(content));
    updatedDay.day = Number(day);

    const nextDays = currentPlan.days.map((item, idx) =>
      idx === targetIndex ? updatedDay : item
    );

    trip.aiItinerary = {
      ...trip.aiItinerary,
      plan: { ...currentPlan, days: nextDays },
      generatedAt: new Date(),
    };
    trip.markModified("aiItinerary");
    await trip.save();

    try {
      await redis.del(`trip:${tripId}`);
    } catch (cacheError) {
      console.warn("Redis cache delete failed:", cacheError?.message || cacheError);
    }

    return res.status(200).json({
      success: true,
      updatedDay,
      aiItinerary: trip.aiItinerary,
    });
  } catch (error) {
    console.error("AI DAY REGEN ERROR:", error?.message || error);
    if (error.code === "AI_OUTPUT_INVALID") {
      return res.status(502).json({
        success: false,
        message: "AI returned an invalid format for this day. Please try again.",
      });
    }
    if (error.status === 429) {
      return res.status(429).json({
        success: false,
        message: "Gemini quota is exhausted. Please try again later.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Could not regenerate this day right now.",
    });
  }
};

const updateItineraryDay = async (req, res) => {
  try {
    const { tripId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(tripId)) {
      return res.status(400).json({ success: false, message: "Invalid trip id" });
    }

    const trip = await Trip.findById(tripId);
    if (!trip) {
      return res.status(404).json({ success: false, message: "Trip not found" });
    }
    if (trip.admin.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Only the trip admin can edit this itinerary",
      });
    }

    const currentPlan = trip.aiItinerary?.plan;
    if (!currentPlan?.days?.length) {
      return res.status(400).json({ success: false, message: "No itinerary found to edit" });
    }

    const { day, title, activities, foodSuggestions, estimatedDailyBudget } = req.body;
    const targetIndex = currentPlan.days.findIndex((d) => Number(d.day) === Number(day));
    if (targetIndex === -1) {
      return res.status(404).json({ success: false, message: `Day ${day} not found` });
    }

    const nextDays = currentPlan.days.map((item, idx) =>
      idx === targetIndex
        ? {
            day: Number(day),
            title,
            activities,
            foodSuggestions,
            estimatedDailyBudget: estimatedDailyBudget || "",
          }
        : item
    );

    trip.aiItinerary = {
      ...trip.aiItinerary,
      plan: { ...currentPlan, days: nextDays },
    };
    trip.markModified("aiItinerary");
    await trip.save();

    try {
      await redis.del(`trip:${tripId}`);
    } catch (cacheError) {
      console.warn("Redis cache delete failed:", cacheError?.message || cacheError);
    }

    return res.status(200).json({
      success: true,
      aiItinerary: trip.aiItinerary,
    });
  } catch (error) {
    console.error("Update itinerary day error:", error?.message || error);
    return res.status(500).json({
      success: false,
      message: "Failed to save itinerary changes",
    });
  }
};

module.exports = {
  generateTripPlan,
  regenerateItineraryDay,
  updateItineraryDay,
  extractReceiptExpense,
  extractReceiptDataFromUrl,
  getAiCompatibilityScore,
  assertTrustedReceiptUrl,
};
