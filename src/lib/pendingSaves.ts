import AsyncStorage from "@react-native-async-storage/async-storage";
import { saveWorkoutSession } from "@/lib/saveWorkoutSession";
import { supabase } from "@/lib/supabase";
import { WorkoutSession } from "@/types/workoutSession";

const STORAGE_KEY = "pending-workout-saves";

// Treino terminado que ainda não chegou ao banco (sem sinal, por exemplo).
// O id da sessão é um UUID fixo e o RPC ignora repetidos: reenviar é seguro
type PendingSave = {
  userId: string;
  session: WorkoutSession;
  workoutName: string;
};

async function readQueue(): Promise<PendingSave[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PendingSave[]) : [];
  } catch (error) {
    console.log("Erro ao ler treinos pendentes:", error);
    return [];
  }
}

async function writeQueue(queue: PendingSave[]) {
  try {
    if (queue.length === 0) await AsyncStorage.removeItem(STORAGE_KEY);
    else await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  } catch (error) {
    console.log("Erro ao gravar treinos pendentes:", error);
  }
}

// Treinos da conta ainda na fila (a Home mostra antes de chegarem ao banco)
export async function listPendingSaves(userId: string) {
  return (await readQueue()).filter((item) => item.userId === userId);
}

// Ler e regravar a fila é feito um de cada vez (enqueue e flush usam a mesma
// chave); senão um treino que entra no meio do flush some ao regravar
let lock: Promise<unknown> = Promise.resolve();
function serialized<T>(work: () => Promise<T>): Promise<T> {
  const run = lock.then(work, work);
  lock = run.catch(() => undefined);
  return run;
}

const currentUserId = async () =>
  (await supabase.auth.getSession()).data.session?.user.id ?? null;

// false = não conseguiu guardar no aparelho (aí o treino ainda não está seguro)
export async function enqueuePendingSave(
  session: WorkoutSession,
  workoutName: string,
): Promise<boolean> {
  const userId = await currentUserId();
  if (!userId) return false;

  return serialized(async () => {
    const queue = await readQueue();
    if (queue.some((item) => item.session.id === session.id)) return true;

    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([...queue, { userId, session, workoutName }]),
      );
      return true;
    } catch (error) {
      console.log("Erro ao guardar treino pendente:", error);
      return false;
    }
  });
}

let flushing = false;

// Envia os pendentes da conta atual, do mais antigo ao mais novo. Devolve
// quantos foram enviados. Um que falha (sem rede ou recusado pelo servidor)
// fica na fila e não trava os seguintes.
// ponytail: recusado é reenviado a cada flush para sempre; limitar tentativas
// por item se isso aparecer nos logs
export async function flushPendingSaves(): Promise<number> {
  if (flushing) return 0;
  flushing = true;
  let sent = 0;

  try {
    const userId = await currentUserId();
    if (!userId) return 0;

    for (const item of await readQueue()) {
      if (item.userId !== userId) continue;
      if (!(await saveWorkoutSession(item.session, item.workoutName))) continue;

      // Relê a fila: outro treino pode ter entrado enquanto este enviava
      await serialized(async () =>
        writeQueue((await readQueue()).filter((p) => p.session.id !== item.session.id)),
      );
      sent++;
    }
  } finally {
    flushing = false;
  }

  return sent;
}

// Conta apagada: os treinos dela na fila nunca mais seriam enviados
export async function dropPendingSaves(userId: string) {
  await serialized(async () =>
    writeQueue((await readQueue()).filter((item) => item.userId !== userId)),
  );
}
