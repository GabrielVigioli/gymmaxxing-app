const en = {
  steps: {
    choice: {
      title: "How do you want to start?",
      helper: "You can always edit, add or delete workouts later.",
    },
    goal: {
      title: "What's your main goal?",
      helper: "This sets your reps and sets.",
    },
    experience: {
      title: "How long have you been lifting?",
      helper: "More experience means a bit more volume.",
    },
    days: {
      title: "How many days a week can you train?",
      helper: "Pick what you can keep up, not the most you could do.",
    },
    minutes: {
      title: "How long is each workout?",
      helper: "Shorter workouts get fewer exercises.",
    },
    equipment: {
      title: "What equipment do you have?",
      helper: "Every exercise will match it.",
    },
    preview: {
      title: "Your plan",
      helper: "Weights start empty. After your first workout the app suggests them.",
    },
  },
  saveFailed: "Couldn't save your plan. Check your connection and try again.",
  building: "Building your plan",
  buildingHint: "Picking exercises for your goal and equipment...",
  savingTitle: "Saving your workouts",
  savingProgress: (index: number, total: number) => `Workout ${index} of ${total}`,
  choice: {
    plan: "Get a plan for me",
    planHint: "Answer 5 quick questions",
    own: "Build my own workouts",
    ownHint: "Pick every exercise yourself",
  },
  goal: {
    muscle: "Build muscle",
    muscleHint: "Moderate weight, 8 to 12 reps",
    strength: "Get stronger",
    strengthHint: "Heavy weight, 5 reps on the big lifts",
    general: "Stay fit",
    generalHint: "Lighter weight, 10 to 12 reps",
  },
  experience: {
    beginner: "Just starting",
    beginnerHint: "Less than 6 months",
    intermediate: "Some experience",
    intermediateHint: "6 months to 2 years",
    advanced: "Experienced",
    advancedHint: "More than 2 years",
  },
  split: {
    fullBody: "Full body workouts",
    upperLower: "Upper and lower body split",
    ppl: "Push, pull and legs split",
  },
  minutes: (value: number, plus: boolean) => `${value}${plus ? "+" : ""} min`,
  equipment: {
    gym: "Full gym",
    gymHint: "Barbells, machines and cables",
    dumbbells: "Dumbbells",
    dumbbellsHint: "Dumbbells and a bench at home",
    bodyweight: "Bodyweight",
    bodyweightHint: "A pull-up bar and dip bars at most",
  },
  save: (count: number) => `Save ${count} workouts`,
  goalReminder: {
    title: "Remind me to train",
    hint: (days: number) =>
      `Your weekly goal will be ${days} ${days === 1 ? "workout" : "workouts"}. A daily reminder at 18:00 skips days you already trained. Change both in Profile.`,
  },
  days: {
    "Full Body": "Full Body",
    Upper: "Upper",
    Lower: "Lower",
    Push: "Push",
    Pull: "Pull",
    Legs: "Legs",
  } as Record<string, string>,
};

const pt: typeof en = {
  steps: {
    choice: {
      title: "Como você quer começar?",
      helper: "Você sempre pode editar, adicionar ou apagar treinos depois.",
    },
    goal: {
      title: "Qual é o seu objetivo principal?",
      helper: "Isso define suas séries e reps.",
    },
    experience: {
      title: "Há quanto tempo você treina?",
      helper: "Mais experiência significa um pouco mais de volume.",
    },
    days: {
      title: "Quantos dias por semana você pode treinar?",
      helper: "Escolha o que você consegue manter, não o máximo possível.",
    },
    minutes: {
      title: "Quanto tempo dura cada treino?",
      helper: "Treinos mais curtos têm menos exercícios.",
    },
    equipment: {
      title: "Quais equipamentos você tem?",
      helper: "Todos os exercícios vão combinar com eles.",
    },
    preview: {
      title: "Seu plano",
      helper:
        "As cargas começam vazias. Depois do primeiro treino o app sugere as cargas.",
    },
  },
  saveFailed:
    "Não foi possível salvar seu plano. Confira sua conexão e tente de novo.",
  building: "Montando seu plano",
  buildingHint: "Escolhendo exercícios para seu objetivo e equipamentos...",
  savingTitle: "Salvando seus treinos",
  savingProgress: (index: number, total: number) =>
    `Treino ${index} de ${total}`,
  choice: {
    plan: "Quero um plano pronto",
    planHint: "Responda 5 perguntas rápidas",
    own: "Montar meus treinos",
    ownHint: "Escolha cada exercício você mesmo",
  },
  goal: {
    muscle: "Ganhar massa",
    muscleHint: "Carga moderada, 8 a 12 reps",
    strength: "Ficar mais forte",
    strengthHint: "Carga pesada, 5 reps nos exercícios principais",
    general: "Manter a forma",
    generalHint: "Carga mais leve, 10 a 12 reps",
  },
  experience: {
    beginner: "Começando agora",
    beginnerHint: "Menos de 6 meses",
    intermediate: "Alguma experiência",
    intermediateHint: "De 6 meses a 2 anos",
    advanced: "Experiente",
    advancedHint: "Mais de 2 anos",
  },
  split: {
    fullBody: "Treinos de corpo inteiro",
    upperLower: "Divisão superior e inferior",
    ppl: "Divisão empurrar, puxar e pernas",
  },
  minutes: (value: number, plus: boolean) => `${value}${plus ? "+" : ""} min`,
  equipment: {
    gym: "Academia completa",
    gymHint: "Barras, máquinas e polias",
    dumbbells: "Halteres",
    dumbbellsHint: "Halteres e um banco em casa",
    bodyweight: "Peso do corpo",
    bodyweightHint: "No máximo uma barra fixa e paralelas",
  },
  save: (count: number) => `Salvar ${count} treinos`,
  goalReminder: {
    title: "Me lembre de treinar",
    hint: (days: number) =>
      `Sua meta semanal será de ${days} ${days === 1 ? "treino" : "treinos"}. Um lembrete diário às 18:00 pula os dias em que você já treinou. Mude os dois no Perfil.`,
  },
  days: {
    "Full Body": "Corpo inteiro",
    Upper: "Superior",
    Lower: "Inferior",
    Push: "Empurrar",
    Pull: "Puxar",
    Legs: "Pernas",
  },
};

export default { en, pt };
