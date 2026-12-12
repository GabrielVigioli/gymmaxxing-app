const en = {
  defaultName: "Workout",
  notFound: "Workout not found",
  loading: "Getting your workout ready",
  loadingHint: "Loading your exercises and targets",
  loadFailed: "Couldn't load the workout",
  noExercises: "This workout has no exercises",
  noExercisesHint: "Add exercises to the workout before starting it.",
  free: {
    name: "Free workout",
    emptyTitle: "What are you training today?",
    emptyHint: "Add exercises as you go. At the end you can name it and save it as a workout.",
    addFirst: "Add first exercise",
    addNext: "Add next exercise",
    templateFailed:
      "Couldn't save it as a workout. Check your connection, or untick the box to just finish.",
  },
  pending: {
    title: "Workout in progress",
    message: (name: string | undefined) =>
      `You haven't finished ${name ?? "your last workout"}. Starting a new one will discard its sets.`,
    startNew: "Start new",
    resume: (name: string | undefined) => (name ? `Resume ${name}` : "Resume"),
  },
  notification: {
    nextSet: (name: string, set: number) => `Next: ${name}, set ${set}`,
    nextSetGeneric: "Time for your next set.",
  },
  header: {
    setsProgress: (done: number, planned: number) => `${done} of ${planned} sets`,
    finish: "Finish",
    exerciseOf: (index: number, total: number) => `Exercise ${index} of ${total}`,
    allExercises: "All exercises",
    howTo: "How to do it",
  },
  target: (muscle: string, sets: number, reps: number) =>
    `${muscle}, target ${sets} sets of ${reps}`,
  targetAt: (weight: string) => ` at ${weight}`,
  targetRest: (rest: string) => `, rest ${rest}`,
  setChip: (number: number) => `Set ${number}`,
  repsChip: (reps: number) => `${reps} reps`,
  newPr: "New PR!",
  rest: {
    title: "Rest",
    skip: "Skip",
    next: (name: string) => `Next: ${name}`,
    lastSetDone: "Last set done",
    nextSet: (set: number, weight: string, reps: number) =>
      `Next: set ${set} · ${weight} × ${reps}`,
  },
  use: "Use",
  allSetsDone: "All sets done, tap + to add one",
  setOf: (set: number, total: number) => `Set ${set} of ${total}`,
  lastTime: (weight: string, reps: number) => `Last time: ${weight} × ${reps}`,
  firstTime: "First time doing this exercise",
  weight: "Weight",
  extraWeight: "Extra weight",
  reps: "Reps",
  lastSession: (sets: string) => `Last session: ${sets}`,
  notes: {
    add: "Add note",
    title: "Note",
    placeholder: "Seat height, grip, how it felt...",
    lastTime: (date: string) => `Note from ${date}`,
  },
  effortPrompt: {
    labels: { 6: "Easy", 7: "Solid", 8: "Good", 9: "Hard", 10: "Max" } as Record<number, string>,
    hints: {
      6: "4+ reps left",
      7: "3 left",
      8: "about 2 left",
      9: "1 rep left",
      10: "nothing left",
    } as Record<number, string>,
  },
  // Como a série saiu quando não foi limpa (opcional)
  setFlag: {
    assisted: "Help",
    cheat: "Cheat",
    partial: "Partials",
    lastReps: (count: number, reps: number) =>
      count === 1 ? `Last rep of ${reps}` : `Last ${count} reps of ${reps}`,
    wholeSet: "Whole set",
    fewer: "Fewer reps",
    more: "More reps",
  },
  completedSets: "Completed sets",
  undoLast: "Undo last",
  upNext: "Up next",
  finishWorkout: "Finish workout",
  nextExercise: "Next exercise",
  completeSet: (weight: string | null, reps: number) =>
    weight ? `Complete set · ${weight} × ${reps}` : `Complete set · ${reps} reps`,
  skipExercise: "Skip exercise",
  discard: {
    title: "Discard workout?",
    message: "Your sets from this workout won't be saved.",
    confirm: "Discard",
    cancel: "Keep going",
  },
  guide: {
    targets: "Targets",
    alsoWorks: (muscles: string) => `, also works ${muscles}`,
    helps: "Helps",
    main: "Main",
    videoSoon: "Video coming soon",
    setup: "Setup",
    movement: "Movement",
    mistakes: "Common mistakes",
    comingSoon: "Step-by-step instructions for this exercise are coming soon.",
    gotIt: "Got it",
  },
  warmup: {
    add: "Warm-up",
    short: "Warm",
    remove: "Remove warm-up set",
    drop: "Remove",
    title: (n: number) => `Warm-up ${n}`,
    complete: (weight: string | null, reps: number) =>
      weight ? `Log warm-up · ${weight} × ${reps}` : `Log warm-up · ${reps} reps`,
  },
  swap: {
    button: "Swap exercise",
    title: "Swap exercise",
    hint: (muscle: string) =>
      `Other ${muscle} exercises. Only changes this workout, not your plan.`,
    empty: "No other exercises for this muscle.",
  },
  list: {
    title: "Exercises",
    hint: "Machine taken? Hold and drag to change the order, or tap to jump.",
    now: "Now, ",
    add: "Add exercise",
    addHint: "Search the whole catalog. It only changes this workout, not your plan.",
  },
  finishSheet: {
    doneTitle: "Nice work! Ready to finish?",
    earlyTitle: "Finish early?",
    doneText: "Every planned set is done. Save it to your history.",
    earlyText: (sets: number) =>
      `${sets} ${sets === 1 ? "set" : "sets"} left in this workout. Only the sets you did will be saved.`,
    time: "Time",
    sets: "Sets",
    volume: "Volume",
    saveFailed:
      "Couldn't save your workout. Check your connection and try again. Your sets are still here.",
    notYet: "Not yet",
    suspect: {
      short: "This workout lasted under a minute. Was it a test?",
      duplicate: "This looks like the workout you saved a few hours ago.",
      saveAnyway: "Save anyway",
      discard: "Discard workout",
    },
    keepTraining: "Keep training",
    feeling: {
      title: "How did you feel today?",
      labels: ["", "Awful", "Tired", "Normal", "Good", "Great"],
      notesLabel: "Workout notes",
      notesPlaceholder: "Sleep, energy, pain, stress... (optional, the coach reads it)",
    },
    free: {
      nameLabel: "Workout name",
      saveTemplate: "Save as a workout",
      saveTemplateHint: "It shows up in your workouts to repeat next time.",
    },
  },
  summary: {
    complete: (name: string) => `${name} complete`,
    savedOffline:
      "No connection. Your workout is saved on this phone and will sync on its own.",
    allDone: "Every set done. That's how progress is built.",
    showedUp: "You showed up and put in the work.",
    lifted: (unit: string) => `${unit} lifted`,
    comparison: (count: number, thing: "elephant" | "car" | "piano") => {
      const names = {
        elephant: ["elephant", "elephants"],
        car: ["car", "cars"],
        piano: ["grand piano", "grand pianos"],
      }[thing];
      return `That's like lifting ${count} ${count === 1 ? names[0] : names[1]}.`;
    },
    vsLastTime: (value: string) => `${value} vs last time`,
    firstTime: (name: string) =>
      `Your first ${name}. This is your baseline to beat.`,
    duration: "Duration",
    sets: "Sets",
    exercises: "Exercises",
    comparedTo: (name: string) => `Compared to your last ${name}`,
    volume: "Volume",
    time: "Time",
    same: "Same",
    minutes: (minutes: number, faster: boolean) =>
      `${minutes} min ${faster ? "faster" : "longer"}`,
    newPrs: (count: number) => (count === 1 ? "New PR!" : `${count} new PRs!`),
    workoutThisWeek: (n: number) => {
      const lastTwo = n % 100;
      const suffix =
        lastTwo >= 11 && lastTwo <= 13 ? "th"
        : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ??
          "th";
      return `${n}${suffix} workout this week`;
    },
    goalMet: "Weekly goal done!",
    toGoal: (n: number) =>
      `${n} more ${n === 1 ? "workout" : "workouts"} to hit your weekly goal.`,
    startStreak: "Train again next week to start a streak.",
    streak: (weeks: number) => `${weeks}-week streak. Keep it going!`,
    bestSet: "Best set",
    musclesWorked: "Muscles worked",
    nextTime: "Next time",
  },
};

