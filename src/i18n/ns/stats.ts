const en = {
  recovery: {
    ready: "Ready",
    almostReady: "Almost ready",
    recovering: "Recovering",
    fatigued: "Fatigued",
  },
  muscleSets: {
    indirect: (count: string) => `${count} indirect`,
  },
  strengthLevels: [
    "Beginner",
    "Novice",
    "Intermediate",
    "Advanced",
    "Elite",
    "World Class",
  ],
  records: {
    weight: "Heaviest",
    oneRepMax: "Est. 1RM",
    volume: "Volume",
  },
  suggestion: {
    labels: {
      increase: "Go heavier today",
      repeat: "Repeat the weight",
      reps: "Build reps first",
      deload: "Deload today",
    },
    deload: (weight: string, lighter: string) =>
      `Two sessions in a row at ${weight} were maxed out or short on reps. Drop to ${lighter} to recover and come back stronger.`,
    bodyweightMore: (best: number) =>
      `Best set last time was ${best} reps. Go for one more.`,
    bodyweightTarget: (reps: string, target: number) =>
      `Last time: ${reps} reps. Aim for ${target} on every set.`,
    stayUntil: (reps: string, weight: string, target: number) =>
      `Last time: ${reps} reps at ${weight}. Stay here until every set hits ${target}.`,
    repeatHard: (weight: string, rpe: number) =>
      `You hit every set at ${weight}, but it was hard (RPE ${rpe}). Repeat it and make it feel easier.`,
    increase: (target: number, weight: string, rpe: number, add: string) =>
      `You hit ${target}+ reps on every set at ${weight} (RPE ${rpe} or less). Add ${add}.`,
    increaseNoRpe: (target: number, weight: string, add: string) =>
      `You hit ${target}+ reps on every set at ${weight}. Add ${add}.`,
    repeatClean: (weight: string) =>
      `You hit the reps at ${weight}, but with help, cheating or partials. Repeat it until every set is clean.`,
    comeback: (weeks: number, weight: string, lighter: string) =>
      `${weeks} weeks since you last did this at ${weight}. Come back at ${lighter} and build up again.`,
  },
  notification: {
    channel: "Rest timer",
    restOver: "Rest is over",
    restUntil: (time: string) => `Resting until ${time}`,
    add30: "+30s",
    skip: "Skip",
  },
};

const pt: typeof en = {
  recovery: {
    ready: "Pronto",
    almostReady: "Quase pronto",
    recovering: "Recuperando",
    fatigued: "Cansado",
  },
  muscleSets: {
    indirect: (count: string) => `${count} indiretas`,
  },
  strengthLevels: [
    "Iniciante",
    "Novato",
    "Intermediário",
    "Avançado",
    "Elite",
    "Nível mundial",
  ],
  records: {
    weight: "Mais pesado",
    oneRepMax: "1RM est.",
    volume: "Volume",
  },
  suggestion: {
    labels: {
      increase: "Suba a carga hoje",
      repeat: "Repita a carga",
      reps: "Primeiro, mais reps",
      deload: "Descarga hoje",
    },
    deload: (weight: string, lighter: string) =>
      `Duas sessões seguidas com ${weight} no limite ou sem bater as reps. Reduza para ${lighter} para recuperar e voltar mais forte.`,
    bodyweightMore: (best: number) =>
      `Sua melhor série da última vez teve ${best} reps. Tente uma a mais.`,
    bodyweightTarget: (reps: string, target: number) =>
      `Última vez: ${reps} reps. Tente ${target} em todas as séries.`,
    stayUntil: (reps: string, weight: string, target: number) =>
      `Última vez: ${reps} reps com ${weight}. Fique nessa carga até fazer ${target} em todas as séries.`,
    repeatHard: (weight: string, rpe: number) =>
      `Você fez todas as séries com ${weight}, mas foi pesado (RPE ${rpe}). Repita e faça parecer mais fácil.`,
    increase: (target: number, weight: string, rpe: number, add: string) =>
      `Você fez ${target}+ reps em todas as séries com ${weight} (RPE ${rpe} ou menos). Aumente ${add}.`,
    increaseNoRpe: (target: number, weight: string, add: string) =>
      `Você fez ${target}+ reps em todas as séries com ${weight}. Aumente ${add}.`,
    repeatClean: (weight: string) =>
      `Você bateu as reps com ${weight}, mas com ajuda, roubo ou meias reps. Repita até todas as séries saírem limpas.`,
    comeback: (weeks: number, weight: string, lighter: string) =>
      `${weeks} semanas desde a última vez com ${weight}. Volte com ${lighter} e suba de novo.`,
  },
  notification: {
    channel: "Timer de descanso",
    restOver: "Descanso acabou",
    restUntil: (time: string) => `Descansando até ${time}`,
    add30: "+30s",
    skip: "Pular",
  },
};

export default { en, pt };
