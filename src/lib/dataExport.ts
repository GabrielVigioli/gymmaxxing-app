import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { supabase } from "@/lib/supabase";
import { getCurrentUser } from "@/lib/currentUser";
import { fetchBodyWeights } from "@/lib/bodyWeight";
import { fetchBodyMeasurements } from "@/lib/bodyMeasurements";
import {
  buildBodyCsv,
  buildReportHtml,
  buildSetsCsv,
  localDate,
  type ExportOptions,
  type ExportSession,
} from "@/utils/dataExport";

export type ExportKind = "sets" | "body" | "pdf";

// O Supabase devolve no máximo 1000 linhas por pedido: busca os treinos em páginas
const PAGE_SIZE = 500;

// Todos os treinos do usuário, direto do servidor (o export não usa cache)
export async function fetchAllSessions(): Promise<ExportSession[]> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Sem usuário logado");

  const sessions: ExportSession[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("workout_sessions")
      .select(
        "id, started_at, finished_at, workout_name, session_exercises(name, muscle_group, notes, position, session_sets(set_number, weight, reps, rpe, is_warmup))",
      )
      .eq("user_id", user.id)
      .order("started_at")
      .order("id")
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;

    sessions.push(
      ...data.map((session) => ({
        id: session.id,
        startedAt: session.started_at,
        finishedAt: session.finished_at,
        workoutName: session.workout_name,
        exercises: [...session.session_exercises]
          .sort((a, b) => a.position - b.position)
          .map((exercise) => ({
            name: exercise.name,
            muscleGroup: exercise.muscle_group,
            notes: exercise.notes,
            sets: exercise.session_sets.map((set) => ({
              setNumber: set.set_number,
              weight: set.weight,
              reps: set.reps,
              rpe: set.rpe,
              isWarmup: set.is_warmup,
            })),
          })),
      })),
    );

    if (data.length < PAGE_SIZE) return sessions;
  }
}

// ponytail: peso e medidas vêm sem paginação (um registro por dia, o limite
// de 1000 só chega depois de ~3 anos registrando todo dia)
export async function fetchBody() {
  const [weights, measurements] = await Promise.all([
    fetchBodyWeights(),
    fetchBodyMeasurements(),
  ]);
  if (!weights || !measurements) throw new Error("Falha ao buscar dados do corpo");
  return { weights, measurements };
}

export async function share(file: File, mimeType: string, UTI: string) {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("Compartilhar indisponível");
  }
  await Sharing.shareAsync(file.uri, { mimeType, UTI, dialogTitle: file.name });
}

// Gera o PDF e grava com nome legível no cache. Pede em base64 em vez de mover
// o arquivo do Print: em alguns aparelhos o move é negado (sem permissão READ)
export async function writePdf(html: string, name: string) {
  const { base64 } = await Print.printToFileAsync({ html, base64: true });
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(base64 ?? "", { encoding: "base64" });
  return file;
}

function writeCsv(name: string, content: string) {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  return share(file, "text/csv", "public.comma-separated-values-text");
}

// Busca os dados, gera o arquivo e abre o menu de compartilhar. Lança em caso de erro
export async function exportData(kind: ExportKind, options: ExportOptions) {
  const stamp = localDate(new Date().toISOString());

  if (kind === "sets") {
    const sessions = await fetchAllSessions();
    return writeCsv(`gymmaxxing-sets-${stamp}.csv`, buildSetsCsv(sessions, options));
  }

  if (kind === "body") {
    const { weights, measurements } = await fetchBody();
    return writeCsv(
      `gymmaxxing-body-${stamp}.csv`,
      buildBodyCsv(weights, measurements, options),
    );
  }

  const [sessions, { weights }] = await Promise.all([fetchAllSessions(), fetchBody()]);
  const file = await writePdf(
    buildReportHtml(sessions, weights, options),
    `gymmaxxing-report-${stamp}.pdf`,
  );
  return share(file, "application/pdf", "com.adobe.pdf");
}
