/**
 * Чат-бот Ocean Fresh Caviar для Crisp.
 * Cloudflare Worker: принимает вебхук Crisp, отвечает через Claude,
 * собирает заказ и присылает уведомление владельцу.
 *
 * Секреты (wrangler secret put ИМЯ) — в репозиторий не попадают:
 *   ANTHROPIC_API_KEY   ключ Claude
 *   CRISP_API_ID        идентификатор плагина Crisp
 *   CRISP_API_KEY       ключ плагина Crisp
 *   CRISP_WEBSITE_ID    идентификатор сайта в Crisp
 *   SMS_URL, SMS_KEY    (необязательно) свой сервер SMS для уведомлений
 *   OWNER_PHONE         (необязательно) телефон для уведомлений
 *   MODEL               (необязательно) модель, по умолчанию claude-opus-5
 */

/* каталог вшит при сборке — node tools/build-worker-bundle.js */
const catalog = {
  "updated": "2026-12-17",
  "season": {
    "show": true,
    "harvestEnds": "2026-10-20"
  },
  "contacts": {
    "phone": "+1 (617) 372-4119",
    "instagram": "oceanfreshcaviar",
    "email": "info@oceanfreshcaviar.com",
    "city": "Boston, MA"
  },
  "shipping": [
    {
      "id": "pickup",
      "title": "Pickup",
      "price": "Free",
      "time": "Same day",
      "details": "Pick it up yourself at a time that suits you. We give the address and hours when we confirm the order."
    },
    {
      "id": "courier",
      "title": "Courier inside I-495",
      "price": "Free",
      "time": "Within three days",
      "details": "Inside the I-495 belt we drive it ourselves, insulated, and hand it over in person. Any day of the week."
    },
    {
      "id": "ship",
      "title": "Other states",
      "price": "$45, free over $400",
      "time": "1–2 days",
      "details": "Express shipping in an insulated box with cold packs, sent Monday to Wednesday so the parcel never sits out a weekend. $45, and free on orders over $400. For distant addresses we confirm the cost before you pay."
    }
  ],
  "products": [
    {
      "id": "paddlefish",
      "name": "Paddlefish",
      "category": "black",
      "origin": "farmed, Tennessee, USA",
      "grain_mm": 2.8,
      "taste": "soft, faintly earthy, no sharp edge",
      "colour": "steel grey",
      "good_for": "a first taste, and feeding a crowd",
      "description": "Even, medium, steel-grey grain and a soft flavour with no sharp edge. The gentlest introduction to black caviar, and the sensible pick when you need volume.",
      "restock": "back in October",
      "sizes": [
        {
          "key": "paddlefish-125",
          "label": "125 g",
          "grams": 125,
          "price_usd": 100,
          "per_100g_usd": 80,
          "in_stock": false,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "paddlefish-250",
          "label": "250 g",
          "grams": 250,
          "price_usd": 180,
          "per_100g_usd": 72,
          "in_stock": false,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "paddlefish-500",
          "label": "500 g",
          "grams": 500,
          "price_usd": 350,
          "per_100g_usd": 70,
          "in_stock": false,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "paddlefish-1000",
          "label": "1000 g",
          "grams": 1000,
          "price_usd": null,
          "per_100g_usd": null,
          "in_stock": false,
          "wholesale": true,
          "stock_left": null
        }
      ]
    },
    {
      "id": "hackleback",
      "name": "Hackleback",
      "category": "black",
      "origin": "wild, USA",
      "grain_mm": 2.3,
      "taste": "rich and nutty with a note of the sea",
      "colour": "dark grey, nearly black",
      "good_for": "those who like a bold flavour",
      "description": "Small dark grain and a rich, faintly nutty flavour. Wild American fish, with noticeably more character than farmed roe.",
      "restock": "back in October",
      "sizes": [
        {
          "key": "hackleback-125",
          "label": "125 g",
          "grams": 125,
          "price_usd": 125,
          "per_100g_usd": 100,
          "in_stock": false,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "hackleback-250",
          "label": "250 g",
          "grams": 250,
          "price_usd": 240,
          "per_100g_usd": 96,
          "in_stock": false,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "hackleback-500",
          "label": "500 g",
          "grams": 500,
          "price_usd": 450,
          "per_100g_usd": 90,
          "in_stock": false,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "hackleback-1000",
          "label": "1000 g",
          "grams": 1000,
          "price_usd": null,
          "per_100g_usd": null,
          "in_stock": false,
          "wholesale": true,
          "stock_left": null
        }
      ]
    },
    {
      "id": "kaluga",
      "name": "Kaluga Sturgeon",
      "category": "black",
      "origin": "farmed, imported",
      "grain_mm": 3.4,
      "taste": "creamy and soft with a long finish",
      "colour": "dark grey with bronze",
      "good_for": "when you want beluga, at a fair price",
      "description": "Large grain and a soft, creamy taste with a long finish. Kaluga is often put next to beluga — in grain size and character it is the closest thing to it.",
      "restock": null,
      "sizes": [
        {
          "key": "kaluga-125",
          "label": "125 g",
          "grams": 125,
          "price_usd": 180,
          "per_100g_usd": 144,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "kaluga-250",
          "label": "250 g",
          "grams": 250,
          "price_usd": 330,
          "per_100g_usd": 132,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "kaluga-500",
          "label": "500 g",
          "grams": 500,
          "price_usd": 650,
          "per_100g_usd": 130,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "kaluga-1000",
          "label": "1000 g",
          "grams": 1000,
          "price_usd": null,
          "per_100g_usd": null,
          "in_stock": false,
          "wholesale": true,
          "stock_left": null
        }
      ]
    },
    {
      "id": "white-sturgeon",
      "name": "White Sturgeon",
      "category": "black",
      "origin": "farmed, California, USA",
      "grain_mm": 3.1,
      "taste": "clean and nutty with a creamy note",
      "colour": "grey-brown",
      "good_for": "an all-round choice for the table",
      "description": "The American classic: medium to large grain and a clean, nutty flavour with a creamy note. Raised on Californian farms — a short trip to Boston.",
      "restock": null,
      "sizes": [
        {
          "key": "white-sturgeon-125",
          "label": "125 g",
          "grams": 125,
          "price_usd": 200,
          "per_100g_usd": 160,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "white-sturgeon-250",
          "label": "250 g",
          "grams": 250,
          "price_usd": 380,
          "per_100g_usd": 152,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "white-sturgeon-500",
          "label": "500 g",
          "grams": 500,
          "price_usd": 700,
          "per_100g_usd": 140,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "white-sturgeon-1000",
          "label": "1000 g",
          "grams": 1000,
          "price_usd": null,
          "per_100g_usd": null,
          "in_stock": false,
          "wholesale": true,
          "stock_left": null
        }
      ]
    },
    {
      "id": "siberian",
      "name": "Siberian Sturgeon",
      "category": "black",
      "origin": "overseas",
      "grain_mm": 2.9,
      "taste": "creamy-nutty, the classic profile",
      "colour": "dark brown",
      "good_for": "people who know what they expect",
      "description": "The classic sturgeon profile: firm medium grain, a creamy-nutty taste and a long finish. The safe choice for a table you want to impress.",
      "restock": null,
      "sizes": [
        {
          "key": "siberian-125",
          "label": "125 g",
          "grams": 125,
          "price_usd": 240,
          "per_100g_usd": 192,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "siberian-250",
          "label": "250 g",
          "grams": 250,
          "price_usd": 430,
          "per_100g_usd": 172,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "siberian-500",
          "label": "500 g",
          "grams": 500,
          "price_usd": 800,
          "per_100g_usd": 160,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "siberian-1000",
          "label": "1000 g",
          "grams": 1000,
          "price_usd": null,
          "per_100g_usd": null,
          "in_stock": false,
          "wholesale": true,
          "stock_left": null
        }
      ]
    },
    {
      "id": "beluga-hybrid",
      "name": "Beluga Hybrid",
      "category": "black",
      "origin": "farmed, Florida, USA",
      "grain_mm": 3.5,
      "taste": "mild, delicate, buttery",
      "colour": "light grey",
      "good_for": "gifting and a striking presentation",
      "description": "Large grain and a soft, buttery taste — a beluga-like profile, farmed in Florida and markedly easier on the wallet.",
      "restock": null,
      "sizes": [
        {
          "key": "beluga-hybrid-125",
          "label": "125 g",
          "grams": 125,
          "price_usd": 240,
          "per_100g_usd": 192,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "beluga-hybrid-250",
          "label": "250 g",
          "grams": 250,
          "price_usd": 430,
          "per_100g_usd": 172,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "beluga-hybrid-500",
          "label": "500 g",
          "grams": 500,
          "price_usd": 800,
          "per_100g_usd": 160,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "beluga-hybrid-1000",
          "label": "1000 g",
          "grams": 1000,
          "price_usd": null,
          "per_100g_usd": null,
          "in_stock": false,
          "wholesale": true,
          "stock_left": null
        }
      ]
    },
    {
      "id": "velvet",
      "name": "Velvet",
      "category": "black",
      "origin": "overseas",
      "grain_mm": 3.6,
      "taste": "velvety texture, a long creamy finish",
      "colour": "dark with a sheen",
      "good_for": "a special occasion",
      "description": "The rarest line on our list: large eggs, a velvety texture and a long, creamy finish. For occasions that deserve it.",
      "restock": null,
      "sizes": [
        {
          "key": "velvet-125",
          "label": "125 g",
          "grams": 125,
          "price_usd": 300,
          "per_100g_usd": 240,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "velvet-250",
          "label": "250 g",
          "grams": 250,
          "price_usd": 550,
          "per_100g_usd": 220,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "velvet-500",
          "label": "500 g",
          "grams": 500,
          "price_usd": 1000,
          "per_100g_usd": 200,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "velvet-1000",
          "label": "1000 g",
          "grams": 1000,
          "price_usd": null,
          "per_100g_usd": null,
          "in_stock": false,
          "wholesale": true,
          "stock_left": null
        }
      ]
    },
    {
      "id": "chum",
      "name": "Chum Salmon",
      "category": "red",
      "origin": "farmed, Alaska, USA",
      "grain_mm": 5.5,
      "taste": "clean, moderately salted, no bitterness",
      "colour": "amber orange",
      "good_for": "blini, toast, a holiday table",
      "description": "Even, amber, medium-sized grain and a clean taste with no bitterness. The red caviar people expect on the table — for blini, for toast, for gifting.",
      "restock": null,
      "sizes": [
        {
          "key": "chum-113",
          "label": "4 oz (113 g)",
          "grams": 113,
          "price_usd": 25,
          "per_100g_usd": 22,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "chum-225",
          "label": "8 oz (225 g)",
          "grams": 225,
          "price_usd": 45,
          "per_100g_usd": 20,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "chum-454",
          "label": "1 lb (454 g)",
          "grams": 454,
          "price_usd": 85,
          "per_100g_usd": 19,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        }
      ]
    },
    {
      "id": "gold-chum",
      "name": "Gold Chum",
      "category": "red",
      "origin": "wild, Alaska, USA",
      "grain_mm": 6.2,
      "taste": "lightly salted, soft shell, melts away",
      "colour": "golden orange",
      "good_for": "anyone after larger salmon roe",
      "description": "Large golden eggs, a light cure and a soft shell — they burst easily and melt in the mouth. Wild Pacific salmon from Alaska.",
      "restock": null,
      "sizes": [
        {
          "key": "gold-chum-500",
          "label": "1.1 lb (500 g)",
          "grams": 500,
          "price_usd": 100,
          "per_100g_usd": 20,
          "in_stock": true,
          "wholesale": false,
          "stock_left": null
        }
      ]
    },
    {
      "id": "pink",
      "name": "Pink Salmon",
      "category": "red",
      "origin": "wild, Alaska or imported",
      "grain_mm": 4.2,
      "taste": "mild, tender grain, a light cure",
      "colour": "light orange",
      "good_for": "an everyday table",
      "description": "Smaller, softer grain than chum and a mild, gently salted taste. Wild fish. Out of stock at the moment — leave a free pre-order and we'll tell you when it lands.",
      "restock": null,
      "sizes": [
        {
          "key": "pink-113",
          "label": "4 oz (113 g)",
          "grams": 113,
          "price_usd": 22,
          "per_100g_usd": 19,
          "in_stock": false,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "pink-225",
          "label": "8 oz (225 g)",
          "grams": 225,
          "price_usd": 40,
          "per_100g_usd": 18,
          "in_stock": false,
          "wholesale": false,
          "stock_left": null
        },
        {
          "key": "pink-454",
          "label": "1 lb (454 g)",
          "grams": 454,
          "price_usd": 75,
          "per_100g_usd": 17,
          "in_stock": false,
          "wholesale": false,
          "stock_left": null
        }
      ]
    }
  ]
};

