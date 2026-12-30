const { z } = require('zod');
const { pool } = require('../config/db');
const { asyncHandler } = require('../utils/errors');
const { findMatchingRecyclers } = require('../services/matchingService');

const chatSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty').max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      })
    )
    .max(12)
    .optional()
    .default([]),
});

const CATEGORY_KEYWORDS = [
  {
    slug: 'mobile-phones',
    keywords: ['phone', 'smartphone', 'iphone', 'android', 'mobile', 'tablet', 'ipad', 'pixel', 'oneplus'],
    tip: 'Back up and factory-reset your device, and remove any SIM/SD cards before pickup.',
  },
  {
    slug: 'computers-and-laptops',
    keywords: ['laptop', 'computer', 'pc', 'desktop', 'macbook', 'thinkpad', 'cpu', 'motherboard', 'ram', 'monitor'],
    tip: 'Wipe personal drives if possible. Intact laptops may qualify for refurbishment under Reusable weight.',
  },
  {
    slug: 'batteries',
    keywords: ['battery', 'batteries', 'lithium', 'li-ion', 'ups', 'power bank', 'powerbank', 'swollen', 'cell'],
    tip: 'High-hazard stream: never puncture or compress swollen batteries. Keep terminals taped and isolated.',
  },
  {
    slug: 'chargers-and-accessories',
    keywords: ['charger', 'cable', 'adapter', 'usb', 'keyboard', 'mouse', 'router', 'headphone', 'earphone', 'dock'],
    tip: 'Bundle cables and adapters together so collectors can weigh and sort them cleanly.',
  },
  {
    slug: 'televisions',
    keywords: ['tv', 'television', 'oled', 'lcd', 'led', 'crt', 'plasma', 'display'],
    tip: 'Keep display panels upright and avoid cracking glass during handling.',
  },
  {
    slug: 'printers',
    keywords: ['printer', 'scanner', 'inkjet', 'laserjet', 'toner', 'multifunction'],
    tip: 'Remove loose ink/toner cartridges and bag them separately to prevent leaks.',
  },
  {
    slug: 'other-electronics',
    keywords: ['pcb', 'circuit', 'board', 'console', 'playstation', 'xbox', 'appliance', 'audio', 'speaker'],
    tip: 'Miscellaneous electronics and circuit boards are sorted for copper, gold, and alloy recovery.',
  },
];