const pt: typeof en = {
  defaultName: "Treino",
  notFound: "Treino não encontrado",
  loading: "Preparando seu treino",
  loadingHint: "Carregando seus exercícios e metas",
  loadFailed: "Não foi possível carregar o treino",
  noExercises: "Este treino não tem exercícios",
  noExercisesHint: "Adicione exercícios ao treino para poder iniciá-lo.",
  free: {
    name: "Treino livre",
    emptyTitle: "O que você vai treinar hoje?",
    emptyHint: "Adicione os exercícios na hora. No final você dá um nome e salva como treino, se quiser.",
    addFirst: "Adicionar primeiro exercício",
    addNext: "Adicionar próximo exercício",
    templateFailed:
      "Não foi possível salvar como treino. Confira sua conexão, ou desmarque a opção para só concluir.",
  },
  pending: {
    title: "Treino em andamento",
    message: (name: string | undefined) =>
      `Você não terminou ${name ?? "seu último treino"}. Começar um novo vai descartar as séries dele.`,
    startNew: "Começar novo",
    resume: (name: string | undefined) =>
      name ? `Continuar ${name}` : "Continuar",
  },
  notification: {
    nextSet: (name: string, set: number) => `Próximo: ${name}, série ${set}`,
    nextSetGeneric: "Hora da próxima série.",
  },
  header: {
    setsProgress: (done: number, planned: number) =>
      `${done} de ${planned} séries`,
    finish: "Concluir",
    exerciseOf: (index: number, total: number) =>
      `Exercício ${index} de ${total}`,
    allExercises: "Todos os exercícios",
    howTo: "Como fazer",
  },
  target: (muscle: string, sets: number, reps: number) =>
    `${muscle}, meta de ${sets} séries de ${reps}`,
  targetAt: (weight: string) => ` com ${weight}`,
  targetRest: (rest: string) => `, descanso ${rest}`,
  setChip: (number: number) => `Série ${number}`,
  repsChip: (reps: number) => `${reps} reps`,
  newPr: "Novo PR!",
  rest: {
    title: "Descanso",
    skip: "Pular",
    next: (name: string) => `Próximo: ${name}`,
    lastSetDone: "Última série feita",
    nextSet: (set: number, weight: string, reps: number) =>
      `Próxima: série ${set} · ${weight} × ${reps}`,
  },
  use: "Usar",
  allSetsDone: "Todas as séries feitas, toque em + para adicionar",
  setOf: (set: number, total: number) => `Série ${set} de ${total}`,
  lastTime: (weight: string, reps: number) =>
    `Última vez: ${weight} × ${reps}`,
  firstTime: "Primeira vez fazendo este exercício",
  weight: "Carga",
  extraWeight: "Carga extra",
  reps: "Reps",
  lastSession: (sets: string) => `Último treino: ${sets}`,
  notes: {
    add: "Adicionar nota",
    title: "Nota",
    placeholder: "Altura do banco, pegada, como foi...",
    lastTime: (date: string) => `Nota de ${date}`,
  },
  effortPrompt: {
    labels: { 6: "Fácil", 7: "Firme", 8: "Bom", 9: "Pesado", 10: "Máximo" },
    hints: {
      6: "sobram 4+ reps",
      7: "sobram 3",
      8: "sobram umas 2",
      9: "sobra 1 rep",
      10: "não sobra nada",
    },
  },
  setFlag: {
    assisted: "Ajuda",
    cheat: "Roubo",
    partial: "Meia rep",
    lastReps: (count: number, reps: number) =>
      count === 1 ? `Última rep de ${reps}` : `Últimas ${count} reps de ${reps}`,
    wholeSet: "Série toda",
    fewer: "Menos reps",
    more: "Mais reps",
  },
  completedSets: "Séries feitas",
  undoLast: "Desfazer última",
  upNext: "A seguir",
  finishWorkout: "Concluir treino",
  nextExercise: "Próximo exercício",
  completeSet: (weight: string | null, reps: number) =>
    weight ? `Concluir série · ${weight} × ${reps}` : `Concluir série · ${reps} reps`,
  skipExercise: "Pular exercício",
  discard: {
    title: "Descartar treino?",
    message: "As séries deste treino não serão salvas.",
    confirm: "Descartar",
    cancel: "Continuar treinando",
  },
  guide: {
    targets: "Trabalha",
    alsoWorks: (muscles: string) => `, também trabalha ${muscles}`,
    helps: "Ajuda",
    main: "Principal",
    videoSoon: "Vídeo em breve",
    setup: "Preparação",
    movement: "Movimento",
    mistakes: "Erros comuns",
    comingSoon: "O passo a passo deste exercício chega em breve.",
    gotIt: "Entendi",
  },
  warmup: {
    add: "Aquecimento",
    short: "Aq.",
    remove: "Remover série de aquecimento",
    drop: "Remover",
    title: (n: number) => `Aquecimento ${n}`,
    complete: (weight: string | null, reps: number) =>
      weight ? `Registrar aquecimento · ${weight} × ${reps}` : `Registrar aquecimento · ${reps} reps`,
  },
  swap: {
    button: "Trocar exercício",
    title: "Trocar exercício",
    hint: (muscle: string) =>
      `Outros exercícios de ${muscle}. Muda só este treino, não o seu plano.`,
    empty: "Não há outros exercícios para este músculo.",
  },
  list: {
    title: "Exercícios",
    hint: "Aparelho ocupado? Segure e arraste para mudar a ordem, ou toque para pular.",
    now: "Agora, ",
    add: "Adicionar exercício",
    addHint: "Busque no catálogo inteiro. Muda só este treino, não o seu plano.",
  },
  finishSheet: {
    doneTitle: "Mandou bem! Pronto para concluir?",
    earlyTitle: "Concluir antes?",
    doneText: "Todas as séries planejadas foram feitas. Salve no seu histórico.",
    earlyText: (sets: number) =>
      `${sets === 1 ? "Falta 1 série" : `Faltam ${sets} séries`} neste treino. Só as séries que você fez serão salvas.`,
    time: "Tempo",
    sets: "Séries",
    volume: "Volume",
    saveFailed:
      "Não foi possível salvar seu treino. Confira sua conexão e tente de novo. Suas séries continuam aqui.",
    notYet: "Ainda não",
    suspect: {
      short: "Este treino durou menos de um minuto. Foi um teste?",
      duplicate: "Parece o treino que você salvou há poucas horas.",
      saveAnyway: "Salvar mesmo assim",
      discard: "Descartar treino",
    },
    keepTraining: "Continuar treinando",
    feeling: {
      title: "Como você estava hoje?",
      labels: ["", "Péssimo", "Cansado", "Normal", "Bem", "Ótimo"],
      notesLabel: "Notas do treino",
      notesPlaceholder: "Sono, energia, dor, estresse... (opcional, o coach lê)",
    },
    free: {
      nameLabel: "Nome do treino",
      saveTemplate: "Salvar como treino",
      saveTemplateHint: "Aparece nos seus treinos para repetir da próxima vez.",
    },
  },
  summary: {
    complete: (name: string) => `${name} concluído`,
    savedOffline:
      "Sem conexão. Seu treino está salvo neste celular e será enviado sozinho.",
    allDone: "Todas as séries feitas. É assim que se evolui.",
    showedUp: "Você apareceu e fez o trabalho.",
    lifted: (unit: string) => `${unit} levantados`,
    comparison: (count: number, thing: "elephant" | "car" | "piano") => {
      const names = {
        elephant: ["elefante", "elefantes"],
        car: ["carro", "carros"],
        piano: ["piano de cauda", "pianos de cauda"],
      }[thing];
      return `É como levantar ${count} ${count === 1 ? names[0] : names[1]}.`;
    },
    vsLastTime: (value: string) => `${value} vs última vez`,
    firstTime: (name: string) =>
      `Seu primeiro ${name}. Esta é a sua base para superar.`,
    duration: "Duração",
    sets: "Séries",
    exercises: "Exercícios",
    comparedTo: (name: string) => `Comparado ao seu último ${name}`,
    volume: "Volume",
    time: "Tempo",
    same: "Igual",
    minutes: (minutes: number, faster: boolean) =>
      `${minutes} min ${faster ? "mais rápido" : "mais longo"}`,
    newPrs: (count: number) => (count === 1 ? "Novo PR!" : `${count} novos PRs!`),
    workoutThisWeek: (n: number) => `${n}º treino da semana`,
    goalMet: "Meta da semana batida!",
    toGoal: (n: number) =>
      `Falta${n === 1 ? "" : "m"} ${n} ${n === 1 ? "treino" : "treinos"} para bater a meta da semana.`,
    startStreak: "Treine de novo na próxima semana para começar uma sequência.",
    streak: (weeks: number) =>
      `${weeks} semanas seguidas. Continue assim!`,
    bestSet: "Melhor série",
    musclesWorked: "Músculos trabalhados",
    nextTime: "Na próxima vez",
  },
};

export default { en, pt };
