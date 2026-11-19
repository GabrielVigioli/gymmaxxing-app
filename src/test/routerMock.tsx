// expo-router falso para testes de tela. Uso em cada arquivo:
//   jest.mock("expo-router", () => require("@/test/routerMock"));
// params: setar searchParams.current antes do render
import { useEffect } from "react";

export const router = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
  setParams: jest.fn(),
  dismissAll: jest.fn(),
};

export const searchParams: { current: Record<string, string> } = { current: {} };

export const useRouter = () => router;
export const useLocalSearchParams = () => searchParams.current;
export const useGlobalSearchParams = () => searchParams.current;
export const useNavigation = () => ({ setOptions: jest.fn(), addListener: jest.fn(() => jest.fn()) });
export const usePathname = () => "/";
export const useSegments = () => [];
// Tela "em foco" uma vez, ao montar
export const useFocusEffect = (effect: () => void | (() => void)) => useEffect(effect, []);
export const Redirect = () => null;
export const Link = ({ children }: { children: React.ReactNode }) => children;
const Screen = () => null;
export const Stack = Object.assign(({ children }: { children?: React.ReactNode }) => children ?? null, { Screen });
export const DarkTheme = { dark: true, colors: {} };
export const ThemeProvider = ({ children }: { children: React.ReactNode }) => children;
export const Tabs = Object.assign(({ children }: { children?: React.ReactNode }) => children ?? null, { Screen });

if (!expect.getState().currentTestName)
  beforeEach(() => {
    searchParams.current = {};
    Object.values(router).forEach((fn) => fn.mockClear());
  });