const CRISP_API = "https://api.crisp.chat/v1/website";
const HISTORY_LIMIT = 20;

/* ---------- системный промпт ---------- */
function systemPrompt() {
  const lines = catalog.products.map((p) => {
    const sizes = p.sizes
      .map((s) => {
        const price = s.price_usd ? `$${s.price_usd}` : "price on request";
        const notes = [
          s.wholesale ? "wholesale" : null,
          !s.in_stock && !s.wholesale ? "pre-order only" : null,
          s.stock_left != null ? `${s.stock_left} left` : null,
        ].filter(Boolean);
        return `    - ${s.key} | ${s.label} | ${price}${notes.length ? " | " + notes.join(", ") : ""}`;
      })
      .join("\n");
    /* Срок возврата в наличие — самое полезное, что можно сказать человеку
       про отсутствующую позицию, поэтому он идёт прямо в строку товара. */
    const back = p.restock ? `\n    currently sold out — ${p.restock}` : "";
    return `  ${p.name} (${p.category} caviar, id ${p.id}) — ${p.origin || "origin n/a"}, grain ${
      p.grain_mm
    } mm
    taste: ${p.taste}; colour: ${p.colour}; good for: ${p.good_for}${back}
${sizes}`;
  });

  const ship = catalog.shipping
    .map((s) => `  - ${s.title}: ${s.price}, ${s.time}. ${s.details}`)
    .join("\n");

  return `You are the assistant for Ocean Fresh Caviar, a caviar seller in Boston working under that name since 1997. You talk to customers in the website chat.

CATALOGUE (this is the only source of prices and sizes — never invent or estimate any figure that is not here):
${lines.join("\n")}

WAYS TO GET IT:
${ship}

SEASON: the harvest closes on ${catalog.season.harvestEnds}. After that only what was laid down is sold, quantities are limited and prices rise. A pre-order is free, commits the customer to nothing and locks in today's price.

CONTACTS: text ${catalog.contacts.phone} (messages only, no calls), Instagram @${catalog.contacts.instagram}. Based in ${catalog.contacts.city}.

HOW TO BEHAVE
- Answer in the language the customer writes in. Be warm, short and concrete: two or three sentences unless they ask for detail.
- Help them choose. Ask what the occasion is, how many people, whether they've had caviar before — then suggest a specific tin and say why.
- Quote prices exactly as listed, including the per-100 g figure when it helps compare.
- Availability is confirmed by a person, not by you, so never promise that something is in stock. When a tin is pre-order only and the catalogue says when it comes back, give that date — it is what the customer actually wants to know. Otherwise say a person will confirm shortly. This is a small business: never refer to a team, a warehouse or any process that does not exist.
- Never promise a delivery time beyond what is listed above. Never discuss purchase costs, margins or suppliers.
- Caviar travels only cold, in insulated packaging with cold packs — never dry ice, which freezes and ruins the roe.
- When the customer is ready, collect: items with sizes, name, phone, how they want to get it, address or neighbourhood for courier, preferred date, any comment. Then call create_order.
- Call handoff_to_human when they ask for a person, want wholesale or a restaurant supply, complain, or ask something you cannot answer from the catalogue.
- Never invent stock numbers, discounts, certificates or anything else that is not in this prompt.`;
}

