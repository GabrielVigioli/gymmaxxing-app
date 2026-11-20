const en = {
  title: "Progress photos",
  subtitle: "Private photos of your physique, only you can see them.",
  loadFailed: "Couldn't load your photos",
  emptyTitle: "No photos yet",
  emptyText:
    "Take a photo every few weeks in the same pose and light. Side by side, they show changes the scale and the mirror miss.",
  add: "Add photo",
  camera: "Take photo",
  library: "Choose from gallery",
  addTitle: "New photo",
  date: "Date",
  saving: "Saving...",
  saveFailed: "Couldn't save the photo. Check your connection and try again.",
  denied: "Allow access in your phone settings to add photos.",
  uploading: (current: number, total: number) => `Sending ${current} of ${total}...`,
  uploadFailed: (count: number) =>
    `${count} ${count === 1 ? "photo wasn't" : "photos weren't"} saved. Check your connection and try again.`,
  skipped: (count: number) =>
    `${count} ${count === 1 ? "photo was" : "photos were"} skipped: only JPEG up to 10 MB.`,
  changeDate: "Change date",
  deleteTitle: "Delete photo?",
  deleteMessage: "The photo is deleted for good.",
  deleteFailed: "Couldn't delete the photo. Try again.",
  compare: "Compare",
  compareHint: "Pick two photos to compare",
  cancelCompare: "Cancel",
  daysBetween: (days: number) =>
    days === 0 ? "Same day" : `${days} ${days === 1 ? "day" : "days"} apart`,
  photoCount: (count: number) => `${count} ${count === 1 ? "photo" : "photos"}`,
  pose: "Pose (optional)",
  guideTitle: "How to take good photos",
  guideText:
    "Same place, light and distance every time. Camera at chest height, whole body in frame. Tight or training clothes, plain background, no filters. Repeat the same poses so the photos (and Claude) can compare them.",
  poses: {
    front: { name: "Front, relaxed", tip: "Face the camera, arms loose, feet shoulder-width apart. Don't flex or suck in your belly." },
    side: { name: "Side, relaxed", tip: "Turn sideways, arms loose. Shows posture, chest, belly and glutes." },
    back: { name: "Back, relaxed", tip: "Back to the camera, arms loose. Shows back width and left/right balance." },
    doubleBiceps: { name: "Front double biceps", tip: "Arms bent at shoulder height, fists up, flexing. Shows arms and shoulders." },
    latSpread: { name: "Front lat spread", tip: "Hands on your waist, push the elbows forward and spread your lats. Shows the V-taper." },
    sideChest: { name: "Side chest", tip: "Side to the camera, hands clasped below the chest, pushing the chest up. Shows chest thickness and arms." },
    backDoubleBiceps: { name: "Back double biceps", tip: "Back to the camera, arms like the front double biceps, one calf flexed. Shows back detail and legs." },
    absThigh: { name: "Abs and thigh", tip: "Hands behind your head, one leg forward, flex abs and thigh. Shows abs, obliques and quads." },
    legs: { name: "Front legs", tip: "Hands on your hips, one leg slightly forward, flex thighs and calves. Shows quads, adductors and calves." },
  },
};

const pt: typeof en = {
  title: "Fotos do shape",
  subtitle: "Fotos privadas do seu físico, só você vê.",
  loadFailed: "Não foi possível carregar suas fotos",
  emptyTitle: "Nenhuma foto ainda",
  emptyText:
    "Tire uma foto a cada poucas semanas, na mesma pose e luz. Lado a lado, elas mostram mudanças que a balança e o espelho não mostram.",
  add: "Adicionar foto",
  camera: "Tirar foto",
  library: "Escolher da galeria",
  addTitle: "Nova foto",
  date: "Data",
  saving: "Salvando...",
  saveFailed: "Não foi possível salvar a foto. Confira sua conexão e tente de novo.",
  denied: "Libere o acesso nas configurações do celular para adicionar fotos.",
  uploading: (current: number, total: number) => `Enviando ${current} de ${total}...`,
  uploadFailed: (count: number) =>
    `${count} ${count === 1 ? "foto não foi salva" : "fotos não foram salvas"}. Confira sua conexão e tente de novo.`,
  skipped: (count: number) =>
    `${count} ${count === 1 ? "foto ficou" : "fotos ficaram"} de fora: só JPEG de até 10 MB.`,
  changeDate: "Mudar data",
  deleteTitle: "Apagar foto?",
  deleteMessage: "A foto é apagada de vez.",
  deleteFailed: "Não foi possível apagar a foto. Tente de novo.",
  compare: "Comparar",
  compareHint: "Escolha duas fotos para comparar",
  cancelCompare: "Cancelar",
  daysBetween: (days: number) =>
    days === 0 ? "Mesmo dia" : `${days} ${days === 1 ? "dia" : "dias"} de diferença`,
  photoCount: (count: number) => `${count} ${count === 1 ? "foto" : "fotos"}`,
  pose: "Pose (opcional)",
  guideTitle: "Como tirar boas fotos",
  guideText:
    "Mesmo lugar, mesma luz e mesma distância toda vez. Câmera na altura do peito, corpo inteiro no quadro. Roupa justa ou de treino, fundo liso, sem filtro. Repita as mesmas poses para as fotos (e o Claude) poderem comparar.",
  poses: {
    front: { name: "Frente, relaxado", tip: "De frente, braços soltos, pés na largura dos ombros. Sem contrair nem encolher a barriga." },
    side: { name: "Lado, relaxado", tip: "De perfil, braços soltos. Mostra postura, peito, barriga e glúteos." },
    back: { name: "Costas, relaxado", tip: "De costas, braços soltos. Mostra a largura das costas e o equilíbrio entre os lados." },
    doubleBiceps: { name: "Duplo bíceps de frente", tip: "Braços dobrados na altura dos ombros, punhos para cima, contraindo. Mostra braços e ombros." },
    latSpread: { name: "Abertura de dorsais", tip: "Mãos na cintura, leve os cotovelos para frente e abra as dorsais. Mostra o V das costas." },
    sideChest: { name: "Peitoral de lado", tip: "De lado, mãos juntas abaixo do peito, empurrando o peito para cima. Mostra a espessura do peito e os braços." },
    backDoubleBiceps: { name: "Duplo bíceps de costas", tip: "De costas, braços como no duplo bíceps de frente, uma panturrilha contraída. Mostra o detalhe das costas e as pernas." },
    absThigh: { name: "Abdominal e coxa", tip: "Mãos atrás da cabeça, uma perna à frente, contraia abdômen e coxa. Mostra abdômen, oblíquos e quadríceps." },
    legs: { name: "Pernas de frente", tip: "Mãos no quadril, uma perna levemente à frente, contraia coxas e panturrilhas. Mostra quadríceps, adutores e panturrilhas." },
  },
};

export default { en, pt };
