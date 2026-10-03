import { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ActivityIndicator,
  ScrollView,
  Switch,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useKeepAwake } from "expo-keep-awake";
import ConfirmDialog from "@/components/execute/ConfirmDialog";
import { cleanDecimal } from "@/components/progress/BodyWeightCard";
import { CARDIO_KINDS, CardioKind, logCardio } from "@/lib/cardio";
import {
  ActiveCardio,
  clearActiveCardio,
  elapsedMs,
  loadActiveCardio,
  pauseActiveCardio,
  resumeActiveCardio,
  saveActiveCardio,
  startActiveCardio,
} from "@/lib/activeCardio";
import {
  beginTrack,
  clearTrack,
  loadTrack,
  startGps,
  stopGps,
  updateTrack,
} from "@/lib/gpsTracker";
import { CARDIO_ICONS } from "@/components/cardio/cardioIcons";
import RouteTrace from "@/components/cardio/RouteTrace";
import ShareSheet from "@/components/share/ShareSheet";
import CardioShareCard from "@/components/share/CardioShareCard";
import { formatCardDate } from "@/utils/formatSessionDate";
import { usePreferences } from "@/lib/preferences";
import {
  GpsTrack,
  createTrack,
  currentSpeed,
  gpsSignal,
  pauseTrack,
  resumeTrack,
} from "@/utils/gpsTrack";
import {
  KM_PER_MILE,
  displayToMeters,
  distanceUnit,
  metersToDisplay,
} from "@/utils/units";
import { useI18n } from "@/i18n";

const pad = (n: number) => String(n).padStart(2, "0");

const formatClock = (ms: number) => {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};

// GPS ligado por padrão só no que costuma ser ao ar livre
const GPS_BY_DEFAULT: CardioKind[] = ["run", "walk", "bike"];
// Velocidade máxima plausível (m/s); acima disso o ponto é salto de GPS
const MAX_SPEED: Record<CardioKind, number> = {
  run: 9,
  walk: 4,
  bike: 25,
  row: 8,
  elliptical: 9,
  swim: 4,
  other: 15,
};
// Bike mostra velocidade; o resto mostra ritmo (min por km/mi)
const usesSpeed = (kind: CardioKind) => kind === "bike";
const MIN_SAVED_DISTANCE_M = 10;

// Botão redondo dos controles do cardio (pausar, retomar, finalizar)
function RoundControl({
  icon,
  label,
  color,
  iconColor,
  big,
  onPress,
}: {
  icon: "play" | "pause" | "stop";
  label: string;
  color: string;
  iconColor: string;
  big?: boolean;
  onPress: () => void;
}) {
  const size = big ? 96 : 72;
  return (
    <View className="items-center">
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        className="items-center justify-center active:opacity-80"
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        }}
      >
        <Ionicons name={icon} size={big ? 38 : 28} color={iconColor} />
      </Pressable>
      <Text className="mt-2 text-xs font-semibold text-neutral-400">{label}</Text>
    </View>
  );
}

type Phase = "loading" | "pick" | "running" | "finishing";