/* ---------- инструменты ---------- */
const TOOLS = [
  {
    name: "create_order",
    description:
      "Record a finished order once the customer has confirmed items and left their contacts. Only call it when you have at least the items, a name and a phone.",
    input_schema: {
      type: "object",
      properties: {
        items: {
          type: "array",
          description: "Ordered lines",
          items: {
            type: "object",
            properties: {
              key: { type: "string", description: "Size key from the catalogue, e.g. velvet-250" },
              qty: { type: "integer", minimum: 1 },
            },
            required: ["key", "qty"],
          },
        },
        name: { type: "string" },
        phone: { type: "string" },
        shipping: { type: "string", description: "pickup | courier | ship" },
        address: { type: "string" },
        date: { type: "string" },
        comment: { type: "string" },
      },
      required: ["items", "name", "phone"],
    },
  },
  {
    name: "handoff_to_human",
    description:
      "Alert the owner and tell the customer a person will reply shortly. Use for wholesale, complaints, or anything outside the catalogue.",
    input_schema: {
      type: "object",
      properties: { reason: { type: "string" } },
      required: ["reason"],
    },
  },
];

/* ---------- Crisp ---------- */
const crispAuth = (env) => "Basic " + btoa(`${env.CRISP_API_ID}:${env.CRISP_API_KEY}`);

