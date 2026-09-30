import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import en, { Dictionary } from "@/i18n/en";
import ptBR from "@/i18n/pt-BR";
import { exerciseNamesPt } from "@/data/exerciseNamesPt";

export type Language = "en" | "pt-BR";

export const LANGUAGES: { value: Language; label: string; flag: string }[] = [
  { value: "en", label: "English", flag: "🇺🇸" },
  { value: "pt-BR", label: "Português (Brasil)", flag: "🇧🇷" },
];

const dictionaries: Record<Language, Dictionary> = { en, "pt-BR": ptBR };

const STORAGE_KEY = "app-language";

// Inglês por padrão; depois vale a escolha do usuário
let currentLanguage: Language = "en";

// Para código fora de componentes (utils, notificações). Componentes usam
// useI18n, que re-renderiza quando o idioma muda
export const tr = () => dictionaries[currentLanguage];
export const getLanguage = () => currentLanguage;

type I18nValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Dictionary;
};

const I18nContext = createContext<I18nValue>({
  language: currentLanguage,
  setLanguage: () => {},
  t: dictionaries[currentLanguage],
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(currentLanguage);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved === "en" || saved === "pt-BR") {
          currentLanguage = saved;
          setLanguageState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setLanguage = (next: Language) => {
    currentLanguage = next;
    setLanguageState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch((error) =>
      console.log("Erro ao salvar idioma:", error),
    );
  };

  return (
    <I18nContext.Provider
      value={{ language, setLanguage, t: dictionaries[language] }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export const useI18n = () => useContext(I18nContext);

// Nome do grupo muscular no idioma atual; o banco guarda o nome em inglês
export const muscleLabel = (group: string) =>
  (tr().muscles as Record<string, string>)[group] ?? group;

const exerciseNamesPtLower = new Map(
  Object.entries(exerciseNamesPt).map(([name, label]) => [
    name.toLowerCase(),
    label,
  ]),
);

// Minúsculas e sem acentos, para busca
export const foldText = (text: string) => {
  const lower = text.toLowerCase();
  try {
    return lower.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  } catch {
    return lower;
  }
};

// Nome do exercício no idioma atual; o banco guarda o nome em inglês.
// Exercício fora do catálogo aparece como foi salvo
export const exerciseLabel = (name: string) =>
  currentLanguage === "pt-BR" ?
    (exerciseNamesPtLower.get(name.toLowerCase()) ?? name)
  : name;
