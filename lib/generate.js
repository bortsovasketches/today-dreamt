const fs = require("fs");
const path = require("path");

const GEMINI_MODEL = "gemini-3.1-flash-image-preview";
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

function buildSurrealPrompt(headline, summary) {
  return `You are a celebrated editorial illustrator creating a piece for a premium science magazine. You work in mixed-media collage — hand-cut paper, gouache, ink, found materials — but your work is SOPHISTICATED, striking, and conceptually rich. Not cute. Not childish. Think Charley Harper meets Tadao Ando meets National Geographic editorial art.

The headline: "${headline}"
${summary ? `Context: "${summary.slice(0, 200)}"` : ""}

IMPORTANT — THEMATIC CONNECTION: Every element you draw must relate to the SUBJECT of this headline. Study the headline carefully. If it's about space, draw rockets, planets, stars, astronauts, orbits. If it's about the ocean, draw submersibles, deep-sea creatures, currents. If it's about medicine, draw cells, molecules, the human body. The imagery should make someone GUESS what the story is about. No random villages, horses, or generic landscapes — every element must serve the theme.

Create a 2x2 grid illustration in this SPECIFIC ART STYLE:

STYLE RULES (apply to ALL 4 cells):
- Mixed-media collage: hand-cut paper shapes with visible edges, layered gouache washes, ink line work, occasional found-paper textures (maps, graph paper, aged documents). Tactile and handmade but PRECISE.
- Sophisticated color: a vibrant but CURATED palette. 3-4 dominant hues chosen to match the headline's mood — deep midnight blue and gold for space, vivid teals and coral for ocean, electric greens and violet for biology. Rich, saturated, but HARMONIOUS — not a children's rainbow. Think high-end poster design.
- Elegant geometry: clean shapes, confident compositions. Bold graphic silhouettes with fine interior detail. Inspired by mid-century modern illustration — Charley Harper, Mary Blair at her most architectural, Ryo Takemasa.
- Subtle texture: visible paper grain, soft gouache edges, fine ink hatching. NOT waxy crayons or clumsy crayon marks. Think risograph prints, letterpress, screen-printing.
- Flat but DYNAMIC composition: no 3D perspective, but strong use of scale contrast, overlapping planes, and diagonal energy.
- Dreamlike atmosphere: one or two surreal touches (impossible scale, floating objects, a sky that becomes an ocean) but grounded in the headline's real-world subject matter.

THE IMAGE MUST CONTAIN ZERO TEXT. No words, no letters, no labels, no titles, no captions, no watermarks. Not even cell names. PURE ARTWORK ONLY in every pixel.

Three of the four cells (top-right, bottom-left, bottom-right) MUST have a FLAT SOLID #00FF00 green background — a chroma-key green screen. The green must be completely uniform with no variation. Do NOT use dark blue, navy, or black. Only pure #00FF00. Do NOT use bright green, lime green, or chartreuse in the artwork itself — reserve it exclusively for the chroma-key.

This will be animated as a layered parallax scene — a living collage. Leave room for it to breathe.

The 4 cells contain only artwork — no labels, no titles, no words:

Cell at row 0, column 0: A wide, spacious atmospheric backdrop that sets the mood. Relatively simple — large shapes, broad washes of color, maybe one or two big elements (a huge moon, rolling hills, an aurora). NOT crowded. Rich layered textures, torn-paper edges. This is the ONLY cell without a green background — paint a full scenic backdrop here.

Cell at row 0, column 1: Gentle atmospheric elements floating on flat #00FF00 green. Light and airy — wisps of cloud, scattered stars, floating dust motes, gentle swirls, drifting elements that relate to the headline theme. Just 3-5 loosely spaced elements with lots of green space between them. NOT dense or busy.

Cell at row 1, column 0: A solid continuous ground-level landscape strip on flat #00FF00 green. Like a horizon silhouette — rooftops, tree line, rolling hills, dunes, waves. The landscape fills the BOTTOM of the cell and the green fills the TOP. Must be solid, opaque, and connected across the full width. Seamlessly repeating left-to-right. Detailed collage work but simple readable silhouette.

Cell at row 1, column 1: Exactly ONE single figure/creature/object alone on flat #00FF00 green. The star of the scene — charming, iconic, memorable. Could be an animal, robot, spacecraft, flower — anything poetically connected to the headline. Nothing else in the cell. Centered with generous green margin on all sides. Rich interior collage detail.

REMEMBER: The image must contain ABSOLUTELY NO TEXT of any kind. No labels on cells. No words anywhere. Only artwork.`;
}

function guessParticleType(headline) {
  const h = headline.toLowerCase();
  if (h.includes("ocean") || h.includes("water") || h.includes("marine") || h.includes("sea")) return "bubbles";
  if (h.includes("snow") || h.includes("ice") || h.includes("arctic") || h.includes("cold")) return "snow";
  if (h.includes("space") || h.includes("moon") || h.includes("mars") || h.includes("star") || h.includes("rocket") || h.includes("nasa") || h.includes("orbit")) return "stars";
  if (h.includes("rain") || h.includes("storm") || h.includes("hurricane") || h.includes("flood")) return "rain";
  if (h.includes("flower") || h.includes("plant") || h.includes("garden") || h.includes("pollen")) return "petals";
  if (h.includes("desert") || h.includes("sand") || h.includes("dust") || h.includes("wind")) return "dust";
  // Fireflies are the most dreamlike/surreal default
  return "fireflies";
}

async function generateScene(apiKey, headline, summary) {
  const prompt = buildSurrealPrompt(headline, summary);

  const res = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ["TEXT", "IMAGE"],
      },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${err}`);
  }

  const data = await res.json();
  const parts = data.candidates?.[0]?.content?.parts || [];

  for (const part of parts) {
    if (part.inlineData) {
      // Return raw image buffer as PNG
      const buffer = Buffer.from(part.inlineData.data, "base64");
      return {
        imageBuffer: buffer,
        mimeType: part.inlineData.mimeType,
        particleType: guessParticleType(headline),
      };
    }
  }

  throw new Error("No image returned from Gemini");
}

module.exports = { generateScene };