function buildLocalResponse(message, categories, recyclers) {
  const lower = message.toLowerCase();
  const actions = [];

  // 1. Check for city or pincode recycler lookup
  const pincodeMatch = message.match(/\b\d{6}\b/);
  const knownCities = [...new Set(recyclers.map((r) => r.city?.toLowerCase()).filter(Boolean))];
  const matchedCity = knownCities.find((c) => lower.includes(c));

  if (pincodeMatch || matchedCity || lower.includes('recycler') || lower.includes('nearby') || lower.includes('partner')) {
    const filtered = recyclers.filter((r) => {
      if (pincodeMatch && r.pincode === pincodeMatch[0]) return true;
      if (matchedCity && r.city?.toLowerCase() === matchedCity) return true;
      return !pincodeMatch && !matchedCity;
    });

    if (filtered.length > 0) {
      const top = filtered.slice(0, 3);
      const listText = top
        .map(
          (r) =>
            `• **${r.organization_name}** (${r.city} - ${r.pincode}, ${r.service_radius_km} km radius)`
        )
        .join('\n');

      actions.push({ label: 'Open Recycler Finder', path: '/user/recyclers' });
      return {
        reply: `Here are administrator-approved recyclers${matchedCity ? ` in ${matchedCity}` : ''}${pincodeMatch ? ` near ${pincodeMatch[0]}` : ''}:\n\n${listText}\n\nYou can inspect their coverage on the interactive map or select one during pickup submission.`,
        actions,
      };
    }
  }

  // 2. Check for device / category classification
  for (const rule of CATEGORY_KEYWORDS) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      const cat = categories.find((c) => c.slug === rule.slug);
      if (cat) {
        actions.push({
          label: `Recycle ${cat.name}`,
          path: `/user/submit?categoryId=${cat.id}`,
        });
        return {
          reply: `That belongs to **${cat.name}** (Hazard Level: **${cat.hazard_level}**, Reward Rate: **${cat.points_per_kg} pts/kg**).\n\n**Safety & Prep Tip:** ${rule.tip}`,
          actions,
        };
      }
    }
  }

  // 3. Points / rewards / workflow / tracking questions
  if (lower.includes('point') || lower.includes('reward')) {
    return {
      reply:
        'EcoCycle awards **Green Reward Points** automatically once an approved recycler verifies your received e-waste weight and completes the collection (`received_weight_kg × category points/kg`).',
      actions: [{ label: 'View Collection History', path: '/user/history' }],
    };
  }

  if (lower.includes('track') || lower.includes('status') || lower.includes('workflow') || lower.includes('how')) {
    return {
      reply:
        'Every request follows a 7-stage verified lifecycle:\n**SUBMITTED → ASSIGNED → ACCEPTED → SCHEDULED → COLLECTED → PROCESSING → COMPLETED**.\n\nOnce a recycler proposes a pickup slot, you can confirm it directly from **My Requests**.',
      actions: [{ label: 'Go to My Requests', path: '/user/requests' }],
    };
  }

  // Default helpful greeting / capabilities
  actions.push({ label: 'Submit E-Waste', path: '/user/submit' });
  actions.push({ label: 'Find Recyclers', path: '/user/recyclers' });
  return {
    reply:
      'I am the **EcoCycle AI Assistant**. Tell me what electronic device you want to recycle (e.g. *"broken Dell laptop"*, *"swollen power bank"*, *"old iPhone"*), or ask for approved recyclers in your city (e.g. *"recyclers in Bengaluru"*).',
    actions,
  };
}

const chatWithAgent = asyncHandler(async (req, res) => {
  const { message, history } = req.body;

  const [categories] = await pool.query(
    'SELECT id, name, slug, hazard_level, points_per_kg FROM categories WHERE is_active = TRUE ORDER BY id ASC'
  );
  const recyclers = await findMatchingRecyclers({});

  // Use live Gemini API when GEMINI_API_KEY is configured; otherwise use grounded local assistant
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      const systemContext = [
        'You are EcoCycle AI, a helpful assistant for the EcoCycle E-Waste Collection and Recycling Coordination Platform.',
        'Keep responses concise (under 110 words), practical, and grounded strictly in the provided categories and approved recyclers.',
        `Active categories: ${categories.map((c) => `${c.name} (id:${c.id}, hazard:${c.hazard_level}, ${c.points_per_kg} pts/kg)`).join('; ')}`,
        `Approved recyclers: ${recyclers.map((r) => `${r.organization_name} in ${r.city} (${r.pincode})`).join('; ')}`,
      ].join('\n');

      const contents = [
        ...history.map((h) => ({
          role: h.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: h.content }],
        })),
        { role: 'user', parts: [{ text: message }] },
      ];

      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemContext }] },
            contents,
          }),
        }
      );

      if (geminiRes.ok) {
        const geminiJson = await geminiRes.json();
        const text = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const localFallback = buildLocalResponse(message, categories, recyclers);
          return res.json({
            success: true,
            mode: 'gemini',
            reply: text,
            actions: localFallback.actions,
          });
        }
      }
    } catch {
      // Fall through cleanly to grounded local assistant
    }
  }

  const local = buildLocalResponse(message, categories, recyclers);
  res.json({
    success: true,
    mode: 'ecocycle-assistant',
    reply: local.reply,
    actions: local.actions,
  });
});

module.exports = {
  chatSchema,
  chatWithAgent,
};
