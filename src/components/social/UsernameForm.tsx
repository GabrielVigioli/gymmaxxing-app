import { View, Text, TextInput, Pressable } from "react-native";
import { useState } from "react";
import { useI18n } from "@/i18n";
import { isValidUsername, setUsername } from "@/lib/social";

export default function UsernameForm({
  onSaved,
  initial = "",
}: {
  onSaved: (username: string) => void;
  initial?: string;
}) {
  const { t } = useI18n();
  const [value, setValue] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setError(null);
    const result = await setUsername(value);
    setSaving(false);
    if (result.ok) {
      // O servidor salva em minúsculas, então espelhamos isso na tela
      onSaved(value.trim().toLowerCase());
    } else {
      setError(t.social.errors[result.error]);
    }
  };

  return (
    <View>
      <Text className="mb-2 text-lg font-semibold text-white">
        {t.social.chooseTitle}
      </Text>
      <Text className="mb-4 text-sm text-neutral-400">
        {t.social.chooseHint}
      </Text>
      <TextInput
        value={value}
        onChangeText={setValue}
        placeholder={t.social.placeholder}
        placeholderTextColor="#71717A"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={20}
        className="rounded-2xl bg-[#202020] px-4 py-4 text-white"
      />
      {error && (
        <Text className="mt-4 text-center text-sm font-semibold text-red-500">
          {error}
        </Text>
      )}
      <Pressable
        onPress={save}
        disabled={saving || !isValidUsername(value)}
        className="mt-5 items-center rounded-2xl bg-green-500 py-4 disabled:opacity-50"
      >
        <Text className="font-bold text-white">{t.social.save}</Text>
      </Pressable>
    </View>
  );
}
