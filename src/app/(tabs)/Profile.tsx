import {
  View,
  Text,
  Pressable,
  Switch,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import ConfirmDialog from "@/components/execute/ConfirmDialog";
import MuscleMap, { MuscleRow } from "@/components/profile/MuscleMap";
import StrengthLevelRow from "@/components/profile/StrengthLevelRow";
import WeeklyGoalCard from "@/components/profile/WeeklyGoalCard";
import ChallengeMedalsCard from "@/components/profile/ChallengeMedalsCard";
import { useWeeklyGoal } from "@/lib/weeklyGoal";
import { computeStreak } from "@/utils/streak";
import {
  computeRecovery,
  getRecoveryLabel,
  recentMuscleWork,
} from "@/utils/recovery";
import {
  STRENGTH_LEVELS,
  strengthLevelName,
  STRENGTH_LIFTS,
  estimateOneRepMax,
  getStrengthLevel,
} from "@/utils/strengthLevels";
import { usePreferences } from "@/lib/preferences";
import { formatHeight, formatWeight, kgToLbs, weightUnit } from "@/utils/units";
import { TRAINED_COLORS } from "@/components/MuscleBody";
import {
  MuscleSets,
  effectiveSets,
  formatMuscleSets,
  sumMuscleSets,
  toIntensityLevels,
} from "@/utils/muscleWork";
import { LANGUAGES, exerciseLabel, muscleLabel, useI18n } from "@/i18n";

import { getCurrentUser } from "@/lib/currentUser";
import { getMyPrivacy, getMyUsername, setMyPrivacy } from "@/lib/social";
import UsernameEditModal from "@/components/social/UsernameEditModal";
const MUSCLE_MAP_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

const recoveryColors = ["#dc2626", "#f59e0b", "#a3e635", "#22c55e"];

type MapMode = "trained" | "recovery";

const getRecoveryIntensity = (percent: number) => {
  if (percent >= 100) return 4;
  if (percent >= 70) return 3;
  if (percent >= 40) return 2;
  return 1;
};


function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 items-center rounded-2xl border border-neutral-800 bg-[#151515] p-4">
      <Text
        className="text-xl font-bold text-white"
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {value}
      </Text>
      <Text className="mt-1 text-center text-xs text-neutral-500">{label}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const { t, language, setLanguage } = useI18n();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState("");
  // Muda a cada carga do perfil para remontar o card de medalhas
  const [loadCount, setLoadCount] = useState(0);
  const [username, setUsername] = useState<string | null>(null);
  const [usernameModal, setUsernameModal] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [privacyError, setPrivacyError] = useState(false);
  const [memberSince, setMemberSince] = useState("");
  const [totalWorkouts, setTotalWorkouts] = useState(0);
  const [startedAts, setStartedAts] = useState<string[]>([]);
  const goal = useWeeklyGoal();
  const [totalVolume, setTotalVolume] = useState(0);
  const [setsByGroup, setSetsByGroup] = useState<Record<string, MuscleSets>>(
    {},
  );
  const [bestOneRepMax, setBestOneRepMax] = useState<Record<string, number>>(
    {},
  );
  const [recoveryByGroup, setRecoveryByGroup] = useState<
    Record<string, number>
  >({});
  const [mapMode, setMapMode] = useState<MapMode>("recovery");
  const [logoutDialogVisible, setLogoutDialogVisible] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [loading, setLoading] = useState(true);
  const { profile, unitSystem } = usePreferences();
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

  const loadProfile = async () => {
    const user = await getCurrentUser();

    if (!user) {
      router.replace("/Login");
      return;
    }

    setName(user.user_metadata.name ?? "");
    setEmail(user.email ?? "");
    setUserId(user.id);
    setLoadCount((n) => n + 1);
    // Sem rede, o username só não aparece
    getMyUsername().then(setUsername).catch(() => {});
    getMyPrivacy().then(setIsPrivate).catch(() => {});

    setMemberSince(user.created_at);

    const { data, error } = await supabase
      .from("workout_sessions")
      .select(
        "id, started_at, session_exercises(name, muscle_group, session_sets(weight, reps, is_warmup))",
      );

    if (error) {
      console.log("Erro ao carregar estatísticas:", error);
      setLoading(false);
      return;
    }

    setTotalWorkouts(data.length);
    setStartedAts(data.map((session) => session.started_at));
    setTotalVolume(
      Math.round(
        data
          .flatMap((session) => session.session_exercises)
          .flatMap((exercise) => exercise.session_sets)
          // Volume inclui o aquecimento
          .reduce((acc, set) => acc + set.weight * set.reps, 0),
      ),
    );

    const recentWork = recentMuscleWork(
      data.map((session) => ({
        startedAt: session.started_at,
        exercises: session.session_exercises.map((exercise) => ({
          name: exercise.name,
          muscleGroup: exercise.muscle_group,
          sets: exercise.session_sets.filter((set) => !set.is_warmup).length,
        })),
      })),
    );

    setRecoveryByGroup(computeRecovery(recentWork));

    const since = Date.now() - MUSCLE_MAP_DAYS * DAY_MS;

    setSetsByGroup(
      sumMuscleSets(
        data
          .filter((session) => new Date(session.started_at).getTime() >= since)
          .flatMap((session) => session.session_exercises)
          .map((exercise) => ({
            name: exercise.name,
            muscleGroup: exercise.muscle_group,
            sets: exercise.session_sets.filter((set) => !set.is_warmup).length,
          })),
      ),
    );

    const bestByLift: Record<string, number> = {};
    data
      .flatMap((session) => session.session_exercises)
      .filter((exercise) => STRENGTH_LIFTS.includes(exercise.name))
      .forEach((exercise) => {
        exercise.session_sets.filter((set) => !set.is_warmup).forEach((set) => {
          bestByLift[exercise.name] = Math.max(
            bestByLift[exercise.name] ?? 0,
            estimateOneRepMax(set.weight, set.reps),
          );
        });
      });
    setBestOneRepMax(bestByLift);
    setLoading(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, []),
  );

  const deleteAccount = async () => {
    if (deletingAccount) return;

    setDeletingAccount(true);
    setDeleteFailed(false);

    const { error } = await supabase.rpc("delete_account");

    if (error) {
      console.log("Erro ao apagar conta:", error);
      setDeletingAccount(false);
      setDeleteFailed(true);
      return;
    }

    await supabase.auth.signOut({ scope: "local" });
    setDeletingAccount(false);
    setDeleteDialogVisible(false);
    router.replace("/Login");
  };

  const logOut = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    const { error } = await supabase.auth.signOut();
    setLoggingOut(false);

    if (error) {
      console.log("Erro ao sair:", error);
      return;
    }

    setLogoutDialogVisible(false);
    router.replace("/Login");
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#0A0A0A]">
        <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-green-500/10">
          <ActivityIndicator size="small" color="#22c55e" />
        </View>
        <Text className="text-lg font-bold text-white">
          {t.profile.loading}
        </Text>
      </View>
    );
  }

  const initial = (name || email).charAt(0).toUpperCase();

  const trainedRanked = Object.entries(setsByGroup)
    .filter(([, sets]) => effectiveSets(sets) > 0)
    .sort((a, b) => effectiveSets(b[1]) - effectiveSets(a[1]));
  const maxSets = trainedRanked[0] ? effectiveSets(trainedRanked[0][1]) : 0;

  const trainedIntensity = toIntensityLevels(
    Object.fromEntries(
      trainedRanked.map(([group, sets]) => [group, effectiveSets(sets)]),
    ),
    TRAINED_COLORS.length,
  );

  const trainedRows: MuscleRow[] = trainedRanked.map(([group, sets]) => ({
    group: muscleLabel(group),
    detail: formatMuscleSets(sets),
    fraction: effectiveSets(sets) / maxSets,
    color: "#22c55e",
  }));

  const recoveryIntensity = Object.fromEntries(
    Object.entries(recoveryByGroup).map(([group, percent]) => [
      group,
      getRecoveryIntensity(percent),
    ]),
  );

  const recoveryRows: MuscleRow[] = Object.entries(recoveryByGroup)
    .sort((a, b) => a[1] - b[1])
    .map(([group, percent]) => ({
      group: muscleLabel(group),
      detail: `${getRecoveryLabel(percent)}, ${percent}%`,
      fraction: percent / 100,
      color: recoveryColors[getRecoveryIntensity(percent) - 1],
    }));

  return (
    <View className="flex-1 bg-[#0A0A0A]">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-28 pb-10"
        showsVerticalScrollIndicator={false}
      >
        <View className="items-center">
          <View className="mb-4 h-24 w-24 items-center justify-center rounded-full bg-green-500/15">
            <Text className="text-4xl font-bold text-green-500">{initial}</Text>
          </View>
          <Text className="text-2xl font-bold text-white">
            {name || t.profile.yourProfile}
          </Text>
          <Pressable
            onPress={() => setUsernameModal(true)}
            className="mt-1 flex-row items-center active:opacity-70"
          >
            <Text className="text-sm font-semibold text-green-500">
              {username ? `@${username}` : t.social.addUsername}
            </Text>
            <Ionicons name="pencil" size={12} color="#22c55e" style={{ marginLeft: 6 }} />
          </Pressable>
          <Text className="mt-1 text-sm text-neutral-400">{email}</Text>
          {memberSince !== "" && (
            <Text className="mt-1 text-xs text-neutral-500">
              {t.profile.memberSince(
                t.profile.monthYear(
                  t.dates.months[new Date(memberSince).getMonth()],
                  new Date(memberSince).getFullYear(),
                ),
              )}
            </Text>
          )}

          {profile?.heightCm && profile.weightKg && profile.birthYear ?
            <View className="mt-4 flex-row gap-2">
              {[
                t.profile.years(new Date().getFullYear() - profile.birthYear),
                formatHeight(profile.heightCm, unitSystem),
                formatWeight(profile.weightKg, unitSystem),
              ].map((item) => (
                <View
                  key={item}
                  className="rounded-full border border-neutral-800 bg-[#151515] px-3 py-1.5"
                >
                  <Text className="text-sm font-semibold text-neutral-300">
                    {item}
                  </Text>
                </View>
              ))}
            </View>
          : <Text className="mt-4 text-sm text-neutral-500">
              {t.profile.addDetails}
            </Text>
          }

          <Pressable
            onPress={() =>
              router.push({ pathname: "/Onboarding", params: { mode: "edit" } })
            }
            className="mt-4 rounded-full border border-neutral-700 px-5 py-2 active:opacity-70"
          >
            <Text className="text-sm font-semibold text-white">
              {t.profile.edit}
            </Text>
          </Pressable>
        </View>

        <View className="mt-8 flex-row gap-3">
          <StatTile label={t.profile.workouts} value={String(totalWorkouts)} />
          <StatTile
            label={t.profile.bestStreak}
            value={String(computeStreak(startedAts, goal.perWeek).best)}
          />
          <StatTile
            label={t.profile.lifted(weightUnit(unitSystem))}
            value={Math.round(
              unitSystem === "imperial" ? kgToLbs(totalVolume) : totalVolume,
            ).toLocaleString()}
          />
        </View>

        <View className="mt-8 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <View className="mb-4 flex-row rounded-xl bg-[#0A0A0A] p-1">
            {(
              [
                ["recovery", t.profile.map.recovery],
                ["trained", t.profile.map.trained],
              ] as const
            ).map(([value, label]) => (
              <Pressable
                key={value}
                onPress={() => setMapMode(value)}
                className={
                  mapMode === value ?
                    "flex-1 rounded-lg bg-neutral-800 py-2"
                  : "flex-1 rounded-lg py-2"
                }
              >
                <Text
                  className={
                    mapMode === value ?
                      "text-center text-sm font-semibold text-white"
                    : "text-center text-sm font-semibold text-neutral-500"
                  }
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text className="text-lg font-bold text-white">
            {mapMode === "recovery" ?
              t.profile.map.recoveryTitle
            : t.profile.map.trainedTitle}
          </Text>
          <Text className="mt-1 mb-4 text-sm text-neutral-400">
            {mapMode === "recovery" ?
              t.profile.map.recoveryHint
            : t.profile.map.trainedHint(MUSCLE_MAP_DAYS)
            }
          </Text>

          {mapMode === "recovery" ?
            <MuscleMap
              intensityByGroup={recoveryIntensity}
              colors={recoveryColors}
              legend={{ low: t.profile.map.fatigued, high: t.profile.map.ready }}
              rows={recoveryRows}
              emptyText=""
            />
          : <MuscleMap
              intensityByGroup={trainedIntensity}
              colors={TRAINED_COLORS}
              legend={{ low: t.profile.map.less, high: t.profile.map.more }}
              rows={trainedRows}
              emptyText={t.profile.map.trainedEmpty}
            />
          }
        </View>

        <View className="mt-4 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <Text className="text-lg font-bold text-white">
            {t.profile.strength.title}
          </Text>
          <Text className="mt-1 mb-4 text-sm text-neutral-400">
            {t.profile.strength.subtitle}
          </Text>

          {!profile?.weightKg || !profile.sex ?
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/Onboarding",
                  params: { mode: "edit" },
                })
              }
              className="rounded-2xl border border-dashed border-neutral-700 p-4 active:opacity-70"
            >
              <Text className="text-center text-sm text-neutral-400">
                {t.profile.strength.needProfile}
              </Text>
            </Pressable>
          : (
            STRENGTH_LIFTS.filter((lift) => bestOneRepMax[lift] > 0).length ===
            0
          ) ?
            <Text className="text-sm text-neutral-500">
              {t.profile.strength.logLift(
                STRENGTH_LIFTS.map(exerciseLabel).join(", "),
              )}
            </Text>
          : <View className="gap-3">
              {STRENGTH_LIFTS.filter((lift) => bestOneRepMax[lift] > 0).map(
                (lift) => {
                  const result = getStrengthLevel(
                    lift,
                    bestOneRepMax[lift],
                    profile.weightKg!,
                    profile.sex!,
                  );
                  if (!result) return null;

                  return (
                    <StrengthLevelRow
                      key={lift}
                      lift={lift}
                      result={result}
                      unitSystem={unitSystem}
                    />
                  );
                },
              )}
            </View>
          }

          <View className="mt-5 flex-row flex-wrap gap-x-3 gap-y-1">
            {STRENGTH_LEVELS.map((level, index) => (
              <View key={level.name} className="flex-row items-center gap-1.5">
                <View
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: level.color }}
                />
                <Text className="text-xs text-neutral-500">
                  {strengthLevelName(index)}
                </Text>
              </View>
            ))}
          </View>
          <Text className="mt-3 text-xs text-neutral-600">
            {t.profile.strength.disclaimer}
          </Text>
        </View>

        <Pressable
          onPress={() => router.push("/PersonalRecords")}
          className="mt-8 flex-row items-center rounded-3xl border border-amber-500/30 bg-amber-500/10 p-5 active:opacity-80"
        >
          <Text className="mr-4 text-3xl">🏆</Text>
          <View className="flex-1">
            <Text className="text-lg font-bold text-white">
              {t.profile.prs.title}
            </Text>
            <Text className="mt-0.5 text-sm text-neutral-400">
              {t.profile.prs.subtitle}
            </Text>
          </View>
          <Text className="text-2xl text-neutral-500">›</Text>
        </Pressable>

        <Pressable
          onPress={() => router.navigate("/Progress")}
          className="mt-4 flex-row items-center rounded-3xl border border-neutral-800 bg-[#151515] p-5 active:opacity-80"
        >
          <Text className="mr-4 text-3xl">📏</Text>
          <View className="flex-1">
            <Text className="text-lg font-bold text-white">
              {t.profile.measurements.title}
            </Text>
            <Text className="mt-0.5 text-sm text-neutral-400">
              {t.profile.measurements.subtitle}
            </Text>
          </View>
          <Text className="text-2xl text-neutral-500">›</Text>
        </Pressable>

        <WeeklyGoalCard />

        {userId !== "" && (
          <ChallengeMedalsCard key={loadCount} userId={userId} />
        )}

        <View className="mt-4 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <View className="flex-row items-center">
            <View className="flex-1 pr-3">
              <Text className="text-base font-semibold text-white">
                {t.social.privateTitle}
              </Text>
              <Text className="mt-0.5 text-xs text-neutral-400">
                {t.social.privateHint}
              </Text>
            </View>
            <Switch
              value={isPrivate}
              disabled={savingPrivacy}
              onValueChange={async (value) => {
                setIsPrivate(value);
                setPrivacyError(false);
                setSavingPrivacy(true);
                if (!(await setMyPrivacy(value))) {
                  setIsPrivate(!value);
                  setPrivacyError(true);
                }
                setSavingPrivacy(false);
              }}
              trackColor={{ false: "#404040", true: "#16a34a" }}
              thumbColor="#fff"
            />
          </View>
          {privacyError && (
            <Text className="mt-2 text-xs font-semibold text-red-500">
              {t.social.privateSaveFailed}
            </Text>
          )}
        </View>

        <View className="mt-4 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <View className="flex-row items-center">
            <Ionicons name="language" size={20} color="#a3a3a3" />
            <Text className="ml-2 text-lg font-bold text-white">
              {t.profile.language.title}
            </Text>
          </View>
          <Text className="mt-1 mb-4 text-sm text-neutral-400">
            {t.profile.language.subtitle}
          </Text>
          <View className="flex-row rounded-xl bg-[#0A0A0A] p-1">
            {LANGUAGES.map((option) => (
              <Pressable
                key={option.value}
                onPress={() => setLanguage(option.value)}
                className={
                  language === option.value ?
                    "flex-1 rounded-lg bg-neutral-800 py-2.5"
                  : "flex-1 rounded-lg py-2.5"
                }
              >
                <Text
                  className={
                    language === option.value ?
                      "text-center text-sm font-semibold text-white"
                    : "text-center text-sm font-semibold text-neutral-500"
                  }
                >
                  {option.flag} {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable
          onPress={() => setLogoutDialogVisible(true)}
          className="mt-10 rounded-2xl border border-neutral-800 bg-[#151515] py-4 active:opacity-70"
        >
          <Text className="text-center text-base font-bold text-red-500">
            {t.profile.logout.button}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setDeleteDialogVisible(true)}
          className="mt-6 py-2 active:opacity-70"
        >
          <Text className="text-center text-sm font-semibold text-red-500/80">
            {t.profile.deleteAccount.button}
          </Text>
        </Pressable>
      </ScrollView>

      <ConfirmDialog
        visible={deleteDialogVisible}
        title={
          deleteFailed ?
            t.profile.deleteAccount.failedTitle
          : t.profile.deleteAccount.title
        }
        message={
          deleteFailed ?
            t.common.connectionError
          : t.profile.deleteAccount.message
        }
        confirmLabel={
          deletingAccount ? t.common.deleting
          : deleteFailed ?
            t.common.tryAgain
          : t.profile.deleteAccount.button
        }
        cancelLabel={t.profile.deleteAccount.keep}
        destructive
        onConfirm={deleteAccount}
        onCancel={() => {
          if (deletingAccount) return;
          setDeleteFailed(false);
          setDeleteDialogVisible(false);
        }}
      />

      <ConfirmDialog
        visible={logoutDialogVisible}
        title={t.profile.logout.title}
        message={t.profile.logout.message}
        confirmLabel={
          loggingOut ? t.profile.logout.loggingOut : t.profile.logout.button
        }
        cancelLabel={t.common.cancel}
        destructive
        onConfirm={logOut}
        onCancel={() => {
          if (loggingOut) return;
          setLogoutDialogVisible(false);
        }}
      />
      <UsernameEditModal
        visible={usernameModal}
        current={username}
        onSaved={setUsername}
        onClose={() => setUsernameModal(false)}
      />
    </View>
  );
}
