const en = {
  greeting: {
    morning: "Good morning",
    afternoon: "Good afternoon",
    evening: "Good evening",
  },
  welcome: "Welcome",
  inProgress: {
    title: "Workout in progress",
    started: (when: string, sets: number) =>
      `Started ${when}, ${sets} ${sets === 1 ? "set" : "sets"} done`,
    discard: "Discard",
    resume: "Resume",
    discardTitle: "Discard workout?",
    discardMessage: "The sets from this unfinished workout won't be saved.",
    keep: "Keep it",
  },
  loadFailed: "Couldn't load your data",
  today: {
    title: "Today's Workout",
    subtitle: "Your most recovered routine, favoring the one done longest ago",
    empty: "Create your first workout to get a plan for today.",
    create: "+ Create Workout",
    notDoneYet: "Not done yet",
  },
  stalled: {
    title: "Stalled lifts",
    weeks: (weeks: number) => `${weeks} weeks without a PR`,
    tip: "Try one week with 10% less weight, or switch the rep range (e.g. 6-8 to 10-12).",
  },
  week: {
    title: "Your Week",
    subtitle: "Since Monday",
    workouts: (count: number): string => (count === 1 ? "Workout" : "Workouts"),
    volume: (unit: string) => `${unit} volume`,
    streak: "Week streak",
  },
  cardio: {
    title: "Cardio",
    subtitle: "Your last session and this week",
    thisWeek: "This week",
    distance: "Distance",
  },
  recent: {
    title: "Recent Workout",
    subtitle: "Your last completed session",
    empty: "Finish a workout and it will show up here.",
    setsIn: (sets: number, time: string) =>
      `${sets} ${sets === 1 ? "set" : "sets"} in ${time}`,
  },
  workoutCard: {
    noMuscles: "No muscle groups selected",
    recovered: (percent: number) => `Muscles ${percent}% recovered`,
    tired: (list: string) => `Still tired: ${list}`,
    exercises: "EXERCISES",
    lastTime: "LAST TIME",
    start: "Start Workout",
  },
  widget: {
    title: "Gymmaxxing",
    streak: (weeks: number) => `${weeks} ${weeks === 1 ? "week" : "weeks"} in a row`,
    thisWeek: (count: number, goal: number) =>
      goal > 0 ? `${count}/${goal} this week` : `${count} this week`,
    next: (name: string) => `Next: ${name}`,
    noNext: "Create a workout to get started",
    noSnapshot: "Open the app to sync",
  },
};

const pt: typeof en = {
  greeting: {
    morning: "Bom dia",
    afternoon: "Boa tarde",
    evening: "Boa noite",
  },
  welcome: "Bem-vindo",
  inProgress: {
    title: "Treino em andamento",
    started: (when: string, sets: number) =>
      `Começou ${when}, ${sets} ${sets === 1 ? "série feita" : "séries feitas"}`,
    discard: "Descartar",
    resume: "Continuar",
    discardTitle: "Descartar treino?",
    discardMessage: "As séries deste treino não terminado não serão salvas.",
    keep: "Manter",
  },
  loadFailed: "Não foi possível carregar seus dados",
  today: {
    title: "Treino de hoje",
    subtitle: "Sua rotina mais recuperada, priorizando a feita há mais tempo",
    empty: "Crie seu primeiro treino para ter um plano para hoje.",
    create: "+ Criar treino",
    notDoneYet: "Ainda não feito",
  },
  stalled: {
    title: "Exercícios parados",
    weeks: (weeks: number) => `${weeks} semanas sem recorde`,
    tip: "Tente uma semana com 10% menos carga, ou mude a faixa de reps (ex.: 6-8 para 10-12).",
  },
  week: {
    title: "Sua semana",
    subtitle: "Desde segunda-feira",
    workouts: (count: number) => (count === 1 ? "Treino" : "Treinos"),
    volume: (unit: string) => `Volume (${unit})`,
    streak: "Semanas seguidas",
  },
  cardio: {
    title: "Cardio",
    subtitle: "Sua última sessão e a semana",
    thisWeek: "Esta semana",
    distance: "Distância",
  },
  recent: {
    title: "Treino recente",
    subtitle: "Sua última sessão concluída",
    empty: "Termine um treino e ele aparece aqui.",
    setsIn: (sets: number, time: string) =>
      `${sets} ${sets === 1 ? "série" : "séries"} em ${time}`,
  },
  workoutCard: {
    noMuscles: "Nenhum grupo muscular escolhido",
    recovered: (percent: number) => `Músculos ${percent}% recuperados`,
    tired: (list: string) => `Ainda cansados: ${list}`,
    exercises: "EXERCÍCIOS",
    lastTime: "ÚLTIMA VEZ",
    start: "Começar treino",
  },
  widget: {
    title: "Gymmaxxing",
    streak: (weeks: number) =>
      `${weeks} ${weeks === 1 ? "semana" : "semanas"} seguidas`,
    thisWeek: (count: number, goal: number) =>
      goal > 0 ? `${count}/${goal} esta semana` : `${count} esta semana`,
    next: (name: string) => `Próximo: ${name}`,
    noNext: "Crie um treino para começar",
    noSnapshot: "Abra o app para sincronizar",
  },
};

export default { en, pt };