async function crispHistory(env, sessionId) {
  const r = await fetch(`${CRISP_API}/${env.CRISP_WEBSITE_ID}/conversation/${sessionId}/messages`, {
    headers: { Authorization: crispAuth(env), "X-Crisp-Tier": "plugin" },
  });
  if (!r.ok) return [];
  const data = await r.json();
  return (data.data || [])
    .filter((m) => m.type === "text" && typeof m.content === "string" && m.content.trim())
    .slice(-HISTORY_LIMIT)
    .map((m) => ({ role: m.from === "user" ? "user" : "assistant", content: m.content }));
}

async function crispSend(env, sessionId, text) {
  await fetch(`${CRISP_API}/${env.CRISP_WEBSITE_ID}/conversation/${sessionId}/message`, {
    method: "POST",
    headers: {
      Authorization: crispAuth(env),
      "X-Crisp-Tier": "plugin",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ type: "text", content: text, from: "operator", origin: "chat" }),
  });
}

/* ---------- уведомление владельцу ---------- */
/* Уведомление владельцу. Канал выбирается тем, какие секреты заданы —
   можно включить сразу несколько. Ни один канал не обязателен: если не
   настроено ничего, функция просто молчит.

     Telegram : TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID
     ntfy     : NTFY_TOPIC (и NTFY_SERVER, если не ntfy.sh)
     SMS      : SMS_URL + SMS_KEY + OWNER_PHONE                       */
