const en = {
  steps: [
    {
      title: "Which language do you prefer?",
      helper: "You can change it anytime in your profile.",
    },
    {
      title: "Which units do you use?",
      helper: "You can switch anytime in your profile.",
    },
    {
      title: "What's your sex?",
      helper: "Strength standards differ, so this keeps comparisons fair.",
    },
    {
      title: "How old are you?",
      helper: "Age changes how fast you recover and progress.",
    },
    {
      title: "How tall are you?",
      helper: "Used together with your weight for strength levels.",
    },
    {
      title: "How much do you weigh?",
      helper: "Strength levels compare what you lift to your bodyweight.",
    },
    {
      title: "Your body measurements",
      helper:
        "Optional. Fill in only what you want, or leave it blank. You can add or update these anytime in the Progress tab.",
    },
    {
      title: "Choose your username",
      helper:
        "Friends find you by it. 3 to 20 characters: letters, numbers and underscore.",
    },
  ],
  saveFailed: "Couldn't save your profile. Check your connection.",
  stepOf: (step: number, total: number) => `Step ${step} of ${total}`,
  metric: "Kilograms & centimeters",
  imperial: "Pounds & feet",
  male: "Male",
  female: "Female",
  years: "years",
  editTitle: "Edit profile",
  aboutYou: "Tell us about you",
  editHint: "Changes to units apply to the whole app.",
  aboutHint:
    "We use this to estimate your strength level and track your progress. You can change it later in your profile.",
  name: "Name",
  namePlaceholder: "Your name",
  units: "Units",
  language: "Language",
  sex: "Sex",
  age: "Age",
  height: "Height",
  weight: "Weight",
  pickSex: "Pick your sex to continue.",
  enterName: "Enter your name to continue.",
  continue: "Continue",
  skipForNow: "Skip for now",
};

const pt: typeof en = {
  steps: [
    {
      title: "Qual idioma você prefere?",
      helper: "Você pode mudar quando quiser no seu perfil.",
    },
    {
      title: "Quais unidades você usa?",
      helper: "Você pode trocar quando quiser no seu perfil.",
    },
    {
      title: "Qual é o seu sexo?",
      helper: "Os padrões de força mudam, então isso deixa as comparações justas.",
    },
    {
      title: "Quantos anos você tem?",
      helper: "A idade muda a velocidade de recuperação e evolução.",
    },
    {
      title: "Qual é a sua altura?",
      helper: "Usada junto com seu peso nos níveis de força.",
    },
    {
      title: "Quanto você pesa?",
      helper: "Os níveis de força comparam o que você levanta com seu peso.",
    },
    {
      title: "Suas medidas corporais",
      helper:
        "Opcional. Preencha só o que quiser, ou deixe em branco. Você pode adicionar ou atualizar quando quiser na aba Progresso.",
    },
    {
      title: "Escolha seu username",
      helper:
        "Seus amigos te encontram por ele. De 3 a 20 caracteres: letras, números e underscore.",
    },
  ],
  saveFailed: "Não foi possível salvar seu perfil. Confira sua conexão.",
  stepOf: (step: number, total: number) => `Passo ${step} de ${total}`,
  metric: "Quilos e centímetros",
  imperial: "Libras e pés",
  male: "Masculino",
  female: "Feminino",
  years: "anos",
  editTitle: "Editar perfil",
  aboutYou: "Conte sobre você",
  editHint: "Mudanças de unidade valem para o app todo.",
  aboutHint:
    "Usamos isso para estimar seu nível de força e acompanhar seu progresso. Você pode mudar depois no seu perfil.",
  name: "Nome",
  namePlaceholder: "Seu nome",
  units: "Unidades",
  language: "Idioma",
  sex: "Sexo",
  age: "Idade",
  height: "Altura",
  weight: "Peso",
  pickSex: "Escolha seu sexo para continuar.",
  enterName: "Digite seu nome para continuar.",
  continue: "Continuar",
  skipForNow: "Pular por agora",
};

export default { en, pt };
