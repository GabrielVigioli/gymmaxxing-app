import { Platform } from "react-native";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { supabase } from "@/lib/supabase";

// Fecha a aba do navegador quando o login volta para o app
WebBrowser.maybeCompleteAuthSession();

// gymmaxxing://auth-callback no app instalado, exp://.../--/auth-callback no
// Expo Go. Os dois precisam estar em Redirect URLs no Supabase
export const authRedirectUrl = Linking.createURL("auth-callback");

// Junta os parâmetros da query e do fragmento (#), onde o Supabase manda
// os tokens. Feito à mão porque o URLSearchParams do React Native é incompleto
const readUrlParams = (url: string) => {
  const params: Record<string, string> = {};
  const [beforeHash, hash = ""] = url.split("#");
  const query = beforeHash.split("?")[1] ?? "";

  [query, hash].forEach((part) =>
    part
      .split("&")
      .filter(Boolean)
      .forEach((pair) => {
        const [key, value = ""] = pair.split("=");
        params[decodeURIComponent(key)] = decodeURIComponent(
          value.replace(/\+/g, " "),
        );
      }),
  );

  return params;
};

// Cria a sessão a partir do link de volta (Google ou confirmação de email).
// Devolve false quando o link não traz login
export async function createSessionFromUrl(url: string): Promise<boolean> {
  const params = readUrlParams(url);

  if (params.error_description || params.error) {
    throw new Error(params.error_description ?? params.error);
  }

  if (params.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(params.code);
    if (error) throw error;
    return true;
  }

  if (params.access_token && params.refresh_token) {
    const { error } = await supabase.auth.setSession({
      access_token: params.access_token,
      refresh_token: params.refresh_token,
    });
    if (error) throw error;
    return true;
  }

  return false;
}

// O Firefox não devolve o link exp:// / gymmaxxing:// para o app no fim do
// login, então no Android abre no Chrome quando ele está instalado
const CHROME_PACKAGE = "com.android.chrome";

async function authBrowserPackage() {
  if (Platform.OS !== "android") return undefined;

  try {
    const { browserPackages } =
      await WebBrowser.getCustomTabsSupportingBrowsersAsync();
    return browserPackages.includes(CHROME_PACKAGE) ? CHROME_PACKAGE : undefined;
  } catch {
    return undefined;
  }
}

export type GoogleSignInResult = "success" | "cancelled" | "failed";

export async function signInWithGoogle(): Promise<GoogleSignInResult> {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: authRedirectUrl, skipBrowserRedirect: true },
  });

  if (error || !data.url) {
    console.log("Erro ao iniciar login com Google:", error);
    return "failed";
  }

  const result = await WebBrowser.openAuthSessionAsync(
    data.url,
    authRedirectUrl,
    { browserPackage: await authBrowserPackage() },
  );

  if (result.type !== "success") return "cancelled";

  try {
    return (await createSessionFromUrl(result.url)) ? "success" : "failed";
  } catch (sessionError) {
    console.log("Erro no login com Google:", sessionError);
    return "failed";
  }
}

export async function resendConfirmationEmail(email: string) {
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: authRedirectUrl },
  });

  if (error) {
    console.log("Erro ao reenviar confirmação:", error);
    return error.message;
  }
  return null;
}