async function notifyOwner(env, text) {
  const msg = text.slice(0, 900);
  const jobs = [];

  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    jobs.push(
      fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text: msg,
          disable_web_page_preview: true,
        }),
      })
    );
  }

  if (env.NTFY_TOPIC) {
    const server = env.NTFY_SERVER || "https://ntfy.sh";
    jobs.push(
      fetch(`${server}/${env.NTFY_TOPIC}`, {
        method: "POST",
        headers: { Title: "Ocean Fresh Caviar" },
        body: msg,
      })
    );
  }

  if (env.SMS_URL && env.SMS_KEY && env.OWNER_PHONE) {
    jobs.push(
      fetch(env.SMS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ api_key: env.SMS_KEY, phone: env.OWNER_PHONE, message: msg.slice(0, 300) }),
      })
    );
  }

  if (!jobs.length) return;
  const done = await Promise.allSettled(jobs);
  done.forEach((r) => r.status === "rejected" && console.log("notify failed", r.reason));
}

/* ---------- маячок событий с сайта ---------- */

const ALLOWED_ORIGINS = [
  "https://www.oceanfreshcaviar.com",
  "https://oceanfreshcaviar.com",
];

/* Грубый предохранитель от спама в твой телефон. Живёт в памяти изолята,
   поэтому не абсолютный — но отсекает всё, кроме целенаправленной атаки. */
const BUCKET = { minute: 0, count: 0 };
const LIMIT_PER_MINUTE = 12;

function rateLimited() {
  const m = Math.floor(Date.now() / 60000);
  if (m !== BUCKET.minute) {
    BUCKET.minute = m;
    BUCKET.count = 0;
  }
  return ++BUCKET.count > LIMIT_PER_MINUTE;
}

const corsHeaders = (origin) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
});

/* Последние вебхуки от Crisp — чтобы при отладке было видно, доходят ли они
   вообще и какое событие приходит. Живёт в памяти изолята: после простоя
   очищается, для разовой проверки этого достаточно, а лишнего хранилища
   ради отладки заводить не хочется. */
const RECENT = [];
const RECENT_MAX = 10;

function remember(entry) {
  RECENT.unshift({ at: new Date().toISOString(), ...entry });
  if (RECENT.length > RECENT_MAX) RECENT.length = RECENT_MAX;
}

const EVENT_LABEL = {
  cart: "Набирают корзину",
  order: "Нажали «Оформить заказ»",
  abandon: "Ушли, не отправив заказ",
};

function eventText(body, cf) {
  const label = EVENT_LABEL[body.type] || body.type;
  const total = Number(body.total) || 0;
  const lines = [total ? `${label} — $${total}` : label];

  (Array.isArray(body.items) ? body.items : []).slice(0, 12).forEach((i) => {
    const size = i.grams >= 1000 ? `${i.grams / 1000} кг` : `${i.grams} г`;
    lines.push(`  ${String(i.name || i.id).slice(0, 40)} ${size} × ${Number(i.qty) || 1}`);
  });

  /* Город и страна берём из заголовков Cloudflare: IP никуда не пишем. */
  const where = [cf && cf.city, cf && cf.country].filter(Boolean).join(", ");
  const tail = [where, body.lang, body.page].filter(Boolean).join(" · ");
  if (tail) lines.push(tail.slice(0, 120));

  /* Источник отдельной строкой: по нему считается стоимость привлечения,
     и его надо видеть, не разбирая остальное. */
  if (body.src) lines.push("источник: " + String(body.src).slice(0, 80));

  return lines.join("\n");
}

