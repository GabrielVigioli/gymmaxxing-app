import { Text } from "react-native";
import { act, render, screen } from "@testing-library/react-native";
import { PreferencesProvider, usePreferences } from "@/lib/preferences";
import { mockTable, signIn, supabase } from "@/test/supabaseMock";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.spyOn(console, "log").mockImplementation(() => {});

function Probe() {
  const { profile, unitSystem } = usePreferences();
  return <Text testID="probe">{JSON.stringify({ profile, unitSystem })}</Text>;
}

const shown = () => JSON.parse(String(screen.getByTestId("probe").props.children));

const renderProvider = () =>
  render(
    <PreferencesProvider>
      <Probe />
    </PreferencesProvider>,
  );

test("sem conta: sem perfil e sistema métrico", async () => {
  await renderProvider();
  expect(shown()).toEqual({ profile: null, unitSystem: "metric" });
});

test("mapeia o perfil; valores inválidos viram padrão", async () => {
  signIn("user-1", { name: "Ana" });
  mockTable("profiles", {
    data: { unit_system: "imperial", sex: "other", birth_year: 1990, height_cm: null, weight_kg: 70 },
  });
  await renderProvider();
  expect(shown()).toEqual({
    profile: {
      name: "Ana",
      unitSystem: "imperial",
      sex: null,
      birthYear: 1990,
      heightCm: null,
      weightKg: 70,
      trainingGoal: null,
      experience: null,
      equipment: null,
      injuries: "",
    },
    unitSystem: "imperial",
  });
});

test("conta sem linha de perfil ainda tem perfil padrão", async () => {
  signIn("user-1", {});
  await renderProvider();
  expect(shown().profile).toEqual({
    name: "",
    unitSystem: "metric",
    sex: null,
    birthYear: null,
    heightCm: null,
    weightKg: null,
    trainingGoal: null,
    experience: null,
    equipment: null,
    injuries: "",
  });
});

test("recarrega ao entrar e ao sair da conta", async () => {
  await renderProvider();
  const listener = supabase.auth.onAuthStateChange.mock.calls[0][0];

  signIn("user-1", { name: "Bia" });
  mockTable("profiles", { data: { sex: "female" } });
  await act(async () => listener("SIGNED_IN"));
  expect(shown().profile).toMatchObject({ name: "Bia", sex: "female" });

  supabase.auth.getSession.mockResolvedValueOnce({ data: { session: null }, error: null });
  await act(async () => listener("SIGNED_OUT"));
  expect(shown().profile).toBeNull();
});

test("erro ao ler o perfil mantém o anterior", async () => {
  signIn("user-1", { name: "Ana" });
  mockTable("profiles", { data: { unit_system: "imperial" } }, { error: { message: "offline" } });
  await renderProvider();
  const listener = supabase.auth.onAuthStateChange.mock.calls[0][0];
  await act(async () => listener("SIGNED_IN"));
  expect(shown().unitSystem).toBe("imperial");
});

test("desmontar cancela a inscrição de auth", async () => {
  const { unmount } = await renderProvider();
  const { unsubscribe } = supabase.auth.onAuthStateChange.mock.results[0].value.data.subscription;
  await unmount();
  expect(unsubscribe).toHaveBeenCalled();
});
