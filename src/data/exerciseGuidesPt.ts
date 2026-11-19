import { ExerciseGuide } from "@/types/exerciseGuide";

// Passo a passo em português, com as mesmas chaves (nome em inglês) de
// exerciseGuides.ts
const g = (
  setup: string[],
  movement: string[],
  mistakes: string[],
): ExerciseGuide => ({ setup, movement, mistakes });

export const guidesPt: Record<string, ExerciseGuide> = {
  // Peito
  "Bench Press": g(
    [
      "Deite no banco com os olhos logo abaixo da barra.",
      "Segure a barra um pouco mais aberta que a largura dos ombros.",
      "Leve as escápulas para trás e para baixo, com os pés apoiados no chão.",
    ],
    [
      "Tire a barra do suporte e segure-a sobre os ombros com os braços estendidos.",
      "Desça com controle até o meio do peito.",
      "Empurre de volta até estender os braços, sem quicar.",
    ],
    [
      "Abrir os cotovelos totalmente para os lados. Mantenha-os em cerca de 45°.",
      "Tirar o quadril do banco para empurrar mais peso.",
      "Quicar a barra no peito.",
    ],
  ),
  "Incline Bench Press": g(
    [
      "Regule o banco em cerca de 30°; mais inclinado vira desenvolvimento de ombro.",
      "Segure a barra um pouco mais aberta que a largura dos ombros.",
      "Junte as escápulas e firme os pés no chão.",
    ],
    [
      "Tire a barra do suporte e segure-a sobre a parte de cima do peito.",
      "Desça com controle até logo abaixo das clavículas.",
      "Empurre para cima e um pouco para trás até estender os braços.",
    ],
    [
      "Deixar o banco inclinado demais, e os ombros fazem a maior parte do trabalho.",
      "Deixar a barra descer em direção à barriga.",
      "Perder o arco e jogar os ombros para frente no alto.",
    ],
  ),
  "Dumbbell Bench Press": g(
    [
      "Sente com os halteres sobre as coxas, deite e suba-os com a ajuda dos joelhos.",
      "Segure-os sobre o peito, com as palmas viradas para os pés.",
      "Leve as escápulas para trás e mantenha os pés apoiados.",
    ],
    [
      "Desça os halteres ao lado do peito, com os cotovelos em cerca de 45°.",
      "Desça até sentir o peito alongar.",
      "Empurre para cima e um pouco para dentro até estender os braços.",
    ],
    [
      "Descer demais e forçar a frente dos ombros.",
      "Bater um halter no outro no alto.",
      "Abrir os cotovelos totalmente para os lados.",
    ],
  ),
  "Incline Dumbbell Press": g(
    [
      "Regule o banco em cerca de 30° e sente com os halteres sobre as coxas.",
      "Deite e leve-os sobre a parte de cima do peito.",
      "Mantenha as escápulas unidas e os pés firmes.",
    ],
    [
      "Desça os halteres ao lado da parte de cima do peito.",
      "Pause de leve no alongamento.",
      "Empurre até os braços ficarem estendidos acima dos ombros.",
    ],
    [
      "Usar o banco inclinado demais.",
      "Encolher os ombros em direção às orelhas.",
      "Encurtar a amplitude embaixo.",
    ],
  ),
  "Machine Chest Press": g(
    [
      "Regule o banco para as pegadas ficarem na altura do meio do peito.",
      "Sente com as costas apoiadas no encosto.",
      "Segure as pegadas com os punhos retos.",
    ],
    [
      "Empurre as pegadas para frente até os braços ficarem quase estendidos.",
      "Volte devagar até sentir o peito alongar.",
      "Mantenha as escápulas no encosto o tempo todo.",
    ],
    [
      "Banco baixo ou alto demais, o que joga o trabalho para os ombros.",
      "Travar os cotovelos com força no final.",
      "Deixar as placas baterem entre as repetições.",
    ],
  ),
  "Chest Fly": g(
    [
      "Deite num banco reto com um halter em cada mão sobre o peito.",
      "Vire as palmas uma para a outra.",
      "Mantenha os cotovelos levemente dobrados e fixos assim.",
    ],
    [
      "Abra os braços em arco até sentir o peito alongar.",
      "Pare quando os cotovelos chegarem mais ou menos na altura do banco.",
      "Suba os halteres no mesmo arco, contraindo o peito.",
    ],
    [
      "Dobrar mais os cotovelos na descida e transformar em supino.",
      "Usar carga demais e alongar demais os ombros.",
      "Descer rápido demais.",
    ],
  ),
  "Pec Deck": g(
    [
      "Regule o banco para as pegadas ficarem na altura do peito.",
      "Sente com as costas apoiadas no encosto.",
      "Segure as pegadas com os cotovelos levemente dobrados.",
    ],
    [
      "Junte as pegadas na frente do peito.",
      "Contraia o peito por um segundo.",
      "Abra devagar até sentir o alongamento.",
    ],
    [
      "Empurrar com as mãos em vez de abraçar com os braços.",
      "Deixar os ombros saírem do encosto para frente.",
      "Deixar o peso puxar você para trás demais.",
    ],
  ),
  "Cable Crossover": g(
    [
      "Coloque as duas polias no alto e segure uma pegada em cada mão.",
      "Dê um passo à frente, com um pé na frente do outro, e incline o tronco um pouco.",
      "Mantenha os cotovelos levemente dobrados.",
    ],
    [
      "Traga as mãos para baixo e junte-as na frente do quadril.",
      "Contraia o peito embaixo.",
      "Deixe os braços abrirem devagar até sentir o alongamento.",
    ],
    [
      "Usar o corpo e o embalo para mover o peso.",
      "Dobrar os cotovelos e transformar em supino.",
      "Deixar os cabos puxarem os braços para trás de uma vez.",
    ],
  ),
  "Push Up": g(
    [
      "Apoie as mãos um pouco mais abertas que os ombros.",
      "Estenda as pernas e mantenha o corpo em linha reta.",
      "Contraia o abdômen e os glúteos.",
    ],
    [
      "Desça o peito em direção ao chão, com os cotovelos em cerca de 45°.",
      "Desça até o peito ficar logo acima do chão.",
      "Empurre de volta até estender os braços.",
    ],
    [
      "Deixar o quadril cair ou subir demais.",
      "Abrir os cotovelos totalmente para os lados.",
      "Fazer meias repetições.",
    ],
  ),
  "Chest Dip": g(
    [
      "Segure as barras e suba até estender os braços.",
      "Incline o tronco um pouco para frente.",
      "Dobre os joelhos e cruze os tornozelos se precisar.",
    ],
    [
      "Desça até os ombros ficarem um pouco abaixo dos cotovelos.",
      "Mantenha a inclinação para frente na descida.",
      "Empurre de volta até estender os braços.",
    ],
    [
      "Descer demais e forçar a frente dos ombros.",
      "Encolher os ombros em direção às orelhas.",
      "Balançar o corpo para sair de baixo.",
    ],
  ),

  // Costas
  "Lat Pulldown": g(
    [
      "Regule o apoio das coxas para travar as pernas.",
      "Segure a barra um pouco mais aberta que a largura dos ombros.",
      "Sente com o tronco reto e levemente inclinado para trás.",
    ],
    [
      "Puxe os cotovelos para baixo, em direção às costelas.",
      "Traga a barra até a parte de cima do peito.",
      "Deixe subir devagar até estender os braços.",
    ],
    [
      "Inclinar muito para trás e transformar em remada.",
      "Puxar a barra por trás da nuca.",
      "Usar o corpo para dar embalo e descer o peso.",
    ],
  ),
  "Pull Up": g(
    [
      "Segure a barra um pouco mais aberta que os ombros, com as palmas para frente.",
      "Fique pendurado com os braços estendidos e o abdômen firme.",
      "Afaste os ombros das orelhas antes de começar.",
    ],
    [
      "Puxe os cotovelos para baixo, em direção às costelas.",
      "Suba até o queixo passar da barra.",
      "Desça com controle até ficar totalmente pendurado.",
    ],
    [
      "Dar impulso ou balançar as pernas.",
      "Não descer até estender totalmente os braços.",
      "Esticar o queixo em vez de levar o peito até a barra.",
    ],
  ),
  "Chin Up": g(
    [
      "Segure a barra na largura dos ombros, com as palmas viradas para você.",
      "Fique pendurado com os braços estendidos e o abdômen firme.",
      "Abaixe os ombros antes de começar.",
    ],
    [
      "Puxe o peito em direção à barra.",
      "Suba até o queixo passar da barra.",
      "Desça devagar até ficar totalmente pendurado.",
    ],
    [
      "Balançar ou chutar para subir.",
      "Meias repetições, sem estender os braços embaixo.",
      "Deixar os ombros irem para frente no alto.",
    ],
  ),
  "Seated Cable Row": g(
    [
      "Sente com os pés na plataforma e os joelhos levemente dobrados.",
      "Segure a pegada e sente com a coluna reta.",
      "Comece com os braços estendidos e os ombros soltos para frente.",
    ],
    [
      "Puxe a pegada até a parte de baixo das costelas, com os cotovelos junto ao corpo.",
      "Junte as escápulas no final.",
      "Deixe os braços voltarem devagar até estenderem.",
    ],
    [
      "Balançar o tronco para frente e para trás para mover o peso.",
      "Arredondar a lombar.",
      "Encolher os ombros enquanto puxa.",
    ],
  ),
  "Barbell Row": g(
    [
      "Fique com os pés na largura do quadril e segure a barra logo por fora das pernas.",
      "Incline o tronco pelo quadril até uns 45° ou mais baixo.",
      "Mantenha as costas retas e os joelhos levemente dobrados.",
    ],
    [
      "Puxe a barra até a parte de baixo do peito ou de cima da barriga.",
      "Junte as escápulas no alto.",
      "Desça com controle até estender os braços.",
    ],
    [
      "Ficar mais em pé a cada repetição.",
      "Arredondar as costas.",
      "Dar tranco com o quadril para subir o peso.",
    ],
  ),
  "Dumbbell Row": g(
    [
      "Apoie um joelho e a mão do mesmo lado num banco.",
      "Segure o halter na outra mão, com o braço estendido.",
      "Mantenha as costas retas e paralelas ao chão.",
    ],
    [
      "Puxe o halter em direção ao quadril, com o cotovelo junto ao corpo.",
      "Contraia as costas no alto.",
      "Desça devagar até estender o braço.",
    ],
    [
      "Girar o tronco para levantar o peso.",
      "Puxar em direção ao ombro em vez do quadril.",
      "Deixar o halter cair rápido.",
    ],
  ),
  "T-Bar Row": g(
    [
      "Fique com a barra entre as pernas e segure a pegada.",
      "Incline o tronco pelo quadril, com as costas retas e os joelhos dobrados.",
      "Deixe o peso pendurado com os braços estendidos.",
    ],
    [
      "Puxe a pegada em direção ao peito.",
      "Junte as escápulas no alto.",
      "Desça com controle até estender os braços.",
    ],
    [
      "Levantar o tronco enquanto puxa.",
      "Arredondar a lombar.",
      "Usar peso demais e encurtar a amplitude.",
    ],
  ),
  Deadlift: g(
    [
      "Fique com a barra sobre o meio dos pés, pés na largura do quadril.",
      "Desça pelo quadril e segure a barra logo por fora das pernas.",
      "Deixe as costas retas, o peito aberto, e tire a folga da barra.",
    ],
    [
      "Empurre o chão com as pernas, mantendo a barra encostada nelas.",
      "Fique em pé levando o quadril para frente.",
      "Desça levando o quadril para trás e depois dobrando os joelhos.",
    ],
    [
      "Arredondar a lombar.",
      "Deixar a barra se afastar do corpo.",
      "Jogar o tronco para trás no alto.",
    ],
  ),
  "Back Extension": g(
    [
      "Ajuste o apoio logo abaixo do quadril para poder dobrar livremente.",
      "Prenda os pés embaixo do apoio dos tornozelos.",
      "Cruze os braços no peito.",
    ],
    [
      "Incline o tronco à frente pelo quadril, com as costas retas.",
      "Suba até o corpo ficar em linha reta.",
      "Contraia os glúteos no alto.",
    ],
    [
      "Passar da linha reta e arquear as costas no alto.",
      "Arredondar as costas na descida.",
      "Subir rápido com embalo.",
    ],
  ),
  "Dumbbell Shrug": g(
    [
      "Fique em pé com um halter em cada mão ao lado do corpo.",
      "Mantenha os braços estendidos e soltos.",
      "Olhe para frente.",
    ],
    [
      "Suba os ombros em linha reta em direção às orelhas.",
      "Segure no alto por um segundo.",
      "Desça devagar até embaixo.",
    ],
    [
      "Girar os ombros em círculo.",
      "Dobrar os cotovelos para ajudar.",
      "Fazer repetições curtas e quicadas.",
    ],
  ),
  "Barbell Shrug": g(
    [
      "Segure a barra na frente das coxas, com as mãos na largura dos ombros.",
      "Fique em pé com os braços estendidos.",
      "Mantenha o queixo reto.",
    ],
    [
      "Suba os ombros em linha reta em direção às orelhas.",
      "Segure no alto por um segundo.",
      "Desça devagar até embaixo.",
    ],
    [
      "Girar os ombros.",
      "Usar as pernas para dar impulso na barra.",
      "Inclinar a cabeça para frente.",
    ],
  ),

  // Ombros
  "Overhead Press": g(
    [
      "Segure a barra na altura das clavículas, com as mãos logo por fora dos ombros.",
      "Fique com os pés na largura do quadril e contraia os glúteos.",
      "Mantenha os cotovelos um pouco à frente da barra.",
    ],
    [
      "Empurre a barra reto para cima, tirando a cabeça do caminho.",
      "Estenda os braços acima da cabeça, com a barra sobre o meio dos pés.",
      "Desça com controle até as clavículas.",
    ],
    [
      "Inclinar o tronco para trás e transformar em supino inclinado.",
      "Empurrar a barra para frente em vez de reto para cima.",
      "Usar as pernas para subir a barra.",
    ],
  ),
  "Machine Shoulder Press": g(
    [
      "Regule o banco para as pegadas ficarem mais ou menos na altura dos ombros.",
      "Sente com as costas apoiadas no encosto.",
      "Segure as pegadas com os punhos retos.",
    ],
    [
      "Empurre as pegadas para cima até os braços ficarem quase estendidos.",
      "Desça devagar até a altura dos ombros.",
      "Mantenha as costas no encosto o tempo todo.",
    ],
    [
      "Tirar a lombar do encosto e arquear.",
      "Encurtar a amplitude embaixo.",
      "Travar os cotovelos com força no alto.",
    ],
  ),
  "Dumbbell Shoulder Press": g(
    [
      "Sente num banco com encosto, com os halteres na altura dos ombros.",
      "Palmas para frente, cotovelos um pouco à frente do corpo.",
      "Mantenha as costas no encosto.",
    ],
    [
      "Empurre os halteres para cima até estender os braços.",
      "Aproxime os halteres no alto, sem encostar um no outro.",
      "Desça devagar até a altura dos ombros.",
    ],
    [
      "Arquear as costas para empurrar mais peso.",
      "Descer só até a metade.",
      "Deixar os cotovelos irem para trás do corpo.",
    ],
  ),
  "Lateral Raise": g(
    [
      "Fique em pé com um halter em cada mão ao lado do corpo.",
      "Incline o tronco só um pouco para frente.",
      "Mantenha os cotovelos levemente dobrados.",
    ],
    [
      "Eleve os braços para os lados, puxando pelos cotovelos.",
      "Pare na altura dos ombros.",
      "Desça devagar, sem deixar cair.",
    ],
    [
      "Balançar o corpo para subir os halteres.",
      "Encolher os ombros em direção às orelhas.",
      "Usar carga demais, e o trapézio assume o movimento.",
    ],
  ),
  "Cable Lateral Raise": g(
    [
      "Coloque a polia no ponto mais baixo.",
      "Fique de lado e segure a pegada com a mão mais distante.",
      "Deixe o cabo cruzar na frente do corpo, com o cotovelo levemente dobrado.",
    ],
    [
      "Eleve o braço para o lado, puxando pelo cotovelo.",
      "Pare na altura do ombro.",
      "Desça devagar, cruzando de volta na frente do corpo.",
    ],
    [
      "Inclinar o corpo para longe para dar embalo.",
      "Encolher o ombro.",
      "Dobrar mais o cotovelo enquanto sobe.",
    ],
  ),
  "Face Pull": g(
    [
      "Coloque uma corda na polia mais ou menos na altura do rosto.",
      "Segure a corda com as palmas uma para a outra ou para baixo.",
      "Dê passos para trás até estender os braços.",
    ],
    [
      "Puxe a corda em direção ao rosto, abrindo as pontas.",
      "Termine com as mãos ao lado das orelhas e os cotovelos altos.",
      "Deixe voltar devagar até estender os braços.",
    ],
    [
      "Puxar até o peito com os cotovelos baixos.",
      "Inclinar o corpo para trás para mover mais peso.",
      "Usar um peso pesado demais para controlar.",
    ],
  ),
  "Reverse Fly": g(
    [
      "Incline o tronco à frente até ficar quase paralelo ao chão.",
      "Deixe os halteres pendurados abaixo do peito, com as palmas uma para a outra.",
      "Mantenha os cotovelos levemente dobrados.",
    ],
    [
      "Eleve os braços para os lados.",
      "Contraia a parte de trás dos ombros no alto.",
      "Desça devagar.",
    ],
    [
      "Levantar o tronco enquanto sobe os braços.",
      "Juntar demais as escápulas, e as costas assumem o movimento.",
      "Balançar pesos pesados.",
    ],
  ),
  "Reverse Pec Deck": g(
    [
      "Sente de frente para o encosto, com o peito apoiado nele.",
      "Ajuste as pegadas para os braços ficarem estendidos à frente.",
      "Segure as pegadas com os cotovelos levemente dobrados.",
    ],
    [
      "Abra os braços para os lados num arco amplo.",
      "Pare quando os braços ficarem alinhados com o corpo.",
      "Volte devagar.",
    ],
    [
      "Puxar com as mãos em vez de com os cotovelos.",
      "Tirar o peito do encosto e inclinar para trás.",
      "Deixar o peso voltar de uma vez para frente.",
    ],
  ),

  // Braços
  "Barbell Curl": g(
    [
      "Fique em pé segurando a barra na largura dos ombros, palmas para cima.",
      "Mantenha os cotovelos junto ao corpo.",
      "Contraia o abdômen.",
    ],
    [
      "Suba a barra em direção aos ombros.",
      "Contraia o bíceps no alto.",
      "Desça devagar até estender os braços.",
    ],
    [
      "Balançar o corpo para subir a barra.",
      "Levar os cotovelos para frente.",
      "Parar antes de estender os braços.",
    ],
  ),
  "Dumbbell Curl": g(
    [
      "Fique em pé com um halter em cada mão, palmas para frente.",
      "Mantenha os cotovelos junto ao corpo.",
      "Fique com a postura reta e o abdômen contraído.",
    ],
    [
      "Suba os halteres em direção aos ombros.",
      "Contraia no alto.",
      "Desça devagar até estender os braços.",
    ],
    [
      "Balançar os halteres para cima.",
      "Deixar os cotovelos irem para frente.",
      "Descer com pressa.",
    ],
  ),
  "Incline Dumbbell Curl": g(
    [
      "Regule o banco entre 45 e 60° e encoste as costas.",
      "Deixe os braços pendurados, estendidos atrás do corpo.",
      "Palmas para frente.",
    ],
    [
      "Suba os halteres sem levar os cotovelos para frente.",
      "Contraia no alto.",
      "Desça devagar até o alongamento completo.",
    ],
    [
      "Levar os cotovelos para frente para terminar a repetição.",
      "Tirar a cabeça e os ombros do banco.",
      "Usar carga demais para a posição alongada.",
    ],
  ),
  "Hammer Curl": g(
    [
      "Fique em pé com um halter em cada mão, palmas viradas para o corpo.",
      "Mantenha os cotovelos junto ao corpo.",
      "Contraia o abdômen.",
    ],
    [
      "Suba os halteres mantendo as palmas viradas para dentro.",
      "Pare quando os antebraços ficarem quase na vertical.",
      "Desça devagar.",
    ],
    [
      "Balançar os halteres.",
      "Girar os punhos enquanto sobe.",
      "Levar os cotovelos para frente.",
    ],
  ),
  "Preacher Curl": g(
    [
      "Sente com as axilas apoiadas no alto do banco Scott.",
      "Apoie a parte de trás dos braços reta no apoio.",
      "Segure a barra ou os halteres com as palmas para cima.",
    ],
    [
      "Suba o peso até os antebraços ficarem quase na vertical.",
      "Contraia o bíceps.",
      "Desça devagar até os braços ficarem quase estendidos.",
    ],
    [
      "Descer rápido até embaixo, o que força o cotovelo.",
      "Tirar os cotovelos do apoio.",
      "Usar carga demais para controlar a parte de baixo.",
    ],
  ),
  "Cable Curl": g(
    [
      "Coloque a polia no ponto mais baixo com uma barra reta.",
      "Fique perto da polia com as palmas para cima.",
      "Mantenha os cotovelos junto ao corpo.",
    ],
    [
      "Suba a barra em direção aos ombros.",
      "Contraia no alto.",
      "Desça devagar até estender os braços.",
    ],
    [
      "Inclinar o corpo para trás para mover o peso.",
      "Deixar os cotovelos irem para frente.",
      "Deixar as placas puxarem os braços para baixo de uma vez.",
    ],
  ),
  "Tricep Pushdown": g(
    [
      "Coloque a polia no alto com uma barra reta ou em V.",
      "Fique perto e segure a barra com as palmas para baixo.",
      "Deixe os cotovelos colados ao lado do corpo.",
    ],
    [
      "Empurre a barra para baixo até estender os braços.",
      "Contraia o tríceps embaixo.",
      "Deixe subir devagar até os antebraços passarem um pouco da horizontal.",
    ],
    [
      "Mover os cotovelos para frente e para trás.",
      "Debruçar sobre a barra para empurrar com o corpo.",
      "Deixar a barra subir alto demais.",
    ],
  ),
  "Rope Pushdown": g(
    [
      "Coloque a polia no alto com uma corda.",
      "Segure as pontas da corda com as palmas uma para a outra.",
      "Deixe os cotovelos colados ao lado do corpo.",
    ],
    [
      "Empurre a corda para baixo e abra as pontas embaixo.",
      "Contraia o tríceps.",
      "Deixe voltar devagar.",
    ],
    [
      "Mover os cotovelos.",
      "Debruçar sobre a corda.",
      "Parar antes de estender os braços.",
    ],
  ),
  "Overhead Tricep Extension": g(
    [
      "Segure um halter com as duas mãos acima da cabeça.",
      "Sente ou fique em pé com a postura reta e o abdômen contraído.",
      "Aponte os cotovelos para frente, não para os lados.",
    ],
    [
      "Desça o halter atrás da cabeça dobrando os cotovelos.",
      "Desça até sentir o tríceps alongar.",
      "Estenda os braços de volta.",
    ],
    [
      "Abrir muito os cotovelos para os lados.",
      "Arquear a lombar.",
      "Encurtar o alongamento.",
    ],
  ),
  "Skull Crusher": g(
    [
      "Deite num banco reto segurando uma barra W sobre o peito.",
      "Segure mais ou menos na largura dos ombros, palmas viradas para os pés.",
      "Incline os braços um pouco para trás, em direção à cabeça.",
    ],
    [
      "Dobre os cotovelos e desça a barra até a testa ou logo atrás dela.",
      "Mantenha os braços parados.",
      "Estenda os braços de volta.",
    ],
    [
      "Abrir os cotovelos.",
      "Mover os braços e transformar em pullover.",
      "Deixar a barra cair rápido em direção à cabeça.",
    ],
  ),
  "Close-Grip Bench Press": g(
    [
      "Deite no banco e segure a barra na largura dos ombros.",
      "Leve as escápulas para trás.",
      "Mantenha os pés apoiados no chão.",
    ],
    [
      "Desça a barra até a parte de baixo do peito, com os cotovelos junto ao corpo.",
      "Encoste de leve, sem quicar.",
      "Empurre até estender os braços.",
    ],
    [
      "Pegada fechada demais, o que força os punhos.",
      "Abrir os cotovelos.",
      "Quicar a barra no peito.",
    ],
  ),
  "Tricep Dip": g(
    [
      "Segure as barras e suba até estender os braços.",
      "Mantenha o tronco reto.",
      "Mantenha os cotovelos apontados para trás.",
    ],
    [
      "Desça até os cotovelos chegarem a uns 90°.",
      "Mantenha o corpo reto na descida.",
      "Empurre de volta até estender os braços.",
    ],
    [
      "Descer demais e forçar os ombros.",
      "Abrir os cotovelos.",
      "Balançar as pernas.",
    ],
  ),

  // Pernas
  "Barbell Squat": g(
    [
      "Apoie a barra na parte de cima das costas, não no pescoço.",
      "Fique com os pés mais ou menos na largura dos ombros, pontas um pouco para fora.",
      "Contraia o abdômen e respire fundo.",
    ],
    [
      "Sente para baixo e para trás, levando os joelhos para fora na direção dos pés.",
      "Desça até as coxas ficarem pelo menos paralelas ao chão.",
      "Suba empurrando o chão com o pé inteiro.",
    ],
    [
      "Deixar os joelhos caírem para dentro.",
      "Tirar os calcanhares do chão.",
      "Arredondar a lombar embaixo.",
    ],
  ),
  "Front Squat": g(
    [
      "Apoie a barra na frente dos ombros, com os cotovelos altos.",
      "Fique com os pés mais ou menos na largura dos ombros.",
      "Contraia o abdômen.",
    ],
    [
      "Agache reto para baixo, mantendo o peito e os cotovelos altos.",
      "Desça o máximo que conseguir com o tronco reto.",
      "Suba empurrando o chão com o pé inteiro.",
    ],
    [
      "Deixar os cotovelos caírem, e a barra rola para frente.",
      "Inclinar o tronco para frente.",
      "Deixar os joelhos caírem para dentro.",
    ],
  ),
  "Goblet Squat": g(
    [
      "Segure um halter ou kettlebell junto ao peito.",
      "Fique com os pés um pouco mais abertos que os ombros, pontas um pouco para fora.",
      "Mantenha o peito aberto.",
    ],
    [
      "Agache descendo entre os joelhos.",
      "Desça o máximo que conseguir com as costas retas.",
      "Suba empurrando o chão com o pé inteiro.",
    ],
    [
      "Deixar o peso puxar você para frente.",
      "Joelhos caindo para dentro.",
      "Calcanhares saindo do chão.",
    ],
  ),
  "Hack Squat": g(
    [
      "Fique com as costas apoiadas no encosto e os ombros sob as ombreiras.",
      "Coloque os pés na largura dos ombros, no meio da plataforma.",
      "Solte as travas de segurança.",
    ],
    [
      "Dobre os joelhos e desça com controle.",
      "Desça até as coxas ficarem pelo menos paralelas.",
      "Empurre de volta sem travar os joelhos com força.",
    ],
    [
      "Calcanhares saindo da plataforma.",
      "Lombar saindo do encosto.",
      "Joelhos caindo para dentro.",
    ],
  ),
  "Leg Press": g(
    [
      "Sente com as costas e o quadril apoiados no encosto.",
      "Coloque os pés na largura dos ombros, no meio da plataforma.",
      "Solte as travas de segurança.",
    ],
    [
      "Desça a plataforma dobrando os joelhos em direção ao peito.",
      "Pare antes de a lombar começar a sair do encosto.",
      "Empurre de volta sem travar os joelhos.",
    ],
    [
      "Travar os joelhos com força no alto.",
      "Deixar o quadril subir e a lombar arredondar.",
      "Fazer repetições curtas com peso demais.",
    ],
  ),
  "Leg Extension": g(
    [
      "Regule o encosto para os joelhos ficarem alinhados com o eixo da máquina.",
      "Coloque o apoio dos tornozelos logo acima dos pés.",
      "Segure as pegadas laterais.",
    ],
    [
      "Estenda as pernas até os joelhos ficarem quase travados.",
      "Contraia o quadríceps por um segundo.",
      "Desça devagar.",
    ],
    [
      "Chutar o peso para cima com embalo.",
      "Tirar o quadril do banco.",
      "Deixar o peso cair rápido.",
    ],
  ),
  "Walking Lunge": g(
    [
      "Fique em pé com halteres ao lado do corpo ou sem peso.",
      "Contraia o abdômen.",
      "Olhe para frente.",
    ],
    [
      "Dê um passo longo à frente e desça o joelho de trás em direção ao chão.",
      "Mantenha o joelho da frente alinhado com o pé.",
      "Empurre com o pé da frente e dê o próximo passo.",
    ],
    [
      "Dar passos curtos demais.",
      "Deixar o joelho da frente cair para dentro.",
      "Inclinar muito o tronco para frente.",
    ],
  ),
  "Bulgarian Split Squat": g(
    [
      "Fique de costas para um banco e apoie o peito de um pé nele, atrás de você.",
      "Leve o pé da frente para frente o suficiente para descer reto.",
      "Segure halteres ao lado do corpo se for usar peso.",
    ],
    [
      "Desça o joelho de trás em direção ao chão.",
      "Mantenha a maior parte do peso no pé da frente.",
      "Suba empurrando pelo calcanhar da frente.",
    ],
    [
      "Pé da frente perto demais, e o joelho avança muito.",
      "Empurrar com o pé de trás.",
      "Deixar o joelho da frente cair para dentro.",
    ],
  ),
  "Romanian Deadlift": g(
    [
      "Fique em pé segurando a barra na altura das coxas, pés na largura do quadril.",
      "Destrave um pouco os joelhos e mantenha assim.",
      "Leve os ombros para trás e contraia o abdômen.",
    ],
    [
      "Leve o quadril para trás e deslize a barra pelas pernas.",
      "Desça até sentir um alongamento forte nos posteriores, com as costas retas.",
      "Leve o quadril para frente para subir.",
    ],
    [
      "Arredondar as costas para descer mais.",
      "Dobrar mais os joelhos e transformar em agachamento.",
      "Deixar a barra se afastar das pernas.",
    ],
  ),
  "Leg Curl": g(
    [
      "Deite de barriga para baixo com o apoio logo acima dos calcanhares.",
      "Alinhe os joelhos com o eixo da máquina.",
      "Segure as pegadas e mantenha o quadril no banco.",
    ],
    [
      "Traga os calcanhares em direção aos glúteos.",
      "Contraia no alto.",
      "Desça devagar até as pernas ficarem quase estendidas.",
    ],
    [
      "Tirar o quadril do banco.",
      "Balançar o peso para cima.",
      "Deixar descer rápido.",
    ],
  ),
  "Seated Leg Curl": g(
    [
      "Regule o encosto para os joelhos ficarem alinhados com o eixo.",
      "Coloque o apoio de baixo logo acima dos calcanhares e trave o apoio das coxas.",
      "Segure as pegadas.",
    ],
    [
      "Puxe os calcanhares para baixo e para trás, sob o banco.",
      "Contraia embaixo.",
      "Deixe as pernas voltarem devagar.",
    ],
    [
      "Apoio das coxas frouxo, e você escorrega no banco.",
      "Inclinar o tronco para trás para ajudar.",
      "Deixar o peso voltar de uma vez.",
    ],
  ),
  "Nordic Curl": g(
    [
      "Ajoelhe num colchonete com os tornozelos presos por um parceiro ou uma barra.",
      "Mantenha o corpo reto dos joelhos até a cabeça.",
      "Deixe as mãos na frente do peito para se apoiar.",
    ],
    [
      "Incline o corpo para frente o mais devagar que conseguir, sem dobrar o quadril.",
      "Apoie-se com as mãos quando não aguentar mais.",
      "Dê um leve impulso e volte puxando com os posteriores.",
    ],
    [
      "Dobrar o quadril para facilitar.",
      "Cair rápido em vez de segurar a descida.",
      "Fazer repetições demais logo no começo; os posteriores vão ficar muito doloridos.",
    ],
  ),
  "Hip Thrust": g(
    [
      "Sente com a parte de cima das costas apoiada num banco e a barra sobre o quadril.",
      "Use uma proteção na barra e deixe os pés apoiados, na largura do quadril.",
      "Abaixe um pouco o queixo.",
    ],
    [
      "Empurre pelos calcanhares e suba o quadril.",
      "Pare quando o corpo ficar reto dos ombros aos joelhos.",
      "Contraia os glúteos e desça com controle.",
    ],
    [
      "Arquear a lombar no alto.",
      "Pés longe demais, e os posteriores assumem o movimento.",
      "Parar antes de estender totalmente o quadril.",
    ],
  ),
  "Hip Abduction": g(
    [
      "Sente na máquina com os apoios por fora dos joelhos.",
      "Sente reto e segure as pegadas.",
      "Comece com os joelhos juntos.",
    ],
    [
      "Abra os joelhos o máximo que conseguir.",
      "Segure por um segundo.",
      "Volte devagar.",
    ],
    [
      "Deixar o peso bater ao fechar.",
      "Fazer repetições curtas e quicadas.",
      "Balançar o corpo.",
    ],
  ),
  "Hip Adduction": g(
    [
      "Sente na máquina com os apoios por dentro dos joelhos.",
      "Ajuste uma abertura que alongue sem dor.",
      "Sente reto e segure as pegadas.",
    ],
    [
      "Feche os joelhos, apertando os apoios.",
      "Segure por um segundo.",
      "Abra devagar até o alongamento.",
    ],
    [
      "Começar com a abertura grande demais.",
      "Deixar os apoios abrirem de uma vez.",
      "Balançar o corpo para ajudar.",
    ],
  ),
  "Calf Raise": g(
    [
      "Fique com a ponta dos pés num degrau ou plataforma.",
      "Deixe os calcanhares para fora da borda.",
      "Mantenha os joelhos estendidos, sem travar.",
    ],
    [
      "Desça os calcanhares até sentir um alongamento profundo.",
      "Pause por um segundo embaixo.",
      "Suba o máximo que conseguir na ponta dos pés.",
    ],
    [
      "Fazer repetições curtas e quicadas.",
      "Pular o alongamento embaixo.",
      "Dobrar os joelhos para ajudar.",
    ],
  ),
  "Seated Calf Raise": g(
    [
      "Sente com o apoio sobre a parte de baixo das coxas.",
      "Coloque a ponta dos pés na plataforma.",
      "Solte a trava de segurança.",
    ],
    [
      "Desça os calcanhares até um alongamento profundo.",
      "Pause embaixo.",
      "Suba o máximo que conseguir.",
    ],
    [
      "Quicar embaixo.",
      "Meias repetições.",
      "Usar as mãos para empurrar o apoio.",
    ],
  ),

  // Abdômen
  Plank: g(
    [
      "Apoie os antebraços no chão, com os cotovelos abaixo dos ombros.",
      "Estenda as pernas para trás.",
      "Contraia os glúteos e o abdômen.",
    ],
    [
      "Mantenha o corpo em linha reta.",
      "Respire de forma constante.",
      "Pare quando a postura começar a falhar.",
    ],
    [
      "Deixar o quadril cair.",
      "Subir demais o quadril.",
      "Prender a respiração.",
    ],
  ),
  Crunch: g(
    [
      "Deite de costas com os joelhos dobrados e os pés no chão.",
      "Apoie as mãos de leve ao lado da cabeça ou no peito.",
      "Encoste a lombar no chão.",
    ],
    [
      "Tire os ombros do chão, aproximando as costelas do quadril.",
      "Contraia o abdômen no alto.",
      "Desça devagar.",
    ],
    [
      "Puxar o pescoço.",
      "Subir o tronco inteiro usando os flexores do quadril.",
      "Fazer rápido, com embalo.",
    ],
  ),
  "Cable Crunch": g(
    [
      "Coloque uma corda na polia alta e ajoelhe de frente para ela.",
      "Segure a corda ao lado da cabeça.",
      "Mantenha o quadril parado acima dos joelhos.",
    ],
    [
      "Curve o tronco para baixo, levando os cotovelos em direção às coxas.",
      "Contraia o abdômen embaixo.",
      "Volte devagar.",
    ],
    [
      "Sentar nos calcanhares e puxar com o quadril.",
      "Puxar com os braços.",
      "Não curvar a coluna.",
    ],
  ),
  "Hanging Leg Raise": g(
    [
      "Fique pendurado numa barra com os braços estendidos.",
      "Abaixe um pouco os ombros.",
      "Mantenha as pernas juntas.",
    ],
    [
      "Suba as pernas enrolando o quadril para cima.",
      "Suba até as pernas ficarem pelo menos paralelas ao chão.",
      "Desça devagar, sem balançar.",
    ],
    [
      "Balançar para subir as pernas.",
      "Só subir as pernas sem enrolar o quadril.",
      "Deixar as pernas caírem rápido.",
    ],
  ),
  "Roman Chair Leg Raise": g(
    [
      "Fique no aparelho com os antebraços nos apoios.",
      "Encoste as costas no encosto.",
      "Deixe as pernas penduradas e estendidas.",
    ],
    [
      "Suba os joelhos ou as pernas estendidas enrolando o quadril.",
      "Contraia o abdômen no alto.",
      "Desça devagar e com controle.",
    ],
    [
      "Balançar as pernas.",
      "Tirar as costas do encosto e arquear.",
      "Só subir as pernas sem enrolar o quadril.",
    ],
  ),
  // Corporais
  "Incline Push Up": g(
    [
      "Apoie as mãos num banco ou caixa, um pouco mais abertas que os ombros.",
      "Afaste os pés até o corpo formar uma linha reta.",
      "Contraia o abdômen e os glúteos.",
    ],
    [
      "Desça o peito até a borda do banco, cotovelos em cerca de 45°.",
      "Mantenha o corpo reto durante toda a descida.",
      "Empurre de volta até estender os braços.",
    ],
    [
      "Deixar o quadril cair em direção ao chão.",
      "Abrir os cotovelos totalmente para os lados.",
      "Parar no meio em vez de encostar no banco.",
    ],
  ),
  "Decline Push Up": g(
    [
      "Apoie os pés num banco ou caixa atrás de você.",
      "Coloque as mãos no chão um pouco mais abertas que os ombros.",
      "Contraia o abdômen para o corpo ficar em linha reta.",
    ],
    [
      "Desça o peito em direção ao chão com controle.",
      "Mantenha os cotovelos em cerca de 45° do corpo.",
      "Empurre de volta até estender os braços.",
    ],
    [
      "Deixar o quadril cair ou subir demais.",
      "Baixar só a cabeça em vez de descer o corpo todo.",
      "Ir rápido demais e perder o controle embaixo.",
    ],
  ),
  "Pike Push Up": g(
    [
      "Comece na posição de flexão, aproxime os pés das mãos e suba o quadril.",
      "O corpo forma um V invertido, mãos na largura dos ombros.",
      "Mantenha as pernas o mais estendidas possível.",
    ],
    [
      "Dobre os cotovelos e desça o alto da cabeça em direção ao chão.",
      "Mantenha o quadril alto para os ombros fazerem o trabalho.",
      "Empurre de volta até estender os braços.",
    ],
    [
      "Deixar o quadril cair, o que vira uma flexão comum.",
      "Abrir os cotovelos totalmente para os lados.",
      "Encurtar o movimento.",
    ],
  ),
  "Bodyweight Squat": g(
    [
      "Fique de pé com os pés na largura dos ombros, pontas levemente para fora.",
      "Estenda os braços à frente para equilibrar.",
      "Contraia o abdômen e mantenha o peito aberto.",
    ],
    [
      "Leve o quadril para trás e dobre os joelhos.",
      "Desça até as coxas ficarem pelo menos paralelas ao chão.",
      "Suba empurrando o chão com o pé inteiro.",
    ],
    [
      "Deixar os joelhos caírem para dentro.",
      "Tirar os calcanhares do chão.",
      "Arredondar as costas embaixo.",
    ],
  ),
  "Bodyweight Lunge": g(
    [
      "Fique em pé com os pés na largura do quadril.",
      "Coloque as mãos na cintura ou à frente do corpo.",
      "Contraia o abdômen.",
    ],
    [
      "Dê um passo longo à frente e desça o joelho de trás em direção ao chão.",
      "Pare logo antes de encostar, com a canela da frente quase vertical.",
      "Empurre com o calcanhar da frente para voltar e troque de perna.",
    ],
    [
      "Dar um passo tão curto que o joelho da frente passa muito da ponta do pé.",
      "Inclinar o tronco para a frente.",
      "Deixar o joelho da frente cair para dentro.",
    ],
  ),
  "Pistol Squat": g(
    [
      "Fique em uma perna só e estenda a outra à frente.",
      "Estenda os braços à frente para equilibrar.",
      "Segure num poste ou batente enquanto aprende.",
    ],
    [
      "Leve o quadril para trás e agache na perna de apoio.",
      "Desça até onde conseguir controlar, com o calcanhar no chão.",
      "Suba empurrando o chão com o pé inteiro.",
    ],
    [
      "Tirar o calcanhar da perna de apoio do chão.",
      "Deixar o joelho cair para dentro.",
      "Despencar até embaixo sem controle.",
    ],
  ),
  "Single-Leg Glute Bridge": g(
    [
      "Deite de barriga para cima com um joelho dobrado e o pé no chão.",
      "Estenda a outra perna ou segure esse joelho junto ao peito.",
      "Braços no chão, ao lado do corpo.",
    ],
    [
      "Empurre o chão com o calcanhar e suba o quadril.",
      "Contraia o glúteo no alto até o corpo formar uma linha reta.",
      "Desça devagar, repita e troque de perna.",
    ],
    [
      "Arquear a lombar em vez de usar o glúteo.",
      "Deixar o quadril inclinar para um lado.",
      "Empurrar com a ponta do pé.",
    ],
  ),
  "Hollow Hold": g(
    [
      "Deite de barriga para cima com os braços acima da cabeça e as pernas estendidas.",
      "Encoste a lombar no chão.",
      "Contraia bem o abdômen.",
    ],
    [
      "Tire ombros, braços e pernas alguns centímetros do chão.",
      "Segure em formato de canoa, com a lombar ainda encostada.",
      "Respire e segure pelo tempo escolhido; as reps contam como segundos.",
    ],
    [
      "Deixar a lombar sair do chão.",
      "Prender a respiração.",
      "Subir demais as pernas, o que deixa fácil.",
    ],
  ),
};

// Mesmo exercício com outro nome
guidesPt["Scott Curl"] = guidesPt["Preacher Curl"];
guidesPt["EZ-Bar Curl"] = guidesPt["Barbell Curl"];