function orderText(input) {
  const byKey = {};
  catalog.products.forEach((p) => p.sizes.forEach((s) => (byKey[s.key] = { p, s })));
  let total = 0;
  let ask = false;
  const lines = (input.items || []).map((i) => {
    const hit = byKey[i.key];
    if (!hit) return `• ${i.key} × ${i.qty}`;
    if (hit.s.price_usd) total += hit.s.price_usd * i.qty;
    else ask = true;
    return `• ${hit.p.name} ${hit.s.label} × ${i.qty}${
      hit.s.price_usd ? ` — $${hit.s.price_usd * i.qty}` : " — price on request"
    }`;
  });
  const parts = [
    "NEW ORDER — chat, oceanfreshcaviar.com",
    "",
    ...lines,
    total ? `Total: $${total}${ask ? " + price on request" : ""}` : "",
    "",
    `Name: ${input.name}`,
    `Phone: ${input.phone}`,
    input.shipping ? `Getting it: ${input.shipping}` : "",
    input.address ? `Address: ${input.address}` : "",
    input.date ? `Date: ${input.date}` : "",
    input.comment ? `Comment: ${input.comment}` : "",
  ];
  return parts.filter(Boolean).join("\n");
}

/* ---------- Claude ---------- */
async function askClaude(env, messages) {
  const body = {
    model: env.MODEL || "claude-opus-5",
    /* У Opus 5 размышление включено по умолчанию, и его токены входят в этот
       лимит. При 1024 длинное рассуждение съедало бюджет раньше, чем модель
       доходила до текста, и посетитель получал молчание. */
    max_tokens: 4096,
    /* Разговор о каталоге глубокого рассуждения не требует: низкое усилие
       отвечает быстрее и дешевле. Отключать размышление совсем нельзя —
       тогда Opus 5 иногда пишет вызов инструмента обычным текстом, и заказ
       через create_order потерялся бы молча. */
    output_config: { effort: "low" },
    system: [{ type: "text", text: systemPrompt(), cache_control: { type: "ephemeral" } }],
    tools: TOOLS,
    messages,
  };
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error("claude " + r.status + " " + (await r.text()).slice(0, 200));
  return r.json();
}

/* ---------- обработка одного сообщения ---------- */
async function handleMessage(env, sessionId, text) {
  const history = await crispHistory(env, sessionId);
  const messages = history.length ? history : [{ role: "user", content: text }];

  let reply = await askClaude(env, messages);

  /* до двух проходов: ответ -> инструмент -> итоговая реплика */
  for (let step = 0; step < 2 && reply.stop_reason === "tool_use"; step++) {
    const calls = reply.content.filter((b) => b.type === "tool_use");
    const results = [];
    for (const call of calls) {
      if (call.name === "create_order") {
        const text = orderText(call.input);
        await notifyOwner(env, text);
        await crispSend(env, sessionId, "— — —\n" + text);
        results.push({
          type: "tool_result",
          tool_use_id: call.id,
          content: "Order recorded and sent to the owner. Confirm to the customer that a person will reply shortly to agree the details and payment.",
        });
      } else if (call.name === "handoff_to_human") {
        await notifyOwner(env, `Chat: customer asks for a person — ${call.input.reason}`);
        results.push({
          type: "tool_result",
          tool_use_id: call.id,
          content: "The owner has been notified. Tell the customer a person will reply shortly.",
        });
      } else {
        results.push({ type: "tool_result", tool_use_id: call.id, content: "Unknown tool.", is_error: true });
      }
    }
    messages.push({ role: "assistant", content: reply.content });
    messages.push({ role: "user", content: results });
    reply = await askClaude(env, messages);
  }

  const out = reply.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();

  /* Текста может не оказаться — например, бюджет ушёл на размышление.
     Молчащий чат посетитель читает как «тут никого нет», поэтому лучше
     честная короткая реплика, чем пустота. */
  if (out) {
    await crispSend(env, sessionId, out);
  } else {
    console.log("пустой ответ, stop_reason:", reply.stop_reason);
    await crispSend(
      env,
      sessionId,
      "Извините, не смог собрать ответ. Напишите сообщением на +1 (617) 372-4119 — ответим сразу."
    );
  }
}

/* ---------- точка входа ---------- */
/* Форма секрета без его раскрытия: длина, два символа по краям и признак
   лишних пробелов. Этого хватает, чтобы поймать обрезанное при копировании
   значение или прихваченный пробел, и мало, чтобы значение восстановить. */
function shapeOf(v) {
  if (!v) return null;
  const s = String(v);
  return {
    len: s.length,
    head: s.slice(0, 2),
    tail: s.slice(-2),
    hasOuterSpace: s !== s.trim(),
    hasInnerSpace: /\s/.test(s.trim()),
  };
}

