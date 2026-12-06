/**
 * Cadence athlete guide: the coach's reference on fuelling, hydration, sleep, injury care,
 * recovery, travel, heat, mindset and daily life. Evidence-based general guidance only:
 * it never diagnoses, never doses medication, and sends red flags to a professional.
 * The model reads a section through the getAthleteGuide tool; the offline coach quotes it directly.
 */

export interface GuideSection {
  title: string;
  summary: string;
  points: string[];
  red_flags?: string[];
  see_a_pro?: string;
  keywords: string[];
}

export const GUIDE = {
  daily_fuel: {
    title: "Daily fuelling",
    summary: "Eat to the day's training: more carbohydrate on hard days, steady protein every day, real food first.",
    points: [
      "Carbohydrate scales with training: roughly 3–5 g per kg body weight on light or skill days, 5–7 g/kg on moderate days (about an hour), 6–10 g/kg on hard or double days and match days.",
      "Protein: about 1.6–2.2 g/kg a day, split into 4–5 feeds of roughly 0.3–0.4 g/kg (20–40 g) every 3–4 hours, including breakfast and one before bed.",
      "Fats around 20–35% of energy, mostly from nuts, seeds, oils, eggs and fish. Keep them low in the meal right before training because they slow digestion.",
      "Build a plate: on a hard day half carbs (rice, roti, poha, oats, potatoes), a quarter protein, a quarter vegetables; on a rest day swap some carbs for vegetables.",
      "Eat every 3–4 hours so you never train or recover on empty. Fruit, curd, chikki, peanut butter roti, sprouts chaat and milk are easy between-meal fuel.",
      "Colour matters: fruit and vegetables at most meals for iron, folate, vitamin C and antioxidants that support recovery and immunity.",
    ],
    see_a_pro: "A sports dietitian can turn these ranges into a plan for your body, position and goals.",
    keywords: ["diet", "eat", "food", "meal", "nutrition", "carb", "calorie", "macro", "plate", "breakfast", "lunch", "dinner"],
  },
  pre_session: {
    title: "Before training or a match",
    summary: "A carb-rich, low-fat, low-fibre meal 2–4 hours out, and a small top-up 30–60 minutes before if you need it.",
    points: [
      "2–4 hours before: a normal carb-based meal with some protein, e.g. rice with dal and curd, idli or dosa with sambar, poha with peanuts, or oats with banana and milk.",
      "30–60 minutes before: something small and easy, e.g. a banana, dates, a slice of bread with honey or jam, or a glass of milk if it sits well.",
      "Keep fat, fibre and spice low close to training to avoid stitches and stomach upset.",
      "Arrive hydrated: drink steadily through the day and have about 5–7 ml per kg in the 2–4 hours before.",
      "Never try a new food or supplement on match day. Practise your match-day routine in training.",
    ],
    keywords: ["before training", "pre", "pre-session", "pre match", "before match", "before nets", "before game", "eat before"],
  },
  during_session: {
    title: "During long sessions",
    summary: "Under an hour, water is enough. Over 60–90 minutes, add carbohydrate and sodium.",
    points: [
      "Sessions over about 60–90 minutes: aim for around 30–60 g of carbohydrate an hour (a banana is ~25 g, a sports drink 500 ml ~30 g, a handful of raisins or 3–4 dates ~30 g).",
      "Very long efforts (2.5 hours or more, long matches in heat): up to about 90 g an hour from mixed sources, practised in training first.",
      "Drink to thirst and a plan: small regular sips at drinks breaks rather than a lot at once.",
      "In heat or if you sweat salt (white marks on kit), add electrolytes or a pinch of salt with lemon water (nimbu pani).",
    ],
    keywords: ["during", "mid session", "drinks break", "long session", "innings", "energy during"],
  },
  recovery_nutrition: {
    title: "Recovery eating",
    summary: "Protein plus carbohydrate within about two hours, then normal meals; replace fluid you lost.",
    points: [
      "Within about 1–2 hours: 20–40 g protein with carbohydrate, e.g. chicken or paneer with rice, egg bhurji with roti, a lassi or milkshake with fruit, or curd rice with dal.",
      "Back-to-back sessions within 8 hours: start carbohydrate quickly (about 1 g/kg in the first hour) to refill glycogen.",
      "A slow protein before bed (milk, curd, paneer) supports overnight muscle repair.",
      "Replace about 1.25–1.5 litres of fluid for every kg of body weight lost in the session, with some salt.",
    ],
    keywords: ["after training", "post", "recovery meal", "after match", "after session", "recover"],
  },
  hydration: {
    title: "Hydration",
    summary: "Check urine colour and weigh before and after sessions; drink to replace, with sodium in heat.",
    points: [
      "Pale straw urine on waking and through the day means you're on track; dark yellow means drink more.",
      "Weigh yourself before and after training: each kg lost is about a litre of sweat. Losing more than 2% of body weight hurts performance and decision-making.",
      "Replace 1.25–1.5 L per kg lost over the next few hours, with salt or electrolytes when you've sweated a lot.",
      "Don't over-drink plain water during very long events: gaining weight during exercise is a warning sign.",
      "Coconut water, nimbu pani with salt, buttermilk (chaas) and ORS are cheap ways to get fluid and electrolytes.",
    ],
    red_flags: ["Confusion, severe headache, vomiting, or swelling of hands and feet after drinking a lot of water: get medical help now."],
    keywords: ["water", "hydrat", "drink", "dehydrat", "electrolyte", "sweat", "urine", "ors", "coconut"],
  },
  vegetarian_protein: {
    title: "Protein for vegetarians",
    summary: "Combine sources across the day; dairy, soya and legumes make 1.6 g/kg easy without meat.",
    points: [
      "Approximate protein: 100 g paneer ~18 g; 100 g tofu ~8–12 g; 50 g dry soya chunks ~25 g; 1 cup cooked dal or rajma or chana ~12–15 g; 200 ml milk ~6–7 g; 150 g hung curd or Greek yoghurt ~12–15 g; 1 egg ~6 g; 30 g peanuts ~7 g; a scoop of whey ~20–25 g.",
      "Pair cereals and legumes (dal-chawal, rajma-rice, idli-sambar) for a complete amino acid profile.",
      "Aim for 20–40 g in each main meal. Most Indian vegetarian meals land at 10–15 g unless you add paneer, curd, soya or an extra katori of dal.",
      "Vegans and vegetarians should get B12 and iron checked periodically; take vitamin C (lemon, amla, fruit) with iron-rich meals and keep tea and coffee away from them.",
    ],
    keywords: ["vegetarian", "veg", "vegan", "paneer", "dal", "protein", "soya", "tofu", "egg", "whey"],
  },
  body_composition: {
    title: "Weight and body composition",
    summary: "Change weight slowly, in the off-season, keeping protein high and training performance intact.",
    points: [
      "Fat loss: aim for about 0.5–1% of body weight a week at most, from a modest deficit, with protein at the top of the range (2+ g/kg) and strength training kept in.",
      "Muscle gain: a small surplus, enough protein, progressive strength training and sleep; expect slow progress (well under a kilo a month once past beginner gains).",
      "Do weight changes in the off-season or a light block, not before a tournament.",
      "Don't skip meals around training, crash diet or 'cut water' to make weight; these cost power, speed and immunity.",
      "Track how you perform and feel, not just the scale.",
    ],
    red_flags: [
      "Missed periods, frequent illness, stress fractures, constant fatigue, or always feeling cold can be signs of low energy availability (RED-S). See a doctor and a sports dietitian.",
      "If food, weight or body image feels out of control or causes distress, talk to a doctor or counsellor. You don't have to handle it alone.",
    ],
    keywords: ["weight", "lose weight", "fat loss", "cut", "bulk", "gain muscle", "lean", "body fat", "slim"],
  },
  supplements: {
    title: "Supplements",
    summary: "Food first. Only a few supplements have good evidence, and contamination can cost you an anti-doping ban.",
    points: [
      "Strong evidence for some athletes: caffeine, creatine, beta-alanine, nitrate (beetroot), sodium bicarbonate, protein powder for convenience, and vitamin D or iron only when a blood test shows you're low.",
      "Supplements are poorly regulated. Use only batch-tested products (Informed Sport or similar) and check every product with your federation or NADA India rules if you're tested.",
      "You are responsible for anything in your body under the WADA code, even if a product was mislabelled.",
      "Dosing and whether a supplement suits you depends on your health and sport: decide with a sports dietitian or doctor, not from the label.",
      "Under 18: focus on food; most supplements aren't recommended.",
    ],
    see_a_pro: "Ask a sports dietitian or doctor before starting any supplement.",
    keywords: ["supplement", "creatine", "whey", "protein powder", "pre-workout", "preworkout", "bcaa", "vitamin", "multivitamin", "caffeine pill", "fat burner", "doping", "nada", "wada"],
  },
  caffeine_alcohol: {
    title: "Caffeine and alcohol",
    summary: "Caffeine can help performance but costs sleep if taken late; alcohol slows recovery.",
    points: [
      "Caffeine (coffee, tea, energy drinks) can improve focus and endurance. Keep it at least 6–8 hours before bed: late caffeine cuts deep sleep even if you still fall asleep.",
      "Don't trial caffeine for the first time on match day; some people get jittery or a racing heart.",
      "Alcohol after training slows muscle repair, rehydration and sleep quality. If you drink, eat and rehydrate first and keep it light, and skip it after hard sessions or before matches.",
    ],
    keywords: ["coffee", "caffeine", "tea", "chai", "energy drink", "alcohol", "beer", "drink party"],
  },
  sleep: {
    title: "Sleep",
    summary: "Sleep is your strongest recovery tool: aim for 8+ hours in a consistent window.",
    points: [
      "Most athletes need 8–10 hours in bed to get 7–9 hours of sleep; teenagers need more.",
      "Keep the same wake time every day, even after late matches, and get outdoor light in the first hour after waking.",
      "Wind down 30–60 minutes before lights out: screens off or dimmed, cool dark room, the same routine each night.",
      "Naps of 20–30 minutes before 3 pm help after poor nights; longer naps late in the day can hurt night sleep.",
      "Night before a big match: poor sleep from nerves is normal and one bad night barely affects performance; the nights before it matter more.",
      "Bank sleep in the week before a tournament or long travel by going to bed 30–60 minutes earlier.",
    ],
    see_a_pro: "Loud snoring, gasping in sleep or long-term insomnia are worth raising with a doctor.",
    keywords: ["sleep", "nap", "tired", "insomnia", "bed", "rest", "wake up", "fatigue", "can't sleep"],
  },
  acute_injury: {
    title: "A fresh injury",
    summary: "Stop, protect it, and follow PEACE & LOVE. Red flags mean medical help now.",
    points: [
      "Stop the activity if pain changes how you move. Playing on with a fresh injury usually makes it worse.",
      "First days (PEACE): Protect it from aggravating movements for 1–3 days, Elevate it, Avoid heavy icing for long periods, use Compression for swelling, and Educate yourself rather than chasing quick fixes.",
      "Ask a doctor or pharmacist before taking any painkiller or anti-inflammatory.",
      "After that (LOVE): gradual Load as pain allows, Optimism (confidence helps recovery), Vascularisation through pain-free cardio, and Exercise to restore strength, mobility and balance.",
      "Log it in Cadence so your physio sees how it started and changed.",
    ],
    red_flags: [
      "Can't put weight on it or use the limb, visible deformity, a pop with immediate swelling, numbness or pins and needles, a joint that locks or gives way, a head knock with any symptoms, or pain with fever: see a doctor or emergency service now.",
    ],
    see_a_pro: "See a physiotherapist for anything that hasn't clearly improved in a few days.",
    keywords: ["injury", "injured", "sprain", "strain", "twisted", "rolled", "pulled", "tear", "swelling", "swollen", "bruise", "ice", "rice", "peace", "hurt", "fell"],
  },
  niggles_return: {
    title: "Niggles and returning to training",
    summary: "Manage load around the niggle, use pain as a guide, and come back in steps, not all at once.",
    points: [
      "Pain-monitoring rule many physios use for overuse niggles: up to about 3/10 during activity is acceptable if it settles by the next morning and isn't getting worse week to week.",
      "Pain that's sharp, above 5/10, or worse the next morning means do less: reduce volume or intensity, or swap the session.",
      "Keep training what you can: upper body, the other side, cycling or pool work keep fitness while the area settles.",
      "Return in steps (for example 50%, 75%, 100% of normal volume across sessions), moving on only when the previous step felt fine the next day.",
      "Keep your workload ratio between 0.8 and 1.3 coming back; a sudden jump after time off is when re-injury is most likely.",
      "Any pain over 6/10, or lasting more than 5 days, is physio time.",
    ],
    see_a_pro: "A physiotherapist can set return-to-play criteria specific to your injury and sport.",
    keywords: ["niggle", "sore", "tight", "pain", "ache", "return", "come back", "rehab", "back from injury", "train through"],
  },
  injury_prevention: {
    title: "Injury prevention",
    summary: "Warm up properly, build strength where your sport loads you, and avoid workload spikes.",
    points: [
      "Warm up with RAMP: Raise heart rate, Activate and Mobilise key muscles, then Potentiate with sport-speed drills (10–15 minutes). Programmes like FIFA 11+ cut injuries in team sports.",
      "Hamstrings: Nordic curls 1–2 times a week roughly halve hamstring strain risk in sprinting sports.",
      "Groin: the Copenhagen adductor exercise protects against groin problems in kicking and change-of-direction sports.",
      "Ankles: balance and hopping drills reduce repeat ankle sprains.",
      "Fast bowlers and throwers: build overs and throws gradually after breaks, keep lower back, trunk and shoulder strength in your programme, and avoid big week-to-week jumps in workload.",
      "Sleep under 7 hours, high stress and big load spikes all raise injury risk; Cadence's readiness zone combines these for you.",
    ],
    keywords: ["prevent", "prevention", "warm up", "warmup", "nordic", "strength", "avoid injury", "bowling workload", "copenhagen"],
  },
  recovery_methods: {
    title: "Recovery methods",
    summary: "Sleep, food and sensible load matter most; everything else is a small extra.",
    points: [
      "The big three: sleep, eating enough (especially carbs and protein), and not stacking hard days back to back.",
      "Light active recovery (walking, easy cycling, mobility) the day after a hard session helps you feel fresher.",
      "Cold water immersion (about 10–15 °C for 10–15 minutes) can reduce soreness between close matches, but regular use right after strength sessions may blunt strength gains.",
      "Foam rolling, massage and compression can reduce soreness and help you feel better; use what you enjoy and can afford.",
      "Plan at least one easy or off day a week, and a lighter week every 3–6 weeks.",
    ],
    keywords: ["recovery", "ice bath", "cold", "foam roll", "massage", "compression", "stretch", "sore muscles", "doms", "rest day"],
  },
  heat: {
    title: "Training in heat",
    summary: "Acclimatise over 10–14 days, pre-cool, drink with salt, and know the warning signs.",
    points: [
      "Acclimatise over 10–14 days of shorter or easier sessions in the heat before full loads.",
      "Train early morning or evening in Indian summers when possible; plan drinks breaks every 15–20 minutes.",
      "Pre-cool before matches: cold drinks or slushies, cold towels, shade.",
      "Wear light, loose kit and a cap; reapply sunscreen.",
      "Weigh before and after to see how much you're losing and replace it with salted fluids.",
    ],
    red_flags: [
      "Confusion, slurred speech, collapse, stopped sweating with hot skin, or vomiting in heat is a medical emergency: stop, cool the person fast (shade, water, ice) and call for help.",
    ],
    keywords: ["heat", "hot", "summer", "humid", "sun", "heatstroke", "cramps", "cramp"],
  },
  illness: {
    title: "Training when unwell",
    summary: "Use the neck check: mild symptoms above the neck may allow easy training; anything below the neck means rest.",
    points: [
      "Above the neck only (runny nose, mild sore throat): easy training may be fine. Stop if you feel worse.",
      "Below the neck (fever, chest symptoms, body aches, upset stomach): rest until 24 hours after symptoms clear.",
      "Never train with a fever: it raises the risk of heart inflammation.",
      "Come back gradually: a couple of easy sessions before full intensity.",
      "Reduce your illness risk: sleep, enough food, hand washing, not sharing bottles, and easing back in after tournaments and travel.",
    ],
    red_flags: ["Chest pain, breathlessness, fainting or palpitations, during or after illness: see a doctor before training again."],
    keywords: ["sick", "ill", "fever", "cold", "flu", "cough", "sore throat", "stomach", "diarrhoea", "unwell", "covid"],
  },
  travel: {
    title: "Travel and tournaments",
    summary: "Shift your clock early, move during long journeys, and eat safely on the road.",
    points: [
      "Long bus, train or flight: get up and move every hour, do calf raises and hip mobility, and drink regularly.",
      "Crossing time zones: start shifting bedtime by an hour a day before you leave, get daylight at the destination's morning, and avoid long naps on arrival.",
      "Pack your own snacks (fruit, nuts, chikki, roasted chana, bread and peanut butter) so you're not relying on fried food.",
      "Food safety: freshly cooked hot food, bottled or boiled water, peeled fruit; avoid street salads and ice during tournaments.",
      "Stick to your sleep routine in hotels: eye mask, ear plugs, same wind-down.",
    ],
    keywords: ["travel", "tournament", "flight", "bus", "train journey", "jet lag", "away", "hotel", "tour"],
  },
  mindset: {
    title: "Mindset and nerves",
    summary: "Nerves are normal. Routines, breathing and self-talk turn them into focus.",
    points: [
      "Box breathing before you bat, bowl or serve: in for 4, hold 4, out for 4, hold 4, for a few rounds. Long slow exhales calm the body.",
      "Build a short pre-performance routine (the same cue words, breath and movement) and use it every time.",
      "Self-talk: swap 'don't mess up' for an instruction like 'watch the ball' or 'hit the seam'.",
      "Visualisation: 5 minutes a day picturing skills going well, in detail and in real time.",
      "After a bad game, review one thing to fix and one thing that went well, then let it go.",
    ],
    see_a_pro: "If low mood, anxiety or loss of interest lasts more than two weeks, or you have thoughts of harming yourself, talk to a doctor, counsellor or helpline now. In India you can call Tele-MANAS on 14416.",
    keywords: ["nervous", "nerves", "anxiety", "anxious", "pressure", "confidence", "mental", "focus", "motivation", "stress", "visualis", "choke", "low mood", "sad"],
  },
  female_athlete: {
    title: "Female athlete health",
    summary: "Your cycle is useful data. Missed periods are a health signal, not a sign of fitness.",
    points: [
      "Track your cycle alongside training: some athletes feel differences in energy, sleep or soreness across the month, and noting it helps you plan.",
      "Losing your period for 3 months or more (without pregnancy or contraception explaining it) often means low energy availability: see a doctor.",
      "Iron needs are higher: include iron-rich foods (green leafy vegetables, legumes, jaggery, meat or eggs) with vitamin C, and ask for a blood test if you're unusually tired.",
      "Calcium and vitamin D support bone health: dairy, ragi, sesame, and sunlight.",
      "A well-fitted sports bra reduces discomfort and breast pain in high-impact sports.",
    ],
    keywords: ["period", "menstrual", "cycle", "female", "women", "woman", "girl", "pms", "iron", "pregnan"],
  },
  youth: {
    title: "Young and growing athletes",
    summary: "Growth spurts change coordination and load tolerance; play several sports and build gradually.",
    points: [
      "During growth spurts, knees, heels and backs often ache with high training loads. Reduce jumping, sprinting and bowling volume and see a physio if it persists.",
      "Fast bowlers under 19 should follow their board's bowling workload guidelines (limits on overs per spell and per week).",
      "Sleep needs are higher (9+ hours) and eating enough matters more than any supplement.",
      "Playing more than one sport until mid-teens builds a more robust athlete and lowers burnout.",
    ],
    keywords: ["young", "youth", "teen", "teenager", "growth", "under 16", "under 19", "u19", "u16", "school"],
  },
  fasting: {
    title: "Training while fasting",
    summary: "Move hard sessions near your meals, and use non-fasting hours to fuel and rehydrate fully.",
    points: [
      "During Ramadan or a vrat, schedule hard sessions just before iftar or after the evening meal, and keep fasted sessions light and technical.",
      "Suhoor or the pre-fast meal: slow carbohydrate and protein (oats, roti, eggs, curd, dates, fruit) and plenty of fluid.",
      "Spread fluids across the eating window instead of drinking a lot at once; add salt in heat.",
      "If you feel dizzy, confused or faint while training fasted, stop.",
    ],
    keywords: ["fast", "fasting", "ramadan", "roza", "vrat", "navratri", "intermittent"],
  },
  daily_routine: {
    title: "An athlete's day",
    summary: "Anchor the day: same wake time, regular meals, planned training, a wind-down. Cadence's timeline holds this for you.",
    points: [
      "Morning: wake at a fixed time, daylight, a 30-second check-in, water and a protein-containing breakfast.",
      "Short prehab or mobility (10–15 minutes) most days, ideally linked to a habit so it actually happens.",
      "Meals or snacks every 3–4 hours, with your biggest carb meal before your hardest session.",
      "After training: log the session (minutes × RPE) and refuel within two hours.",
      "Evening: plan tomorrow, 5 minutes of visualisation or journalling, screens off 45 minutes before lights out.",
      "Weekly: one full rest day, one lighter day, and a look at your load trend so nothing spikes.",
    ],
    keywords: ["routine", "schedule", "day plan", "daily", "structure", "time table", "timetable", "my day"],
  },
} satisfies Record<string, GuideSection>;

