const LYRIA_MODEL = "lyria-3-clip-preview";
const LYRIA_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${LYRIA_MODEL}:generateContent`;

function buildSoundscapePrompt(headline, particleType) {
  // Map particle types to sonic textures
  const sonicMood = {
    bubbles: "deep oceanic reverb, gentle water textures, slow undulating synthesizer pads, distant harmonic overtones, submerged feeling",
    snow: "crystalline bell tones, soft frozen textures, hushed breathy pads, delicate high-register chimes, cold air ambience",
    stars: "vast cosmic drones, shimmering celestial pads, slow pulsing deep bass, distant metallic resonance, infinite space",
    rain: "warm analog pads, soft rhythmic patter textures, muted distant rumbles, gentle melodic piano drops, cozy interior feeling",
    petals: "warm organic textures, soft wooden resonance, breathy flute-like tones, gentle major-key arpeggios, spring morning",
    dust: "dry ambient textures, distant resonant strings, warm low hum, sparse granular textures, desert wind feeling",
    fireflies: "warm glowing synthesizer pads, soft twinkling bell harmonics, gentle nocturnal textures, slow breathing bass, summer night",
  };

  const mood = sonicMood[particleType] || sonicMood.fireflies;

  return `A 30-second ambient soundscape for a dreamlike art scene about: "${headline}".

SONIC PALETTE: ${mood}

REQUIREMENTS:
- Instrumental only, absolutely no vocals or singing
- Extremely gentle atmospheric ambient music, not a song
- Slow meditative tempo around 55 BPM, or free-floating with no rigid beat
- Rich texture and spatial depth with reverb, stereo movement, layered pads
- Must loop seamlessly: start and end with the same gentle pad/drone
- No drums, no sharp percussive hits, no sudden loud moments
- Consistently soft and enveloping throughout

[0:00-0:05] Fade in from near-silence with a single warm pad tone
[0:05-0:25] Slowly layer 2-3 gentle harmonic elements, a distant melodic fragment, subtle textural movement
[0:25-0:30] Thin back to the opening pad tone for seamless loop`;
}

async function generateSoundscape(apiKey, headline, particleType) {
  const prompt = buildSoundscapePrompt(headline, particleType);

  const res = await fetch(`${LYRIA_ENDPOINT}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ["AUDIO", "TEXT"],
      },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Lyria API error (${res.status}): ${err}`);
  }

  const data = await res.json();

  // Check for content filtering
  if (data.promptFeedback?.blockReason) {
    throw new Error(`Lyria blocked: ${data.promptFeedback.blockReason}`);
  }

  const parts = data.candidates?.[0]?.content?.parts || [];

  for (const part of parts) {
    if (part.inlineData) {
      const buffer = Buffer.from(part.inlineData.data, "base64");
      return {
        audioBuffer: buffer,
        mimeType: part.inlineData.mimeType || "audio/mpeg",
      };
    }
  }

  throw new Error("No audio returned from Lyria");
}

module.exports = { generateSoundscape };