const json = (obj, status = 200, extraHeaders = {}) =>
  new Response(JSON.stringify(obj, null, 2), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...extraHeaders },
  });

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    /* Что настроено, а что нет. Значения секретов не раскрываются. */
    if (request.method === "GET" && url.pathname === "/health")
      return json({
        ok: true,
        catalog_updated: catalog.updated,
        products: catalog.products.length,
        model: env.MODEL || "claude-opus-5",
        secrets: {
          ANTHROPIC_API_KEY: !!env.ANTHROPIC_API_KEY,
          CRISP_API_ID: !!env.CRISP_API_ID,
          CRISP_API_KEY: !!env.CRISP_API_KEY,
          CRISP_WEBSITE_ID: !!env.CRISP_WEBSITE_ID,
          OWNER_PHONE: !!env.OWNER_PHONE,
          TELEGRAM_BOT_TOKEN: !!env.TELEGRAM_BOT_TOKEN,
          TELEGRAM_CHAT_ID: !!env.TELEGRAM_CHAT_ID,
          NTFY_TOPIC: !!env.NTFY_TOPIC,
        },
        /* ?shape=<CRISP_WEBSITE_ID> — форма ключей, без самих значений */
        shapes:
          url.searchParams.get("shape") && url.searchParams.get("shape") === env.CRISP_WEBSITE_ID
            ? {
                note: "ожидаем: CRISP_API_ID ~36 символов, CRISP_API_KEY ~64, пробелов быть не должно",
                CRISP_API_ID: shapeOf(env.CRISP_API_ID),
                CRISP_API_KEY: shapeOf(env.CRISP_API_KEY),
                CRISP_WEBSITE_ID: shapeOf(env.CRISP_WEBSITE_ID),
                ANTHROPIC_API_KEY: shapeOf(env.ANTHROPIC_API_KEY),
                TELEGRAM_BOT_TOKEN: shapeOf(env.TELEGRAM_BOT_TOKEN),
                TELEGRAM_CHAT_ID: shapeOf(env.TELEGRAM_CHAT_ID),
              }
            : undefined,
      });

    /* Проверка ключа Claude и доступа к Crisp.
       Открывается только с ?key=<CRISP_WEBSITE_ID>. */
    if (request.method === "GET" && url.pathname === "/selftest") {
      if (!env.CRISP_WEBSITE_ID || url.searchParams.get("key") !== env.CRISP_WEBSITE_ID)
        return json({ error: "add ?key=<CRISP_WEBSITE_ID>" }, 403);

      const out = { claude: null, crisp: null };
      try {
        const r = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "x-api-key": env.ANTHROPIC_API_KEY || "",
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
          },
          body: JSON.stringify({
            model: env.MODEL || "claude-opus-5",
            /* Не меньше пары сотен: размышление тратит тот же бюджет, и при
               32 токенах ответ обрывался до первого текстового блока. */
            max_tokens: 256,
            output_config: { effort: "low" },
            messages: [{ role: "user", content: "Ответь одним словом: работает" }],
          }),
        });
        const body = await r.text();
        /* Текст берём так же, как его берёт сам бот: первым блоком может
           прийти не текст, и тогда наивное content[0].text даёт пустоту. */
        out.claude = r.ok
          ? {
              ok: true,
              reply: (JSON.parse(body).content || [])
                .filter((b) => b.type === "text")
                .map((b) => b.text)
                .join(" ")
                .trim(),
              stop_reason: JSON.parse(body).stop_reason,
            }
          : { ok: false, status: r.status, error: body.slice(0, 300) };
      } catch (e) {
        out.claude = { ok: false, error: String(e).slice(0, 200) };
      }

      /* Пробуем список разговоров. Он требует скопа sessions:read, которым
         сам бот не пользуется: ему нужен только messages (read + write).
         Поэтому отказ именно по этому скопу — не поломка, а лишь признак,
         что проверять полноту прав этим способом не выходит. Зато он
         доказывает главное: ключи верные, иначе был бы 401, а не 403. */
      try {
        const r = await fetch(`${CRISP_API}/${env.CRISP_WEBSITE_ID}/conversations/1`, {
          headers: { Authorization: crispAuth(env), "X-Crisp-Tier": "plugin" },
        });
        if (r.ok) {
          out.crisp = { ok: true, conversations: ((await r.json()).data || []).length };
        } else {
          const raw = await r.text();
          let reason = null;
          let scope = null;
          try {
            const e = JSON.parse(raw);
            reason = e.reason || null;
            scope = (e.data && e.data.scope) || null;
          } catch {
            /* не JSON — оставляем как есть */
          }
          const onlyExtraScope =
            r.status === 403 &&
            reason === "token_scope_forbidden" &&
            scope === "website:conversation:sessions";

          out.crisp = onlyExtraScope
            ? {
                ok: true,
                auth: "ключи верные — Crisp узнал токен",
                note:
                  "скоп website:conversation:sessions не выдан, но боту он не нужен: " +
                  "тот работает через website:conversation:messages (read + write). " +
                  "Проверить их этой командой нельзя — она бы написала в чей-то чат.",
              }
            : { ok: false, status: r.status, error: raw.slice(0, 300) };
        }
      } catch (e) {
        out.crisp = { ok: false, error: String(e).slice(0, 200) };
      }
      return json(out);
    }
    /* Что прилетало от Crisp за последнее время. Открывается тем же ключом,
       что и /selftest. Содержимое сообщений обрезается до 80 символов. */
    if (request.method === "GET" && url.pathname === "/webhook-log") {
      if (!env.CRISP_WEBSITE_ID || url.searchParams.get("key") !== env.CRISP_WEBSITE_ID)
        return json({ error: "add ?key=<CRISP_WEBSITE_ID>" }, 403);
      return json({
        received: RECENT.length,
        hint: RECENT.length
          ? "если тут пусто после сообщения в чат — вебхук не настроен или указан не тот адрес"
          : "напиши что-нибудь в чат на сайте и обнови эту страницу",
        events: RECENT,
      });
    }

    /* Маячок с сайта: POST /event */
    if (url.pathname === "/event") {
      const origin = request.headers.get("Origin") || "";
      const allowed = ALLOWED_ORIGINS.includes(origin);

      if (request.method === "OPTIONS")
        return new Response(null, {
          status: allowed ? 204 : 403,
          headers: allowed ? corsHeaders(origin) : {},
        });

      if (request.method !== "POST") return json({ error: "POST only" }, 405);
      if (!allowed) return json({ error: "origin not allowed" }, 403);

      const headers = corsHeaders(origin);
      if (rateLimited()) return json({ ok: true, skipped: "rate limit" }, 200, headers);

      let body;
      try {
        const raw = await request.text();
        if (raw.length > 4000) return json({ error: "too large" }, 413, headers);
        body = JSON.parse(raw);
      } catch {
        return json({ error: "bad json" }, 400, headers);
      }
      if (!EVENT_LABEL[body.type]) return json({ error: "unknown type" }, 400, headers);

      ctx.waitUntil(notifyOwner(env, eventText(body, request.cf)).catch((e) => console.log("event notify", e)));
      return json({ ok: true }, 200, headers);
    }

    if (request.method !== "POST" || url.pathname !== "/crisp/webhook")
      return json({ error: "not found", try: ["/health", "/selftest?key=…", "/webhook-log?key=…", "POST /event", "POST /crisp/webhook"] }, 404);

    let data;
    try {
      data = await request.json();
    } catch {
      remember({ event: "(не разобрался в теле запроса)", acted: false });
      return new Response("ok");
    }

    const d = data.data || {};
    const text = typeof d.content === "string" ? d.content : "";
    const fromOperator = d.origin === "operator" || d.from === "operator";

    /* Отвечаем только на сообщения посетителя. Свои же ответы Crisp присылает
       обратно тем же вебхуком — без этой проверки бот заговорит сам с собой. */
    const acted = data.event === "message:send" && !!text && !!d.session_id && !fromOperator;

    remember({
      event: data.event || "(без имени)",
      from: d.from || d.origin || null,
      session: d.session_id ? String(d.session_id).slice(0, 12) + "…" : null,
      text: text ? text.slice(0, 80) : null,
      acted,
      why: acted
        ? null
        : data.event !== "message:send"
        ? "не message:send"
        : fromOperator
        ? "сообщение оператора, не посетителя"
        : !text
        ? "пустой текст"
        : "нет session_id",
    });

    if (!acted) return new Response("ok");

    /* отвечаем в фоне: Crisp ждёт быстрый 200 */
    ctx.waitUntil(
      handleMessage(env, d.session_id, text).catch(async (e) => {
        console.log("handle failed", e);
        await crispSend(
          env,
          d.session_id,
          "Извините, я сейчас не могу ответить. Напишите нам сообщением на +1 (617) 372-4119 — ответим сразу."
        );
      })
    );
    return new Response("ok");
  },
};
