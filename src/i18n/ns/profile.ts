const en = {
  loading: "Loading your profile",
  yourProfile: "Your profile",
  settings: { title: "Settings" },
  memberSince: (date: string) => `Member since ${date}`,
  monthYear: (month: string, year: number) => `${month} ${year}`,
  years: (years: number) => `${years} years`,
  addDetails: "Add your age, height and weight to unlock strength levels.",
  edit: "Edit profile",
  workouts: "Workouts",
  lifted: (unit: string) => `${unit} lifted`,
  bestStreak: "Best week streak",
  map: {
    recovery: "Recovery",
    trained: "Trained",
    recoveryTitle: "Muscle recovery",
    trainedTitle: "Muscles trained",
    recoveryHint: "Estimated from your recent sets. Sleep and food matter too.",
    trainedHint: (days: number) =>
      `Sets per muscle group in the last ${days} days. Indirect sets come from muscles that help in other exercises.`,
    fatigued: "Fatigued",
    ready: "Ready",
    less: "Less",
    more: "More",
    trainedEmpty: "Finish a workout and the muscles you trained will light up.",
  },
  strength: {
    title: "Strength levels",
    subtitle: "Your best estimated 1-rep max compared to your bodyweight",
    needProfile: "Add your sex and weight in Edit profile to see your levels.",
    logLift: (lifts: string) =>
      `Log a set of ${lifts} (12 reps or fewer) to see your level.`,
    ratio: (ratio: string) => `Est. 1RM, ${ratio}× bodyweight`,
    moreToReach: (weight: string, level: string) =>
      `${weight} more to reach ${level}`,
    top: "Top level reached. Incredible.",
    disclaimer: "Levels are rough estimates for motivation, not official standards.",
  },
  prs: {
    title: "PRs",
    subtitle: "Your best lifts and every record you broke",
  },
  measurements: {
    title: "Body measurements",
    subtitle: "Log waist, chest, arm and more in the Progress tab",
  },
  goal: {
    title: "Weekly goal",
    subtitle: "How many workouts a week do you want to do?",
    off: "Off",
    perWeek: (n: number): string =>
      n === 1 ? "workout a week" : "workouts a week",
    less: "Fewer workouts",
    more: "More workouts",
    reminder: "Daily reminder",
    reminderHint: "Skipped on days you already trained or once the goal is met.",
    earlier: "Earlier",
    later: "Later",
    channel: "Workout reminder",
    notificationTitle: "Time to train",
    notificationBody: (n: number) =>
      `${n} more ${n === 1 ? "workout" : "workouts"} to hit your weekly goal.`,
  },
  language: {
    title: "Language",
    subtitle: "Choose the app language",
  },
  logout: {
    button: "Log out",
    title: "Log out?",
    message: "You'll need your email and password to sign back in.",
    loggingOut: "Logging out...",
  },
  deleteAccount: {
    button: "Delete account",
    failedTitle: "Couldn't delete account",
    title: "Delete your account?",
    message:
      "This permanently deletes your account, all your workouts and your whole history. This can't be undone.",
    keep: "Keep my account",
  },
};

const pt: typeof en = {
  loading: "Carregando seu perfil",
  yourProfile: "Seu perfil",
  settings: { title: "Ajustes" },
  memberSince: (date: string) => `Membro desde ${date}`,
  monthYear: (month: string, year: number) => `${month} de ${year}`,
  years: (years: number) => `${years} anos`,
  addDetails:
    "Adicione sua idade, altura e peso para liberar os níveis de força.",
  edit: "Editar perfil",
  workouts: "Treinos",
  lifted: (unit: string) => `${unit} levantados`,
  bestStreak: "Melhor sequência (semanas)",
  map: {
    recovery: "Recuperação",
    trained: "Treinados",
    recoveryTitle: "Recuperação muscular",
    trainedTitle: "Músculos treinados",
    recoveryHint:
      "Estimado a partir das suas séries recentes. Sono e alimentação também contam.",
    trainedHint: (days: number) =>
      `Séries por grupo muscular nos últimos ${days} dias. Séries indiretas vêm de músculos que ajudam em outros exercícios.`,
    fatigued: "Cansado",
    ready: "Pronto",
    less: "Menos",
    more: "Mais",
    trainedEmpty: "Termine um treino e os músculos treinados vão acender.",
  },
  strength: {
    title: "Níveis de força",
    subtitle: "Seu melhor 1RM estimado comparado ao seu peso corporal",
    needProfile:
      "Adicione seu sexo e peso em Editar perfil para ver seus níveis.",
    logLift: (lifts: string) =>
      `Registre uma série de ${lifts} (12 reps ou menos) para ver seu nível.`,
    ratio: (ratio: string) => `1RM est., ${ratio}× o peso corporal`,
    moreToReach: (weight: string, level: string) =>
      `Faltam ${weight} para chegar a ${level}`,
    top: "Nível máximo alcançado. Incrível.",
    disclaimer:
      "Os níveis são estimativas para motivar, não padrões oficiais.",
  },
  prs: {
    title: "PRs",
    subtitle: "Suas melhores cargas e cada recorde que você bateu",
  },
  measurements: {
    title: "Medidas corporais",
    subtitle: "Registre cintura, peito, braço e mais na aba Progresso",
  },
  goal: {
    title: "Meta semanal",
    subtitle: "Quantos treinos por semana você quer fazer?",
    off: "Sem meta",
    perWeek: (n: number) => (n === 1 ? "treino por semana" : "treinos por semana"),
    less: "Menos treinos",
    more: "Mais treinos",
    reminder: "Lembrete diário",
    reminderHint: "Não avisa nos dias em que você já treinou nem depois de bater a meta.",
    earlier: "Mais cedo",
    later: "Mais tarde",
    channel: "Lembrete de treino",
    notificationTitle: "Hora de treinar",
    notificationBody: (n: number) =>
      `Falta${n === 1 ? "" : "m"} ${n} ${n === 1 ? "treino" : "treinos"} para bater a meta da semana.`,
  },
  language: {
    title: "Idioma",
    subtitle: "Escolha o idioma do app",
  },
  logout: {
    button: "Sair",
    title: "Sair?",
    message: "Você vai precisar do seu email e senha para entrar de novo.",
    loggingOut: "Saindo...",
  },
  deleteAccount: {
    button: "Apagar conta",
    failedTitle: "Não foi possível apagar a conta",
    title: "Apagar sua conta?",
    message:
      "Isso apaga para sempre sua conta, todos os seus treinos e todo o seu histórico. Isso não pode ser desfeito.",
    keep: "Manter minha conta",
  },
};

export default { en, pt };
