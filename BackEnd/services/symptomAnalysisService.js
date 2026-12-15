const CONDITION_RULES = [
  {
    name: "Viral respiratory infection (cold or flu-like illness)",
    keywords: [
      "fever",
      "cough",
      "sore throat",
      "chills",
      "body pain",
      "muscle ache",
      "fatigue"
    ],
    minMatches: 2,
    strong: [],
    note: "Common viral respiratory illnesses can share these symptoms; rest, fluids, and monitoring usually help, but persistent fever or breathing difficulty needs review."
  },
  {
    name: "Tension headache or migraine",
    keywords: [
      "headache",
      "nausea",
      "difficulty sleeping",
      "dizziness",
      "fatigue"
    ],
    minMatches: 1,
    strong: ["headache"],
    note: "Headache with nausea, light sensitivity, or sleep changes can occur with migraine or tension-type headaches."
  },
  {
    name: "Dehydration or stomach / digestive upset",
    keywords: [
      "vomiting",
      "diarrhea",
      "stomach pain",
      "nausea",
      "loss of appetite",
      "weakness",
      "dizziness"
    ],
    minMatches: 2,
    strong: ["vomiting", "diarrhea"],
    note: "Vomiting, diarrhea, or stomach pain can lead to fluid loss; watch for inability to keep fluids down or worsening pain."
  },
  {
    name: "Stress, anxiety, or sleep-related concern",
    keywords: [
      "anxiety",
      "depression",
      "difficulty sleeping",
      "fatigue",
      "headache",
      "loss of appetite"
    ],
    minMatches: 1,
    strong: ["anxiety", "depression"],
    note: "Mood, stress, and sleep concerns can overlap with physical symptoms such as fatigue, headache, and appetite changes."
  },
  {
    name: "Anemia or nutritional deficiency (possible)",
    keywords: [
      "fatigue",
      "weakness",
      "dizziness",
      "shortness of breath",
      "loss of appetite"
    ],
    minMatches: 2,
    strong: [],
    note: "Ongoing tiredness, weakness, or dizziness can have many causes, including low blood counts or nutritional deficiencies, which need testing to confirm."
  },
  {
    name: "Joint or muscle strain",
    keywords: ["joint pain", "muscle ache", "body pain"],
    minMatches: 1,
    strong: ["joint pain", "muscle ache"],
    note: "Muscle aches and joint pain are often related to strain, viral illness, or inflammation; persistent or swollen joints should be evaluated."
  },
  {
    name: "Constipation or digestive discomfort",
    keywords: ["constipation", "stomach pain", "loss of appetite", "nausea"],
    minMatches: 2,
    strong: ["constipation"],
    note: "Constipation can cause abdominal discomfort and reduced appetite; hydration, fiber, and movement often help, but severe pain needs care."
  },
  {
    name: "Allergy or skin irritation (possible)",
    keywords: [
      "rash",
      "cough",
      "difficulty sleeping",
      "shortness of breath"
    ],
    minMatches: 1,
    strong: ["rash"],
    note: "Rash, cough, or breathing symptoms can sometimes relate to allergies or irritation; a spreading rash or breathing difficulty needs prompt care."
  },
  {
    name: "Breathing difficulty — needs medical review",
    keywords: ["shortness of breath"],
    minMatches: 1,
    strong: ["shortness of breath"],
    note: "Shortness of breath can have many causes and should be assessed promptly, especially if severe, sudden, or worsening."
  }
];

const normalizeText = (value) => String(value || "").trim().toLowerCase();

const findMatches = (lowerSymptoms, keywords) =>
  keywords.filter((keyword) =>
    lowerSymptoms.some((symptom) => symptom.includes(keyword))
  );

const getLikelihood = (rule, matched) => {
  if (matched.some((keyword) => rule.strong.includes(keyword))) {
    if (matched.length >= 2 || rule.keywords.length <= 2) return "Higher";
  }
  if (matched.length >= 3) return "Higher";
  if (matched.length >= 2) return "Moderate";
  return "Lower";
};

const buildPossibleConditions = (symptoms) => {
  const lowerSymptoms = symptoms.map(normalizeText);
  const candidates = [];

  for (const rule of CONDITION_RULES) {
    const matched = findMatches(lowerSymptoms, rule.keywords);
    if (matched.length < rule.minMatches) continue;

    const ratio = matched.length / rule.keywords.length;
    candidates.push({
      name: rule.name,
      likelihood: getLikelihood(rule, matched),
      note: rule.note,
      score: matched.length + ratio,
      matchedCount: matched.length
    });
  }

  candidates.sort(
    (a, b) => b.score - a.score || b.matchedCount - a.matchedCount
  );

  const top = candidates.slice(0, 3).map(({ name, likelihood, note }) => ({
    name,
    likelihood,
    note
  }));

  if (top.length === 0) {
    return [
      {
        name: "General health concern",
        likelihood: "Lower",
        note: "Your symptoms may have many possible causes. A qualified healthcare professional can help identify the reason."
      }
    ];
  }

  return top;
};

