import { useState } from "react";
import { Modal, View, Text, Pressable, ScrollView } from "react-native";
import {
  GestureHandlerRootView,
  GestureDetector,
} from "react-native-gesture-handler";
import ReorderableList, { reorderItems } from "react-native-reorderable-list";
import { Ionicons } from "@expo/vector-icons";
import { WithReorderPan, useLongPressDrag, ReorderPanGesture } from "@/lib/reorder";
import { ExerciseSession } from "@/types/workoutSession";
import type { ExerciseAdd } from "@/types/exerciseAdd";
import AddExerciseSearch, {
  searchCatalog,
} from "@/components/workout/AddExerciseSearch";
import { exerciseLabel, muscleLabel, useI18n } from "@/i18n";
import { useCustomExercises } from "@/lib/customExercises";

type ExerciseListSheetProps = {
  visible: boolean;
  exercises: ExerciseSession[];
  currentIndex: number;
  onSelect: (index: number) => void;
  onReorder: (exercises: ExerciseSession[]) => void;
  // Exercício novo só para este treino (o plano não muda)
  onAdd: (exercise: ExerciseAdd) => void;
  // Abre direto na busca (treino livre adicionando o próximo exercício)
  addOnly?: boolean;
  onClose: () => void;
};

export default function ExerciseListSheet({
  visible,
  exercises,
  currentIndex,
  onSelect,
  onReorder,
  onAdd,
  addOnly = false,
  onClose,
}: ExerciseListSheetProps) {
  const { t } = useI18n();
  // Modo busca dentro da própria folha, para não abrir um Modal sobre outro
  const [addingState, setAdding] = useState(false);
  // Lista vazia (treino livre começando) não tem o que mostrar: vai à busca
  const adding = addingState || addOnly || exercises.length === 0;
  const [search, setSearch] = useState("");

  const close = () => {
    setAdding(false);
    setSearch("");
    onClose();
  };

  const [customExercises] = useCustomExercises();

  const results = searchCatalog(
    search,
    (exercise) => exercises.some((used) => used.name === exercise.name),
    customExercises,
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={close}
    >
      {/* Dentro de um Modal no Android os gestos precisam de um root próprio */}
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View className="flex-1 justify-end bg-black/60">
          <Pressable className="flex-1" onPress={close} />

          <View
            className={
              adding ?
                "h-[80%] rounded-t-3xl border-t border-neutral-800 bg-[#151515]"
              : "max-h-[80%] rounded-t-3xl border-t border-neutral-800 bg-[#151515]"
            }
          >
            <View className="items-center pt-3">
              <View className="h-1 w-10 rounded-full bg-neutral-700" />
            </View>

            <View className="px-5 pb-3 pt-4">
              <Text className="text-2xl font-bold text-white">
                {adding ? t.execute.list.add : t.execute.list.title}
              </Text>
              <Text className="mt-1 text-sm text-neutral-400">
                {adding ? t.execute.list.addHint : t.execute.list.hint}
              </Text>
            </View>

            {adding ?
              <ScrollView
                className="flex-1"
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                <AddExerciseSearch
                  search={search}
                  results={results}
                  onSearch={setSearch}
                  onSelect={(exercise) => {
                    onAdd(exercise);
                    close();
                  }}
                />
              </ScrollView>
            : <WithReorderPan>
                {(panGesture) => (
                  <ReorderableList
                    panGesture={panGesture}
                    data={exercises}
                    keyExtractor={(exercise) => exercise.id}
                    onReorder={({ from, to }) =>
                      onReorder(reorderItems(exercises, from, to))
                    }
                    // Encolhe e rola quando a lista é maior que a tela
                    style={{ flexGrow: 0, flexShrink: 1 }}
                    contentContainerStyle={{ paddingHorizontal: 20 }}
                    renderItem={({ item, index }) => (
                      <ExerciseListRow
                        panGesture={panGesture}
                        exercise={item}
                        isCurrent={index === currentIndex}
                        onPress={() => {
                          onSelect(index);
                          close();
                        }}
                      />
                    )}
                  />
                )}
              </WithReorderPan>
            }

            <View className="gap-3 border-t border-neutral-800 px-5 pb-10 pt-4">
              {!adding && (
                <Pressable
                  onPress={() => setAdding(true)}
                  accessibilityRole="button"
                  className="flex-row items-center justify-center rounded-2xl border border-dashed border-green-500/50 py-4 active:opacity-70"
                >
                  <Ionicons name="add" size={20} color="#22c55e" />
                  <Text className="ml-1.5 text-lg font-bold text-green-500">
                    {t.execute.list.add}
                  </Text>
                </Pressable>
              )}
              <Pressable
                onPress={() => {
                  if (!adding) {
                    close();
                    return;
                  }
                  setAdding(false);
                  setSearch("");
                }}
                className="rounded-2xl bg-neutral-800 py-4 active:opacity-80"
              >
                <Text className="text-center text-lg font-bold text-white">
                  {adding ? t.common.back : t.common.done}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

function ExerciseListRow({
  exercise,
  isCurrent,
  panGesture,
  onPress,
}: {
  exercise: ExerciseSession;
  isCurrent: boolean;
  panGesture: ReorderPanGesture;
  onPress: () => void;
}) {
  const { t } = useI18n();
  const longPress = useLongPressDrag(panGesture);
  const done = exercise.sets.length >= exercise.targetSets;

  return (
    <GestureDetector gesture={longPress}>
      <Pressable
        onPress={onPress}
        className={
          isCurrent ?
            "mb-2 flex-row items-center rounded-2xl border border-green-500/60 bg-green-500/10 py-3 pl-2 pr-4"
          : "mb-2 flex-row items-center rounded-2xl border border-neutral-800 bg-[#202020] py-3 pl-2 pr-4"
        }
      >
        <View className="px-2 py-1">
          <Ionicons name="reorder-three" size={22} color="#737373" />
        </View>

        <View className="flex-1 pr-3">
          <Text
            className={
              done ?
                "text-base font-semibold text-neutral-500"
              : "text-base font-semibold text-white"
            }
          >
            {exerciseLabel(exercise.name)}
          </Text>
          <Text className="mt-1 text-xs text-neutral-500">
            {isCurrent ? t.execute.list.now : ""}
            {muscleLabel(exercise.muscleGroup)}
          </Text>
        </View>

        <Text
          className={
            done ?
              "text-sm font-bold text-green-500"
            : "text-sm font-bold text-neutral-400"
          }
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {done ? "✓ " : ""}
          {exercise.sets.length}/{exercise.targetSets}
        </Text>
      </Pressable>
    </GestureDetector>
  );
}
