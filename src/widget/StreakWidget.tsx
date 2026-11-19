// Widget da tela inicial (Android). Roda sem o app aberto, então não usa hooks
// nem contexto: recebe o resumo pronto (snapshot.ts) e devolve só elementos do widget
"use no memo";
import React from "react";
import { FlexWidget, TextWidget } from "react-native-android-widget";
import type { Language } from "@/i18n";
import home from "@/i18n/ns/home";
import type { WidgetSnapshot } from "@/widget/snapshot";

const GREEN = "#22c55e";
const TRACK = "#262626";
const MUTED = "#737373";
const MAX_DOTS = 7;

export function StreakWidget({ snapshot }: { snapshot: WidgetSnapshot | null }) {
  const lang: Language = snapshot?.language === "pt-BR" ? "pt-BR" : "en";
  const t = (lang === "pt-BR" ? home.pt : home.en).widget;

  // Sem snapshot: o app ainda não rodou com esta versão
  if (!snapshot) {
    return (
      <Frame>
        <TextWidget text={t.title} style={{ fontSize: 13, fontWeight: "bold", color: GREEN }} />
        <TextWidget text={t.noSnapshot} style={{ fontSize: 14, color: MUTED }} />
      </Frame>
    );
  }

  const goal = Math.min(snapshot.weeklyGoal, MAX_DOTS);
  const done = Math.min(snapshot.workoutsThisWeek, goal);

  return (
    <Frame>
      <TextWidget text={t.title} style={{ fontSize: 13, fontWeight: "bold", color: GREEN }} />
      <TextWidget
        text={t.streak(snapshot.streak)}
        style={{ fontSize: 22, fontWeight: "bold", color: "#FFFFFF" }}
      />
      <TextWidget
        text={t.thisWeek(snapshot.workoutsThisWeek, snapshot.weeklyGoal)}
        style={{ fontSize: 14, color: "#D4D4D4" }}
      />
      {goal > 0 && (
        <FlexWidget style={{ flexDirection: "row", flexGap: 6, height: 10, width: "wrap_content" }}>
          {Array.from({ length: goal }, (_, index) => (
            <FlexWidget
              key={index}
              style={{
                height: 10,
                width: 10,
                borderRadius: 5,
                backgroundColor: index < done ? GREEN : TRACK,
              }}
            />
          ))}
        </FlexWidget>
      )}
      <TextWidget
        text={snapshot.nextWorkout ? t.next(snapshot.nextWorkout) : t.noNext}
        style={{ fontSize: 13, color: MUTED }}
        maxLines={1}
        truncate="END"
      />
    </Frame>
  );
}

// Fundo escuro do app; o toque abre o Gymmaxxing pelo esquema gymmaxxing://
function Frame({ children }: { children: React.ReactNode }) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: "gymmaxxing://" }}
      style={{
        height: "match_parent",
        width: "match_parent",
        backgroundColor: "#0A0A0A",
        borderRadius: 24,
        padding: 16,
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {children}
    </FlexWidget>
  );
}
