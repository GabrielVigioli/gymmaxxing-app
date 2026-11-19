import { Text } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import * as ImagePicker from "expo-image-picker";
import { tr } from "@/i18n";
import CardioShareCard from "@/components/share/CardioShareCard";
import MedalShareCard from "@/components/share/MedalShareCard";
import PrShareCard from "@/components/share/PrShareCard";
import { accentOf, PHOTO_ACCENT } from "@/components/share/ShareBackground";
import ShareSheet from "@/components/share/ShareSheet";
import WorkoutShareCard, { toShareExercises } from "@/components/share/WorkoutShareCard";
import { shareCardImage } from "@/lib/shareCard";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.mock("@/lib/shareCard", () => ({ shareCardImage: jest.fn() }));
jest.mock("expo-image-picker", () => ({ launchImageLibraryAsync: jest.fn() }));
jest.spyOn(console, "log").mockImplementation(() => {});

const t = tr();
const share = shareCardImage as jest.Mock;
const picker = ImagePicker.launchImageLibraryAsync as jest.Mock;

describe("ShareSheet", () => {
  const renderSheet = (renderCard = jest.fn((_w: number, bg: object) => <Text>{JSON.stringify(bg)}</Text>)) =>
    render(<ShareSheet visible onClose={jest.fn()} renderCard={renderCard} shareLabel="Compartilhar PR" />);

  test("compartilhar captura o cartão com o título traduzido", async () => {
    share.mockResolvedValueOnce(true);
    await renderSheet();
    await fireEvent.press(screen.getByText("Compartilhar PR"));
    expect(share).toHaveBeenCalledWith(expect.anything(), t.progress.session.share);
    expect(screen.queryByText(t.progress.session.shareFailed)).toBeNull();
  });

  test("falha mostra o erro e vira 'tentar de novo'", async () => {
    share.mockResolvedValueOnce(false);
    await renderSheet();
    await fireEvent.press(screen.getByText("Compartilhar PR"));
    expect(screen.getByText(t.progress.session.shareFailed)).toBeOnTheScreen();
    expect(screen.getByText(t.common.tryAgain)).toBeOnTheScreen();
  });

  test("trocar o tema redesenha o cartão com o novo fundo", async () => {
    await renderSheet();
    expect(screen.getByText(/"id":"green"/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText("ocean"));
    expect(screen.getByText(/"id":"ocean"/)).toBeOnTheScreen();
  });

  test("foto da galeria vira fundo; cancelar mantém o atual", async () => {
    picker
      .mockResolvedValueOnce({ canceled: true })
      .mockResolvedValueOnce({ canceled: false, assets: [{ uri: "file://foto.jpg" }] });
    await renderSheet();
    await fireEvent.press(screen.getByText(t.progress.session.sharePhoto));
    expect(screen.getByText(/"id":"green"/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByText(t.progress.session.sharePhoto));
    expect(screen.getByText(/foto\.jpg/)).toBeOnTheScreen();
  });

  test("fechar chama onClose", async () => {
    const onClose = jest.fn();
    await render(<ShareSheet visible onClose={onClose} renderCard={() => null} />);
    await fireEvent.press(screen.getByText(t.common.close));
    expect(onClose).toHaveBeenCalled();
  });
});

describe("cartões", () => {
  test("treino: mostra nome e exercícios", async () => {
    await render(
      <WorkoutShareCard
        workoutName="Push Day"
        dateLabel="18 nov"
        durationSeconds={3600}
        totalSets={12}
        totalVolume={5000}
        exercises={[{ name: "Bench Press", best: { weight: 80, reps: 5 }, hasRecord: true }]}
        unitSystem="metric"
        width={300}
        muscles={{ Chest: 6 }}
        streak={3}
      />,
    );
    expect(screen.getByText("Push Day")).toBeOnTheScreen();
  });

  test("PR: um recorde usa o título no singular", async () => {
    await render(
      <PrShareCard
        dateLabel="18 nov"
        items={[{ exerciseName: "Bench Press", records: [{ label: "Peso", current: "80 kg", previous: "75 kg" }] }]}
        width={300}
      />,
    );
    expect(screen.getByText(new RegExp(t.progress.session.shareNewPr, "i"))).toBeOnTheScreen();
  });

  test("medalha mostra a posição entre os participantes", async () => {
    await render(
      <MedalShareCard place={0} total={5} challengeName="Novembro" scoreLabel="12 treinos" dateLabel="30 nov" width={300} />,
    );
    expect(screen.getByText(t.social.challenges.medalPlace(1, 5))).toBeOnTheScreen();
  });

  test("cardio sem distância nem rota renderiza", async () => {
    await render(
      <CardioShareCard
        kindLabel="Corrida"
        dateLabel="18 nov"
        duration="30:00"
        durationLabel="Tempo"
        distance={null}
        rate={null}
        width={300}
        background={{ kind: "photo", uri: "file://x.jpg" }}
      />,
    );
    expect(screen.getByText("Corrida")).toBeOnTheScreen();
  });
});

test("fundo de foto usa o verde padrão como destaque", () => {
  expect(accentOf({ kind: "photo", uri: "x" })).toBe(PHOTO_ACCENT);
});

test("toShareExercises pega a maior carga (empate por reps) e tira os pulados", () => {
  expect(
    toShareExercises([
      { name: "A", hasRecord: false, sets: [{ weight: 60, reps: 8 }, { weight: 60, reps: 10 }, { weight: 50, reps: 12 }] },
      { name: "Pulado", hasRecord: false, sets: [] },
    ]),
  ).toEqual([{ name: "A", hasRecord: false, best: { weight: 60, reps: 10 } }]);
});
