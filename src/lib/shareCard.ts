import type { RefObject } from "react";
import { captureRef, releaseCapture } from "react-native-view-shot";
import * as Sharing from "expo-sharing";

// Tamanho final da imagem (story 9:16)
export const SHARE_IMAGE_WIDTH = 1080;
export const SHARE_IMAGE_HEIGHT = 1920;

// Captura a view num PNG temporário e abre o menu de compartilhar. false = falhou
export async function shareCardImage(
  ref: RefObject<unknown>,
  dialogTitle: string,
): Promise<boolean> {
  let uri: string | null = null;
  try {
    if (!(await Sharing.isAvailableAsync())) return false;

    uri = await captureRef(ref as Parameters<typeof captureRef>[0], {
      format: "png",
      quality: 1,
      result: "tmpfile",
      width: SHARE_IMAGE_WIDTH,
      height: SHARE_IMAGE_HEIGHT,
    });
    await Sharing.shareAsync(uri, {
      mimeType: "image/png",
      UTI: "public.png",
      dialogTitle,
    });
    return true;
  } catch (error) {
    console.log("Erro ao compartilhar imagem do treino:", error);
    return false;
  } finally {
    if (uri) releaseCapture(uri);
  }
}
