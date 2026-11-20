import * as ImagePicker from "expo-image-picker";
import { File } from "expo-file-system";
import { supabase } from "@/lib/supabase";
import { getCurrentUser } from "@/lib/currentUser";
import { todayKey } from "@/lib/bodyWeight";
import { createUuid } from "@/utils/uuid";
import { exifDate, photoPath } from "@/utils/bodyPhotos";
import type { Pose } from "@/components/PoseGuide";

// Fotos são privadas: nunca logar URL assinada nem caminho, só o erro
const BUCKET = "progress-photos";
const SIGNED_URL_SECONDS = 60 * 60;
// Mesmo limite do bucket (migration 20261118130000_body_photos.sql)
const MAX_BYTES = 10 * 1024 * 1024;

export type BodyPhoto = {
  id: string;
  date: string; // AAAA-MM-DD
  path: string;
  pose: Pose | null;
  url: string | null; // URL assinada, vale 1 h
};

export type PickedPhoto = {
  bytes: Uint8Array;
  date: string; // data do EXIF (quando foi tirada) ou hoje
};

// Do mais novo ao mais antigo, com URLs assinadas num pedido só
export async function fetchBodyPhotos(): Promise<BodyPhoto[] | null> {
  const { data, error } = await supabase
    .from("body_photos")
    .select("id, taken_at, path, pose")
    .order("taken_at", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    console.log("Erro ao buscar fotos do shape:", error.message);
    return null;
  }
  if (data.length === 0) return [];

  const { data: signed, error: signError } = await supabase.storage
    .from(BUCKET)
    .createSignedUrls(
      data.map((row) => row.path),
      SIGNED_URL_SECONDS,
    );
  if (signError) {
    console.log("Erro ao assinar fotos do shape:", signError.message);
    return null;
  }

  const urlByPath = new Map(
    signed.map((item) => [item.path, item.error ? null : item.signedUrl]),
  );
  return data.map((row) => ({
    id: row.id,
    date: row.taken_at,
    path: row.path,
    pose: row.pose as Pose | null,
    url: urlByPath.get(row.path) ?? null,
  }));
}

// Fotos por vez na galeria (todas ficam na memória até subir)
const MAX_PICK = 20;

// Abre a câmera (uma foto) ou a galeria (várias). "denied" = sem permissão, null = cancelou.
// skipped = fotos fora do limite do bucket ou que não são JPEG (PNG da galeria pode vir
// sem conversão no Android)
export async function pickBodyPhotos(
  source: "camera" | "library",
): Promise<{ photos: PickedPhoto[]; skipped: number } | "denied" | null> {
  const permission =
    source === "camera" ?
      await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return "denied";

  // sem redimensionar (só compressão do picker, ~1-3 MB numa foto de
  // 12 MP); usar expo-image-manipulator se o tamanho virar problema
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ["images"],
    quality: 0.6,
    exif: true,
    allowsMultipleSelection: source === "library",
    selectionLimit: MAX_PICK,
  };
  const result =
    source === "camera" ?
      await ImagePicker.launchCameraAsync(options)
    : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled) return null;

  const photos: PickedPhoto[] = [];
  let skipped = 0;
  for (const asset of result.assets) {
    const bytes = await new File(asset.uri).bytes();
    if (bytes.length > MAX_BYTES || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
      skipped++;
      continue;
    }
    photos.push({ bytes, date: exifDate(asset.exif) ?? todayKey() });
  }
  return { photos, skipped };
}

// Sem pose: a análise por IA reconhece a pose pela foto (dá para marcar depois na foto)
export async function uploadBodyPhoto(photo: PickedPhoto) {
  const user = await getCurrentUser();
  if (!user) return false;

  const path = photoPath(user.id, createUuid());
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, photo.bytes, { contentType: "image/jpeg", upsert: false });
  if (uploadError) {
    console.log("Erro ao enviar foto do shape:", uploadError.message);
    return false;
  }

  const { error } = await supabase
    .from("body_photos")
    .insert({ user_id: user.id, taken_at: photo.date, path });
  if (error) {
    console.log("Erro ao salvar foto do shape:", error.message);
    // Sem registro a foto ficaria órfã no bucket
    await supabase.storage.from(BUCKET).remove([path]);
    return false;
  }
  return true;
}

export async function updateBodyPhoto(id: string, changes: { taken_at?: string; pose?: Pose | null }) {
  const { error } = await supabase
    .from("body_photos")
    .update(changes)
    .eq("id", id);
  if (error) {
    console.log("Erro ao atualizar foto:", error.message);
    return false;
  }
  return true;
}

// Arquivo primeiro: se o registro falhar depois, tentar de novo funciona
// (remover arquivo que já não existe não dá erro)
export async function deleteBodyPhoto(photo: BodyPhoto) {
  const { error: fileError } = await supabase.storage
    .from(BUCKET)
    .remove([photo.path]);
  if (fileError) {
    console.log("Erro ao apagar arquivo da foto:", fileError.message);
    return false;
  }

  const { error } = await supabase
    .from("body_photos")
    .delete()
    .eq("id", photo.id);
  if (error) {
    console.log("Erro ao apagar foto do shape:", error.message);
    return false;
  }
  return true;
}

// Apaga todos os arquivos da pasta do usuário, antes de apagar a conta.
// O Storage não apaga em cascata com auth.users e o SQL não pode apagar
// storage.objects direto, então tem que ser pela API
export async function deleteAllBodyPhotos() {
  const user = await getCurrentUser();
  if (!user) return false;

  const bucket = supabase.storage.from(BUCKET);
  // Lista de 100 em 100 até esvaziar a pasta
  for (;;) {
    const { data, error } = await bucket.list(user.id, { limit: 100 });
    if (error) {
      console.log("Erro ao listar fotos do shape:", error.message);
      return false;
    }
    if (data.length === 0) return true;

    const { data: removed, error: removeError } = await bucket.remove(
      data.map((file) => `${user.id}/${file.name}`),
    );
    // Nada removido (ex.: bloqueado pela política) evitaria sair do laço
    if (removeError || removed.length === 0) {
      console.log("Erro ao apagar fotos do shape:", removeError?.message);
      return false;
    }
  }
}