export type GuideTopic = keyof typeof GUIDE;
export const GUIDE_TOPICS = Object.keys(GUIDE) as GuideTopic[];

/** Best-matching topics for free text (offline coach, and as a fallback when the model names a topic loosely). */
export function matchGuide(text: string, limit = 2): GuideTopic[] {
  const t = ` ${text.toLowerCase()} `;
  return GUIDE_TOPICS
    .map((k) => ({ k, s: GUIDE[k].keywords.reduce((n, w) => n + (t.includes(w) ? w.length : 0), 0) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.k);
}

/** One section, personalised with gram targets when body weight is known. */
export function guideSection(topic: GuideTopic, weightKg: number | null) {
  const g = GUIDE[topic];
  const personal: string[] = [];
  if (weightKg && (topic === "daily_fuel" || topic === "vegetarian_protein" || topic === "body_composition")) {
    const r = (n: number) => Math.round(n / 5) * 5;
    personal.push(`At ${weightKg} kg: protein about ${r(weightKg * 1.6)}–${r(weightKg * 2.2)} g a day (${r(weightKg * 0.3)}–${r(weightKg * 0.4)} g per meal).`);
    if (topic === "daily_fuel") personal.push(`Carbohydrate about ${r(weightKg * 3)}–${r(weightKg * 5)} g on light days, ${r(weightKg * 5)}–${r(weightKg * 7)} g on moderate days, ${r(weightKg * 6)}–${r(weightKg * 10)} g on hard days.`);
  }
  if (weightKg && topic === "hydration") personal.push(`At ${weightKg} kg, a 2% loss is about ${(weightKg * 0.02).toFixed(1)} kg. Drink about ${Math.round(weightKg * 5)}–${Math.round(weightKg * 7)} ml in the 2–4 hours before training.`);
  return {
    topic, title: g.title, summary: g.summary,
    ...(personal.length ? { for_you: personal } : {}),
    points: g.points,
    ...("red_flags" in g && g.red_flags ? { red_flags: g.red_flags } : {}),
    ...("see_a_pro" in g && g.see_a_pro ? { see_a_pro: g.see_a_pro } : {}),
  };
}
