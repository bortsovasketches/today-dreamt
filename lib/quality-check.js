const GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

// Ask Gemini to evaluate the generated scene against the headline
// Returns { pass: boolean, reason: string }
async function checkQuality(apiKey, imageBase64, mimeType, headline, source) {
  const res = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{
        parts: [
          {
            text: `You are a quality reviewer for a daily art project called "Today, Dreamt." Each day, one positive science/tech headline is turned into a folk-art collage illustration.

Evaluate this image against the headline below. Answer THREE questions:

1. NEWS QUALITY: Is this headline genuinely GOOD NEWS (a breakthrough, discovery, achievement, hopeful development)? Or is it negative, political, or mundane?
2. FRESHNESS: Does the headline sound like recent science/tech news (not evergreen filler)?
3. IMAGE CONNECTION: Does the illustration have some poetic or symbolic connection to the headline's themes — even if abstract? (It should NOT be literal, but it should evoke the right mood/subject area.)

Headline: "${headline}"
Source: ${source}

Reply in this EXACT format (no other text):
PASS or FAIL
Reason: one sentence explaining why

Rules for your judgment:
- PASS if all three criteria are met (good news, feels fresh, image connects)
- FAIL if the news is negative, boring, or political
- FAIL if the image has no discernible connection to the headline's themes
- Be GENEROUS with the image connection — abstract/poetic links count. Only fail if the image is completely unrelated.`
          },
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            }
          }
        ]
      }],
    }),
  });

  if (!res.ok) {
    console.error("Quality check API failed, defaulting to PASS");
    return { pass: true, reason: "Quality check unavailable — defaulting to pass" };
  }

  const data = await res.json();
  const text = (data.candidates?.[0]?.content?.parts?.[0]?.text || "").trim();
  const lines = text.split("\n").map(l => l.trim()).filter(Boolean);

  const verdict = (lines[0] || "").toUpperCase();
  const reason = (lines[1] || "").replace(/^Reason:\s*/i, "");

  return {
    pass: verdict.startsWith("PASS"),
    reason: reason || text,
  };
}

module.exports = { checkQuality };
