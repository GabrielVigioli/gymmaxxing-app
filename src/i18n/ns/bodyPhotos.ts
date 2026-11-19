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
  tooLarge: "This photo is too large (max 10 MB).",
  notJpeg: "Only JPEG photos are supported. Take a photo or pick a JPEG.",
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
  tooLarge: "Essa foto é grande demais (máx. 10 MB).",
  notJpeg: "Só fotos JPEG são aceitas. Tire uma foto ou escolha um JPEG.",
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
};

export default { en, pt };