// Grava uma sessão de cardio com cronômetro e, se quiser, GPS (distância, ritmo,
// parciais), como o ExecuteWorkout faz com o treino
export default function RecordCardio() {
  useKeepAwake();
  const { t } = useI18n();
  const text = t.progress.cardio;
  const { unitSystem } = usePreferences();
  const unit = distanceUnit(unitSystem);
  const splitMeters = unitSystem === "imperial" ? KM_PER_MILE * 1000 : 1000;

  const [phase, setPhase] = useState<Phase>("loading");
  const [active, setActive] = useState<ActiveCardio | null>(null);
  const [kind, setKind] = useState<CardioKind>("run");
  const [useGps, setUseGps] = useState(true);
  const [starting, setStarting] = useState(false);
  const [gpsFailed, setGpsFailed] = useState(false);
  const [track, setTrack] = useState<GpsTrack | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [distance, setDistance] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [discardVisible, setDiscardVisible] = useState(false);
  const [shareVisible, setShareVisible] = useState(false);

  useEffect(() => {
    (async () => {
      const saved = await loadActiveCardio();
      if (!saved) {
        setPhase("pick");
        return;
      }
      setActive(saved);
      setKind(saved.kind);
      if (saved.gps) {
        setTrack(await loadTrack());
        // O sistema pode ter derrubado o serviço com o app fechado: religa
        if (saved.runningSince) startGps(text.kinds[saved.kind]);
      }
      setPhase("running");
    })();
    // Só ao abrir a tela
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Redesenha o relógio e lê a trilha que a task de GPS vai gravando
  useEffect(() => {
    if (phase !== "running") return;
    const id = setInterval(() => {
      setNow(Date.now());
      if (active?.gps) loadTrack().then(setTrack);
    }, 1000);
    return () => clearInterval(id);
  }, [phase, active?.gps]);

  const update = (next: ActiveCardio) => {
    setActive(next);
    saveActiveCardio(next);
  };

  const pickKind = (next: CardioKind) => {
    setKind(next);
    setUseGps(GPS_BY_DEFAULT.includes(next));
  };

  const start = async () => {
    if (starting) return;
    setStarting(true);
    setGpsFailed(false);

    // Liga o GPS antes do relógio: o pedido de permissão não entra no tempo
    let gps = false;
    if (useGps) {
      await beginTrack(Date.now(), splitMeters, MAX_SPEED[kind]);
      gps = await startGps(text.kinds[kind]);
      if (!gps) {
        await clearTrack();
        setGpsFailed(true);
      }
    }

    const next = startActiveCardio(kind, gps);
    if (gps) {
      // Recomeça a trilha no instante do relógio; mantém só o sinal já obtido
      setTrack(
        await updateTrack((current) => ({
          ...createTrack(next.startedAt, splitMeters, MAX_SPEED[kind]),
          accuracy: current.accuracy,
          lastFixAt: current.lastFixAt,
        })),
      );
    }
    update(next);
    setNow(Date.now());
    setStarting(false);
    setPhase("running");
  };

  const togglePause = async () => {
    if (!active) return;
    const pausing = active.runningSince !== null;
    const at = Date.now();
    update(pausing ? pauseActiveCardio(active) : resumeActiveCardio(active));
    setNow(at);
    if (active.gps) {
      setTrack(
        await updateTrack((current) =>
          pausing ? pauseTrack(current, at) : resumeTrack(current, at),
        ),
      );
    }
  };

  const finish = async () => {
    if (!active) return;
    const at = Date.now();
    update(active.runningSince ? pauseActiveCardio(active) : active);
    setDistance("");
    if (active.gps) {
      const final = await updateTrack((current) => pauseTrack(current, at));
      stopGps();
      setTrack(final);
      if (final && final.distanceM >= MIN_SAVED_DISTANCE_M) {
        setDistance(String(metersToDisplay(final.distanceM, unitSystem)));
      }
    }
    setPhase("finishing");
  };

  const keepGoing = async () => {
    if (!active) return;
    const at = Date.now();
    update(resumeActiveCardio(active));
    setNow(at);
    if (active.gps) {
      setTrack(await updateTrack((current) => resumeTrack(current, at)));
      startGps(text.kinds[active.kind]);
    }
    setPhase("running");
  };

  const close = async () => {
    await stopGps();
    await clearTrack();
    await clearActiveCardio();
    router.back();
  };

  const elapsed = active ? elapsedMs(active, now) : 0;
  const seconds = Math.round(elapsed / 1000);
  const distanceNumber = Number(distance);
  const distanceValid =
    distance === "" || (Number.isFinite(distanceNumber) && distanceNumber > 0);
  const canSave = seconds >= 60 && distanceValid && !saving;

  const save = async () => {
    if (!active || !canSave) return;
    setSaving(true);
    const saved = await logCardio({
      id: active.id,
      kind: active.kind,
      durationSeconds: seconds,
      distanceM:
        distance === "" ? null : (
          Math.round(displayToMeters(distanceNumber, unitSystem))
        ),
      startedAt: active.startedAt,
      gps: active.gps,
    });
    setSaving(false);
    if (!saved) {
      // A sessão continua guardada no aparelho; dá para tentar de novo
      setSaveFailed(true);
      return;
    }
    await close();
  };

  // Ritmo em min por km/mi, ou velocidade em km/h ou mph
  const formatRate = (metersPerSecond: number | null) => {
    if (!metersPerSecond || metersPerSecond <= 0) return "--";
    if (usesSpeed(active?.kind ?? kind)) {
      const perHour = (metersPerSecond * 3600) / splitMeters;
      return perHour.toFixed(1);
    }
    const secondsPerUnit = splitMeters / metersPerSecond;
    if (secondsPerUnit >= 60 * 60) return "--";
    return formatClock(secondsPerUnit * 1000);
  };
  const rateUnit =
    usesSpeed(active?.kind ?? kind) ?
      unitSystem === "imperial" ? "mph" : "km/h"
    : `/${unit}`;
  const splitName = unit.charAt(0).toUpperCase() + unit.slice(1);

  const gpsDistance = track?.distanceM ?? 0;
  const lastSplit = track?.splits[track.splits.length - 1] ?? null;
  const formatRemaining = (meters: number) =>
    unitSystem === "imperial" ?
      `${(meters / (KM_PER_MILE * 1000)).toFixed(2)} mi`
    : `${Math.round(meters)} m`;
  const avgSpeed = elapsed > 0 ? gpsDistance / (elapsed / 1000) : null;
  const signal = track ? gpsSignal(track, now) : "searching";
  const paused = !active?.runningSince;

  if (phase === "loading") {
    return (
      <View className="flex-1 items-center justify-center bg-[#0A0A0A]">
        <ActivityIndicator color="#a3a3a3" />
      </View>
    );
  }

  const splitsList = (limit?: number) => {
    const splits = track?.splits ?? [];
    const shown = splits
      .map((ms, index) => ({ ms, n: index + 1 }))
      .reverse()
      .slice(0, limit);
    if (shown.length === 0) return null;
    const fastest = Math.min(...splits);
    return (
      <View className="mt-5">
        <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
          {text.splits}
        </Text>
        {shown.map(({ ms, n }) => (
          <View
            key={n}
            className="flex-row items-center justify-between border-b border-neutral-900 py-2"
          >
            <Text className="text-base text-neutral-400">
              {text.split(n, splitName)}
            </Text>
            <Text
              className={
                ms === fastest && splits.length > 1 ?
                  "text-base font-bold text-green-400"
                : "text-base font-semibold text-white"
              }
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {usesSpeed(active?.kind ?? kind) ?
                `${formatRate(splitMeters / (ms / 1000))} ${rateUnit}`
              : formatClock(ms)}
            </Text>
          </View>
        ))}
      </View>
    );
  };

  return (
    <View className="flex-1 bg-[#0A0A0A] px-5 pb-8 pt-16">
      {phase === "pick" && (
        <>
          <Pressable
            onPress={() => router.back()}
            className="h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
          >
            <Text className="text-base font-bold text-white">✕</Text>
          </Pressable>
          <Text className="mt-8 text-3xl font-bold text-white">{text.title}</Text>
          <Text className="mt-2 text-base text-neutral-400">{text.pickKind}</Text>
          <View className="mt-6 flex-row flex-wrap gap-3">
            {CARDIO_KINDS.map((k) => (
              <Pressable
                key={k}
                onPress={() => pickKind(k)}
                className={
                  k === kind ?
                    "w-[47%] flex-row items-center rounded-2xl border-2 border-green-500 bg-green-500/15 px-4 py-4"
                  : "w-[47%] flex-row items-center rounded-2xl border border-neutral-800 bg-[#151515] px-4 py-4"
                }
              >
                <Ionicons name={CARDIO_ICONS[k]} size={22} color="#fff" />
                <Text className="ml-3 text-base font-semibold text-white">
                  {text.kinds[k]}
                </Text>
              </Pressable>
            ))}
          </View>

          <View className="mt-6 flex-row items-center rounded-2xl border border-neutral-800 bg-[#151515] px-4 py-3">
            <Ionicons name="navigate" size={20} color="#a3a3a3" />
            <View className="ml-3 flex-1">
              <Text className="text-base font-semibold text-white">{text.gps}</Text>
              <Text className="text-xs text-neutral-500">{text.gpsHint}</Text>
            </View>
            <Switch
              value={useGps}
              onValueChange={setUseGps}
              trackColor={{ false: "#404040", true: "#16a34a" }}
              thumbColor="#fff"
            />
          </View>

          <View className="flex-1" />
          <Pressable
            onPress={start}
            disabled={starting}
            className="items-center rounded-2xl bg-green-500 py-5 active:opacity-80"
          >
            {starting ?
              <ActivityIndicator color="#fff" />
            : <Text className="text-lg font-bold text-white">{text.start}</Text>}
          </Pressable>
        </>
      )}

      {phase === "running" && active && (
        <>
          <View className="flex-row items-center">
            <View className="flex-row items-center rounded-full bg-neutral-900 px-3 py-1.5">
              <Ionicons name={CARDIO_ICONS[active.kind]} size={16} color="#d4d4d4" />
              <Text className="ml-2 text-sm font-semibold text-neutral-200">
                {text.kinds[active.kind]}
              </Text>
            </View>
            <View className="flex-1" />
            {active.gps && (
              <View className="flex-row items-center rounded-full bg-neutral-900 px-3 py-1.5">
                <Ionicons
                  name="navigate"
                  size={13}
                  color={
                    signal === "good" ? "#22c55e"
                    : signal === "weak" ? "#fbbf24"
                    : "#737373"
                  }
                />
                <Text className="ml-1.5 text-xs font-semibold text-neutral-300">
                  {signal === "good" ?
                    text.gpsGood
                  : signal === "weak" ?
                    text.gpsWeak
                  : text.gpsSearching}
                </Text>
              </View>
            )}
          </View>
          {gpsFailed && (
            <Text className="mt-3 text-sm text-amber-400">{text.gpsUnavailable}</Text>
          )}

          <ScrollView
            className="mt-2 flex-1"
            contentContainerClassName="flex-grow justify-center pb-4"
            showsVerticalScrollIndicator={false}
          >
            {/* Estado: gravando (verde) ou pausado (âmbar) */}
            <View className="mb-2 flex-row items-center justify-center">
              <View
                className={
                  paused ?
                    "h-2 w-2 rounded-full bg-amber-400"
                  : "h-2 w-2 rounded-full bg-green-500"
                }
              />
              <Text
                className={
                  paused ?
                    "ml-2 text-xs font-bold uppercase tracking-[3px] text-amber-400"
                  : "ml-2 text-xs font-bold uppercase tracking-[3px] text-green-500"
                }
              >
                {paused ? text.paused : text.recording}
              </Text>
            </View>

            {/* Número principal: distância com GPS, tempo sem */}
            <View className="items-center" style={{ opacity: paused ? 0.55 : 1 }}>
              <Text
                className="font-bold text-white"
                style={{
                  fontSize: 96,
                  lineHeight: 104,
                  fontVariant: ["tabular-nums"],
                  letterSpacing: -2,
                }}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {active.gps ?
                  metersToDisplay(gpsDistance, unitSystem).toFixed(2)
                : formatClock(elapsed)}
              </Text>
              {active.gps && (
                <Text className="text-sm font-semibold uppercase tracking-[3px] text-neutral-500">
                  {text.distanceLabel} · {unit}
                </Text>
              )}
            </View>

            {active.gps && (
              <>
                {/* Faixa de métricas, separadas por fios finos */}
                <View className="mt-8 flex-row border-y border-neutral-900 py-4">
                  {[
                    { label: text.total, value: formatClock(elapsed), unit: "" },
                    {
                      label: usesSpeed(active.kind) ? text.speed : text.pace,
                      value:
                        paused || !track ? "--" : formatRate(currentSpeed(track, now)),
                      unit: rateUnit,
                    },
                    {
                      label: usesSpeed(active.kind) ? text.avgSpeed : text.avgPace,
                      value: formatRate(avgSpeed),
                      unit: rateUnit,
                    },
                  ].map((metric, index) => (
                    <View
                      key={metric.label}
                      className={
                        index === 0 ?
                          "flex-1 items-center"
                        : "flex-1 items-center border-l border-neutral-900"
                      }
                    >
                      <Text
                        className="text-2xl font-bold text-white"
                        style={{ fontVariant: ["tabular-nums"] }}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {metric.value}
                      </Text>
                      <Text className="mt-0.5 text-[11px] uppercase tracking-wider text-neutral-500">
                        {metric.label}
                        {metric.unit ? ` ${metric.unit}` : ""}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Progresso até a próxima parcial */}
                <View className="mt-6">
                  <View className="mb-2 flex-row items-baseline justify-between">
                    <Text className="text-sm text-neutral-400">
                      {text.toNextSplit(
                        formatRemaining(splitMeters - (gpsDistance % splitMeters)),
                        text.split((track?.splits.length ?? 0) + 1, splitName),
                      )}
                    </Text>
                    {lastSplit !== null && (
                      <Text
                        className="text-sm text-neutral-500"
                        style={{ fontVariant: ["tabular-nums"] }}
                      >
                        {text.lastSplit}{" "}
                        <Text className="font-semibold text-white">
                          {usesSpeed(active.kind) ?
                            `${formatRate(splitMeters / (lastSplit / 1000))} ${rateUnit}`
                          : formatClock(lastSplit)}
                        </Text>
                      </Text>
                    )}
                  </View>
                  <View className="h-1.5 overflow-hidden rounded-full bg-neutral-900">
                    <View
                      className={paused ? "h-full bg-amber-400" : "h-full bg-green-500"}
                      style={{
                        width: `${((gpsDistance % splitMeters) / splitMeters) * 100}%`,
                      }}
                    />
                  </View>
                </View>

                <View className="mt-4">
                  <RouteTrace path={track?.path ?? []} paused={paused} />
                </View>

                {splitsList(5)}
              </>
            )}
          </ScrollView>

          {/* Controles redondos: pausa sozinha; pausado mostra finalizar e retomar */}
          <View className="flex-row items-center justify-center gap-8 pt-4">
            {paused ?
              <>
                <RoundControl
                  icon="stop"
                  label={text.finish}
                  color="#262626"
                  iconColor="#f87171"
                  onPress={finish}
                />
                <RoundControl
                  icon="play"
                  label={text.resume}
                  color="#22c55e"
                  iconColor="#fff"
                  big
                  onPress={togglePause}
                />
              </>
            : <RoundControl
                icon="pause"
                label={text.pause}
                color="#fbbf24"
                iconColor="#0a0a0a"
                big
                onPress={togglePause}
              />
            }
          </View>
        </>
      )}

      {phase === "finishing" && active && (
        <>
          <ScrollView
            className="flex-1"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text className="mt-8 text-3xl font-bold text-white">
              {text.finishTitle}
            </Text>
            <View className="mt-6 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
              <Text className="text-sm text-neutral-500">
                {text.kinds[active.kind]} · {text.total}
              </Text>
              <Text
                className="mt-1 text-4xl font-bold text-white"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {formatClock(elapsed)}
              </Text>
              {active.gps && gpsDistance >= MIN_SAVED_DISTANCE_M && (
                <Text className="mt-1 text-sm text-neutral-400">
                  {usesSpeed(active.kind) ? text.avgSpeed : text.avgPace}{" "}
                  {formatRate(avgSpeed)} {rateUnit}
                </Text>
              )}
              <View className="mt-5 flex-row items-center justify-between">
                <Text className="mr-3 flex-1 text-base text-neutral-300">
                  {text.distance}
                </Text>
                <View className="w-36 flex-row items-center rounded-xl border border-neutral-800 bg-[#0A0A0A] px-3">
                  <TextInput
                    value={distance}
                    onChangeText={(v) => setDistance(cleanDecimal(v))}
                    keyboardType="decimal-pad"
                    placeholder="–"
                    placeholderTextColor="#52525b"
                    accessibilityLabel={`${text.distance} (${unit})`}
                    className="flex-1 py-3 text-right text-base font-semibold text-white"
                    style={{ minWidth: 0 }}
                    maxLength={6}
                  />
                  <Text className="ml-2 text-sm font-semibold text-neutral-500">
                    {unit}
                  </Text>
                </View>
              </View>
              {active.gps && gpsDistance >= MIN_SAVED_DISTANCE_M && (
                <Text className="mt-2 text-xs text-neutral-500">{text.fromGps}</Text>
              )}
              {active.gps && (track?.path?.length ?? 0) > 0 && (
                <View className="mt-5">
                  <RouteTrace path={track?.path ?? []} height={180} />
                </View>
              )}
              {active.gps && splitsList()}
            </View>
            {seconds < 60 && (
              <Text className="mt-3 text-sm text-red-400">{text.tooShort}</Text>
            )}
            {!distanceValid && (
              <Text className="mt-3 text-sm text-red-400">{text.invalid}</Text>
            )}
            {saveFailed && (
              <Text className="mt-3 text-sm text-red-400">
                {t.progress.bodyWeight.saveFailed}
              </Text>
            )}
          </ScrollView>

          {/* Antes de salvar: depois disso o trajeto é apagado do aparelho */}
          <Pressable
            onPress={() => setShareVisible(true)}
            accessibilityRole="button"
            className="mt-3 flex-row items-center justify-center rounded-2xl border border-green-500 bg-green-500/10 py-4 active:opacity-70"
          >
            <Ionicons name="share-outline" size={20} color="#22c55e" />
            <Text className="ml-2 text-base font-bold text-green-500">
              {text.share}
            </Text>
          </Pressable>
          <Pressable
            onPress={save}
            disabled={!canSave}
            className={
              canSave ?
                "mt-3 items-center rounded-2xl bg-green-500 py-5 active:opacity-80"
              : "mt-3 items-center rounded-2xl bg-neutral-800 py-5"
            }
          >
            <Text
              className={
                canSave ?
                  "text-lg font-bold text-white"
                : "text-lg font-bold text-neutral-500"
              }
            >
              {saving ? t.common.saving : t.common.save}
            </Text>
          </Pressable>
          <View className="mt-3 flex-row gap-3">
            <Pressable
              onPress={keepGoing}
              disabled={saving}
              className="flex-1 items-center rounded-2xl bg-neutral-800 py-4 active:opacity-80"
            >
              <Text className="text-base font-bold text-white">{text.keepGoing}</Text>
            </Pressable>
            <Pressable
              onPress={() => setDiscardVisible(true)}
              disabled={saving}
              className="flex-1 items-center rounded-2xl bg-neutral-800 py-4 active:opacity-80"
            >
              <Text className="text-base font-bold text-red-400">{text.discard}</Text>
            </Pressable>
          </View>
        </>
      )}

      {active && (
        <ShareSheet
          visible={shareVisible}
          onClose={() => setShareVisible(false)}
          shareLabel={text.share}
          renderCard={(width, background) => (
            <CardioShareCard
              kindLabel={text.kinds[active.kind]}
              dateLabel={formatCardDate(new Date(active.startedAt).toISOString())}
              duration={formatClock(elapsed)}
              durationLabel={text.total}
              distance={
                distance !== "" && distanceValid && distanceNumber > 0 ?
                  { value: distance, unit }
                : null
              }
              rate={
                distance !== "" && distanceValid && distanceNumber > 0 ?
                  {
                    value: `${formatRate(
                      displayToMeters(distanceNumber, unitSystem) / (elapsed / 1000),
                    )} ${rateUnit}`,
                    label: usesSpeed(active.kind) ? text.avgSpeed : text.avgPace,
                  }
                : null
              }
              path={active.gps ? (track?.path ?? []) : []}
              width={width}
              background={background}
            />
          )}
        />
      )}

      <ConfirmDialog
        visible={discardVisible}
        title={text.discardTitle}
        message={text.discardMessage}
        confirmLabel={text.discard}
        cancelLabel={t.common.cancel}
        destructive
        onConfirm={close}
        onCancel={() => setDiscardVisible(false)}
      />
    </View>
  );
}
