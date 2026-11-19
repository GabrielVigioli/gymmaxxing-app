import { useState } from "react";
import { FlatList, Modal, Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { foldText, useI18n } from "@/i18n";

type Item = { key: string; label: string; count?: number };

type ExercisePickerModalProps = {
  visible: boolean;
  items: Item[];
  selected: string | null;
  onSelect: (key: string) => void;
  onClose: () => void;
};

// Busca para achar o gráfico de um exercício quando a fileira de chips é longa
export default function ExercisePickerModal({
  visible,
  items,
  selected,
  onSelect,
  onClose,
}: ExercisePickerModalProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const folded = foldText(query.trim());
  const results = items.filter((item) => foldText(item.label).includes(folded));

  const close = () => {
    setQuery("");
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <View className="flex-1 bg-[#0A0A0A] px-5 pt-20">
        <Pressable
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel={t.common.back}
          className="mb-4 h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
        >
          <Text className="text-lg font-bold text-white">‹</Text>
        </Pressable>
        <Text className="mb-4 text-3xl font-bold text-white">
          {t.progress.findLift}
        </Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t.progress.searchLift}
          placeholderTextColor="#A1A1AA"
          autoFocus
          autoCorrect={false}
          returnKeyType="search"
          className="mb-3 rounded-2xl border border-neutral-800 bg-[#151515] p-4 text-base text-white"
        />
        <FlatList
          data={results}
          keyExtractor={(item) => item.key}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingBottom: 40 }}
          renderItem={({ item }) => {
            const active = item.key === selected;
            return (
              <Pressable
                onPress={() => {
                  onSelect(item.key);
                  close();
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                className={
                  active ?
                    "mb-2 flex-row items-center justify-between rounded-2xl border border-green-500 bg-green-500/10 px-4 py-4 active:opacity-70"
                  : "mb-2 flex-row items-center justify-between rounded-2xl border border-neutral-800 bg-[#151515] px-4 py-4 active:opacity-70"
                }
              >
                <Text
                  className={
                    active ?
                      "flex-1 text-base font-semibold text-green-500"
                    : "flex-1 text-base font-semibold text-white"
                  }
                >
                  {item.label}
                </Text>
                {item.count !== undefined && (
                  <Text className="ml-3 text-sm text-neutral-500">
                    {t.common.workouts(item.count)}
                  </Text>
                )}
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View className="items-center pt-6">
              <Ionicons name="search" size={24} color="#525252" />
              <Text className="mt-2 text-center text-sm text-neutral-500">
                {t.progress.noLiftMatch}
              </Text>
            </View>
          }
        />
      </View>
    </Modal>
  );
}
