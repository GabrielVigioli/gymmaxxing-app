import { fireEvent, render, screen } from "@testing-library/react-native";
import { tr } from "@/i18n";
import Login from "@/app/Login";
import Register from "@/app/Register";
import GoogleButton from "@/components/auth/GoogleButton";
import { signInWithGoogle } from "@/lib/auth";
import { router, searchParams } from "@/test/routerMock";
import { mockTable, signIn, supabase } from "@/test/supabaseMock";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.mock("expo-router", () => require("@/test/routerMock"));
jest.mock("@/lib/auth", () => ({
  authRedirectUrl: "gymmaxxing://auth-callback",
  signInWithGoogle: jest.fn(),
}));
jest.spyOn(console, "log").mockImplementation(() => {});

const t = tr();
const google = signInWithGoogle as jest.Mock;

// Conta com perfil: o pós-login (getPostLoginRoute de verdade) vai para a Home
const signedIn = () => {
  signIn();
  mockTable("profiles", { data: { user_id: "user-1" } });
};

describe("Login", () => {
  const fill = async (email: string, password: string) => {
    await fireEvent.changeText(screen.getByPlaceholderText(t.auth.emailPlaceholder), email);
    await fireEvent.changeText(screen.getByPlaceholderText("••••••••"), password);
    await fireEvent.press(screen.getByText(t.auth.login.submit));
  };

  test("entra com email aparado e vai para a rota pós-login", async () => {
    signedIn();
    await render(<Login />);
    await fill("  ana@x.com ", "segredo");
    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: "ana@x.com",
      password: "segredo",
    });
    expect(router.replace).toHaveBeenCalledWith("/(tabs)/Home");
  });

  test("senha errada mostra o erro e não navega", async () => {
    supabase.auth.signInWithPassword.mockResolvedValueOnce({
      data: {},
      error: { message: "Invalid", code: "invalid_credentials" },
    });
    await render(<Login />);
    await fill("ana@x.com", "x");
    expect(screen.getByText(t.auth.login.wrongCredentials)).toBeOnTheScreen();
    expect(router.replace).not.toHaveBeenCalled();
  });

  test("email não confirmado oferece reenviar a confirmação", async () => {
    supabase.auth.signInWithPassword.mockResolvedValueOnce({
      data: {},
      error: { message: "not confirmed", code: "email_not_confirmed" },
    });
    await render(<Login />);
    await fill("ana@x.com", "x");
    await fireEvent.press(screen.getByText(t.auth.login.resendConfirmation));
    expect(router.push).toHaveBeenCalledWith({
      pathname: "/CheckEmail",
      params: { email: "ana@x.com" },
    });
  });

  test("email vindo do link já vem preenchido", async () => {
    searchParams.current = { email: "bia@x.com", confirmed: "1" };
    await render(<Login />);
    expect(screen.getByDisplayValue("bia@x.com")).toBeOnTheScreen();
    expect(screen.getByText(t.auth.login.maybeConfirmed)).toBeOnTheScreen();
  });
});

describe("Register", () => {
  const fill = async (password: string, confirm: string) => {
    await fireEvent.changeText(screen.getByPlaceholderText(t.auth.register.namePlaceholder), "Ana");
    await fireEvent.changeText(screen.getByPlaceholderText(t.auth.emailPlaceholder), " ana@x.com ");
    const [pass, again] = screen.getAllByPlaceholderText("••••••••");
    await fireEvent.changeText(pass, password);
    await fireEvent.changeText(again, confirm);
    await fireEvent.press(screen.getByText(t.auth.register.submit));
  };

  test("senhas diferentes avisam e não criam conta", async () => {
    await render(<Register />);
    await fill("abc12345", "outra");
    expect(screen.getByText(t.auth.register.passwordsDontMatch)).toBeOnTheScreen();
    expect(supabase.auth.signUp).not.toHaveBeenCalled();
  });

  test("cadastro com confirmação por email vai para CheckEmail", async () => {
    supabase.auth.signUp.mockResolvedValueOnce({
      data: { user: { identities: [{}] }, session: null },
      error: null,
    });
    await render(<Register />);
    await fill("abc12345", "abc12345");
    expect(supabase.auth.signUp).toHaveBeenCalledWith({
      email: "ana@x.com",
      password: "abc12345",
      options: { data: { name: "Ana" }, emailRedirectTo: "gymmaxxing://auth-callback" },
    });
    expect(router.replace).toHaveBeenCalledWith({
      pathname: "/CheckEmail",
      params: { email: "ana@x.com" },
    });
  });

  test("email que já tem conta avisa em vez de mandar para CheckEmail", async () => {
    supabase.auth.signUp.mockResolvedValueOnce({
      data: { user: { identities: [] }, session: null },
      error: null,
    });
    await render(<Register />);
    await fill("abc12345", "abc12345");
    expect(screen.getByText(t.auth.register.accountExists)).toBeOnTheScreen();
    expect(router.replace).not.toHaveBeenCalled();
  });

  test.each([
    ["weak_password", t.auth.register.weakPassword],
    ["email_address_invalid", t.auth.register.invalidEmail],
    ["over_email_send_rate_limit", t.auth.register.tooManyEmails],
    ["other", t.auth.register.failed],
  ])("erro %p mostra a mensagem certa", async (code, message) => {
    supabase.auth.signUp.mockResolvedValueOnce({ data: {}, error: { message: "x", code } });
    await render(<Register />);
    await fill("abc12345", "abc12345");
    expect(screen.getByText(message)).toBeOnTheScreen();
  });
});

describe("GoogleButton", () => {
  test("login ok vai para a rota pós-login", async () => {
    signedIn();
    google.mockResolvedValueOnce("success");
    await render(<GoogleButton onError={jest.fn()} />);
    await fireEvent.press(screen.getByText(t.auth.google.continue));
    expect(router.replace).toHaveBeenCalledWith("/(tabs)/Home");
  });

  test("falha mostra o erro; cancelar não", async () => {
    const onError = jest.fn();
    google.mockResolvedValueOnce("failed").mockResolvedValueOnce("cancelled");
    await render(<GoogleButton onError={onError} />);
    await fireEvent.press(screen.getByText(t.auth.google.continue));
    expect(onError).toHaveBeenLastCalledWith(t.auth.google.failed);
    await fireEvent.press(screen.getByText(t.auth.google.continue));
    expect(onError).toHaveBeenLastCalledWith(null);
    expect(router.replace).not.toHaveBeenCalled();
  });
});