const buildRecommendations = ({
  symptoms,
  duration,
  severity
}) => {
  const lower = symptoms.map(normalizeText);
  const has = (...keywords) =>
    keywords.some((keyword) =>
      lower.some((symptom) => symptom.includes(keyword))
    );
  const actions = [];

  if (severity === "severe" || has("shortness of breath")) {
    actions.push(
      "Seek prompt medical care for severe symptoms, breathing difficulty, or if you feel your condition is worsening."
    );
  }

  if (has("fever", "chills", "body pain", "vomiting", "diarrhea", "weakness")) {
    actions.push(
      "Rest, drink plenty of fluids, and monitor your temperature and hydration."
    );
  }

  if (has("cough", "sore throat")) {
    actions.push(
      "Stay hydrated and consider a clinician review if cough or sore throat lasts more than a few days or worsens."
    );
  }

  if (has("vomiting", "diarrhea", "stomach pain")) {
    actions.push(
      "Eat light, simple meals and seek care if you cannot keep fluids down or have severe abdominal pain."
    );
  }

  if (has("headache", "dizziness", "difficulty sleeping", "anxiety", "depression")) {
    actions.push(
      "Prioritize rest and regular sleep routines, and consider speaking with a healthcare professional about persistent mood, sleep, or headache concerns."
    );
  }

  if (has("rash")) {
    actions.push(
      "Avoid possible triggers and seek medical advice if the rash spreads, blisters, or is accompanied by breathing difficulty."
    );
  }

  if (has("joint pain", "muscle ache", "body pain")) {
    actions.push(
      "Avoid strenuous activity that worsens the pain and seek evaluation for persistent, severe, or swollen joints."
    );
  }

  if (duration === "More than a week" || duration === "4-7 days") {
    actions.push(
      "Arrange a medical consultation because your symptoms have lasted several days or longer."
    );
  }

  actions.push(
    "Consult a qualified healthcare professional for an accurate diagnosis and treatment plan."
  );

  return [...new Set(actions)].slice(0, 8);
};

export const generateSymptomAnalysis = ({
  symptoms = [],
  duration = "Today",
  severity = "moderate"
} = {}) => {
  const cleanSymptoms = symptoms
    .map((item) => String(item || "").trim())
    .filter(Boolean);
  const lower = cleanSymptoms.map(normalizeText);
  const hasBreathing = lower.some((symptom) =>
    symptom.includes("shortness of breath")
  );

  const possibleConditions = buildPossibleConditions(cleanSymptoms);

  let urgency = "low";
  if (severity === "severe" || hasBreathing) {
    urgency = "high";
  } else if (
    severity === "moderate" ||
    duration === "4-7 days" ||
    duration === "More than a week"
  ) {
    urgency = "moderate";
  }

  const urgencySentence =
    urgency === "high"
      ? "Because of the severity or breathing-related symptoms reported, prompt medical review is recommended."
      : urgency === "moderate"
        ? "Consider arranging a medical consultation if symptoms persist or worsen."
        : "Monitor your symptoms and seek care if they worsen or do not improve.";

  const conditionNames = possibleConditions
    .slice(0, 2)
    .map((condition) => condition.name)
    .join("; ");

  const aiPrediction = `Preliminary symptom analysis for ${cleanSymptoms.join(
    ", "
  )} (duration: ${duration}, severity: ${severity}). Possible conditions to discuss with a clinician include: ${conditionNames}. ${urgencySentence} This is an educational screening, not a medical diagnosis.`;

  const recommendedActions = buildRecommendations({
    symptoms: cleanSymptoms,
    duration,
    severity
  });

  const urgencyLabels = {
    low: "Low",
    moderate: "Moderate",
    high: "High"
  };

  const checkerResult = `Urgency: ${urgencyLabels[urgency]}. Possible conditions considered: ${possibleConditions
    .map((condition) => condition.name)
    .join(", ")}. This screening does not diagnose illness.`;

  return {
    aiPrediction,
    recommendedActions,
    checkerResult,
    possibleConditions,
    urgency
  };
};
