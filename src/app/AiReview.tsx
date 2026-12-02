import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useCallback, useEffect, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import ReportAiButton from "@/components/coach/ReportAiButton";
import { useI18n } from "@/i18n";
import Markdown from "@/components/aiReview/Markdown";
import PhotoPickerModal from "@/components/aiReview/PhotoPickerModal";
import StructuredReview from "@/components/aiReview/StructuredReview";
import {
  AiMessage,
  AiReview,
  AiReviewError,
  askAiReview,
  CHAT_LIMITS,
  ChatModel,
  copyClaudeReport,
  deleteAiReview,
  fetchAiMessages,
  fetchAiReviews,
  fetchChatUsage,
  aiReviewEnabled,
  generateAiReview,
  shareClaudeReport,
} from "@/lib/aiReview";
import { formatCardDate, formatSessionDate } from "@/utils/formatSessionDate";

// Data com hora ("Fri, 2 Oct, 14:05"), para quando a próxima análise libera
const formatDateTime = (iso: string) => {
  const date = new Date(iso);
  return `${formatCardDate(iso)}, ${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
};

const CHAT_MODELS: ChatModel[] = ["opus", "sonnet", "haiku"];

// Conversa sobre uma análise: perguntas com o modelo escolhido, salvas no histórico
function ReviewChat({ reviewId }: { reviewId: string }) {
  const { t, language } = useI18n();
  // null = carregando; false = falhou
  const [messages, setMessages] = useState<AiMessage[] | null | false>(null);
  const [used, setUsed] = useState<Record<ChatModel, number> | null>(null);
  const [model, setModel] = useState<ChatModel>("sonnet");
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState<string | null>(null);
  const [error, setError] = useState<AiReviewError | null>(null);

  useEffect(() => {
    fetchAiMessages(reviewId).then((data) => setMessages(data ?? false));
    fetchChatUsage().then(setUsed);
  }, [reviewId]);

  const left = (key: ChatModel) =>
    Math.max(0, CHAT_LIMITS[key] - (used?.[key] ?? 0));
  const canSend =
    !!question.trim() && !asking && messages !== null && left(model) > 0;

  const send = async () => {
    const text = question.trim();
    setError(null);
    setAsking(text);
    setQuestion("");
    const result = await askAiReview(reviewId, text, model, language);
    setAsking(null);
    if ("messages" in result) {
      setMessages((current) => [...(current || []), ...result.messages]);
      setUsed(
        (current) => current && { ...current, [model]: current[model] + 1 },
      );
    } else {
      // Devolve o texto para tentar de novo
      setQuestion(text);
      setError(result.error);
      if (result.error === "chat_limit") {
        setUsed(
          (current) => current && { ...current, [model]: CHAT_LIMITS[model] },
        );
      }
    }
  };

  const errorText =
    error === "rate_limited" ? t.aiReview.errors.failed
    : error ? t.aiReview.errors[error]
    : null;

  return (
    <View className="mt-5 border-t border-neutral-800 pt-4">
      <Text className="text-base font-bold text-white">
        {t.aiReview.chat.title}
      </Text>

      {messages === null ?
        <ActivityIndicator className="mt-4" size="small" color="#22c55e" />
      : messages === false ?
        <Text className="mt-3 text-sm text-red-400">
          {t.aiReview.chat.loadFailed}
        </Text>
      : messages.map((message) =>
          message.role === "user" ?
            <View
              key={message.id}
              className="mt-4 max-w-[85%] self-end rounded-2xl border border-green-600/40 bg-green-600/15 px-4 py-3"
            >
              <Text className="text-base text-white">{message.content}</Text>
            </View>
          : <View key={message.id} className="mt-2">
              <Markdown content={message.content} />
              <ReportAiButton kind="chat" content={message.content} />
            </View>,
        )
      }

      {asking && (
        <>
          <View className="mt-4 max-w-[85%] self-end rounded-2xl border border-green-600/40 bg-green-600/15 px-4 py-3">
            <Text className="text-base text-white">{asking}</Text>
          </View>
          <View className="mt-4 flex-row items-center gap-2">
            <ActivityIndicator size="small" color="#22c55e" />
            <Text className="text-sm text-neutral-400">
              {t.aiReview.chat.thinking}
            </Text>
          </View>
        </>
      )}

      <View className="mt-5 flex-row gap-2">
        {CHAT_MODELS.map((key) => {
          const active = key === model;
          return (
            <Pressable
              key={key}
              onPress={() => setModel(key)}
              disabled={!!asking}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              className={`flex-1 items-center rounded-2xl border px-2 py-2.5 active:opacity-70 ${active ? "border-green-500 bg-green-500/10" : "border-neutral-800 bg-neutral-900"}`}
            >
              <Text
                className={`text-sm font-semibold ${active ? "text-green-500" : "text-white"}`}
              >
                {t.aiReview.chat.models[key]}
              </Text>
              <Text className="mt-0.5 text-[11px] text-neutral-500">
                {used ? t.aiReview.chat.left(left(key), CHAT_LIMITS[key]) : " "}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View className="mt-3 flex-row items-end gap-2">
        <TextInput
          value={question}
          onChangeText={setQuestion}
          placeholder={t.aiReview.chat.placeholder}
          placeholderTextColor="#A1A1AA"
          multiline
          maxLength={2000}
          editable={!asking}
          className="max-h-32 flex-1 rounded-2xl border border-neutral-800 bg-neutral-900 px-4 py-3 text-base text-white"
        />
        <Pressable
          onPress={send}
          disabled={!canSend}
          accessibilityRole="button"
          accessibilityLabel={t.aiReview.chat.send}
          className={`h-12 w-12 items-center justify-center rounded-full ${canSend ? "bg-green-600 active:opacity-80" : "bg-neutral-800"}`}
        >
          <Ionicons
            name="arrow-up"
            size={20}
            color={canSend ? "white" : "#737373"}
          />
        </Pressable>
      </View>

      {errorText && (
        <View className="mt-3 rounded-2xl border border-red-600/40 bg-red-600/10 px-4 py-3">
          <Text className="text-sm text-white">{errorText}</Text>
        </View>
      )}
    </View>
  );
}

// Mesmos períodos aceitos pela função ai-review (0 = histórico inteiro)
const PERIODS = [7, 30, 60, 90, 0];

export default function AiReviewScreen() {
  const { t, language } = useI18n();
  const [reviews, setReviews] = useState<AiReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [days, setDays] = useState(30);
  const [includePhotos, setIncludePhotos] = useState(false);
  // Última seleção do seletor (null = nunca abriu)
  const [photoIds, setPhotoIds] = useState<string[] | null>(null);
  // Ação esperando a escolha das fotos
  const [picking, setPicking] = useState<"share" | "generate" | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<{
    kind: AiReviewError;
    retryAt?: string;
  } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  // Análise no app só para contas liberadas no servidor; as outras veem só o relatório
  const [inAppEnabled, setInAppEnabled] = useState(false);
  // Caminho grátis (plano do próprio usuário): ocupado e mensagem de resultado
  const [reporting, setReporting] = useState<"share" | "copy" | null>(null);
  const [reportMessage, setReportMessage] = useState<{
    text: string;
    ok: boolean;
  } | null>(null);

  const loadReviews = async () => {
    const data = await fetchAiReviews();
    setLoadFailed(data === null);
    if (data) {
      setReviews(data);
      // Abre a mais recente na primeira carga
      setOpenId((current) => current ?? data[0]?.id ?? null);
    }
    setLoading(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadReviews();
    }, []),
  );

  useEffect(() => {
    aiReviewEnabled().then(setInAppEnabled);
  }, []);

  const generate = async (photos: string[]) => {
    setError(null);
    setGenerating(true);
    const result = await generateAiReview(language, photos, days);
    setGenerating(false);
    if ("review" in result) {
      setReviews((current) => [result.review, ...current]);
      setOpenId(result.review.id);
    } else {
      setError({ kind: result.error, retryAt: result.retryAt });
    }
  };

  const runReport = async (kind: "share" | "copy", photos: string[] = []) => {
    setReportMessage(null);
    setReporting(kind);
    try {
      const result =
        kind === "share" ?
          await shareClaudeReport(language, t.aiReview.report, photos, days)
        : await copyClaudeReport(language, t.aiReview.report, days);
      if (result === "no_data") {
        setReportMessage({ text: t.aiReview.errors.no_data, ok: false });
      } else if (result === "copied") {
        setReportMessage({ text: t.aiReview.copied, ok: true });
      }
    } catch (error) {
      console.log("Erro ao criar relatório para o Claude:", error);
      setReportMessage({ text: t.aiReview.reportFailed, ok: false });
    }
    setReporting(null);
  };

  // Com as fotos ligadas, escolhe quais antes de enviar
  const start = (kind: "share" | "generate") => {
    if (includePhotos) setPicking(kind);
    else if (kind === "share") runReport("share");
    else generate([]);
  };

  const confirmPhotos = (ids: string[]) => {
    const kind = picking;
    setPhotoIds(ids);
    setPicking(null);
    if (kind === "share") runReport("share", ids);
    else if (kind === "generate") generate(ids);
  };

  const confirmDelete = (id: string) =>
    Alert.alert(t.aiReview.deleteTitle, t.aiReview.deleteText, [
      { text: t.common.cancel, style: "cancel" },
      {
        text: t.common.delete,
        style: "destructive",
        onPress: async () => {
          if (await deleteAiReview(id)) {
            setReviews((current) =>
              current.filter((review) => review.id !== id),
            );
          } else {
            Alert.alert(t.aiReview.deleteFailed);
          }
        },
      },
    ]);

  const errorText =
    error?.kind === "rate_limited" ?
      t.aiReview.errors.rate_limited(
        error.retryAt ? formatDateTime(error.retryAt) : "",
      )
    : error ? t.aiReview.errors[error.kind]
    : null;

  return (
    <View className="flex-1 bg-[#0A0A0A] pt-16">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pb-10"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          onPress={() => router.back()}
          className="mb-6 h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
        >
          <Text className="text-lg font-bold text-white">‹</Text>
        </Pressable>

        <Text className="text-3xl font-bold text-white">
          {t.aiReview.title}
        </Text>
        <Text className="mt-2 text-base text-neutral-400">
          {t.aiReview.subtitle}
        </Text>

        {/* Período: vale para o relatório e para a análise no app */}
        <View className="mt-6 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <Text className="text-base font-semibold text-white">
            {t.aiReview.periodTitle}
          </Text>
          <View className="mt-3 flex-row gap-2">
            {PERIODS.map((option) => {
              const on = option === days;
              return (
                <Pressable
                  key={option}
                  onPress={() => setDays(option)}
                  disabled={generating || reporting !== null}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  className={`h-11 flex-1 items-center justify-center rounded-2xl border ${on ? "border-green-500 bg-green-500/10" : "border-neutral-800 active:opacity-70"}`}
                >
                  <Text
                    className={`text-sm font-semibold ${on ? "text-green-500" : "text-white"}`}
                  >
                    {t.aiReview.periodDays(option)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Consentimento das fotos: vale para o relatório e para a análise no app */}
        <View className="mt-4 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <View className="flex-row items-center">
            <View className="flex-1 pr-4">
              <Text className="text-base font-semibold text-white">
                {t.aiReview.photosTitle}
              </Text>
              <Text className="mt-1 text-xs leading-5 text-neutral-400">
                {t.aiReview.photosHint}
              </Text>
            </View>
            <Switch
              value={includePhotos}
              disabled={generating || reporting !== null}
              onValueChange={setIncludePhotos}
              trackColor={{ false: "#404040", true: "#16a34a" }}
            />
          </View>
        </View>

        {/* Análise no app (Edge Function, paga pelo app): opção premium no futuro */}
        {inAppEnabled && (
          <View className="mt-4 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
            <Text className="text-lg font-bold text-white">
              {t.aiReview.inAppTitle}
            </Text>
            <Text className="mt-1 text-sm leading-5 text-neutral-400">
              {t.aiReview.inAppText}
            </Text>

            <Pressable
              onPress={() => start("generate")}
              disabled={generating}
              className={`mt-5 h-14 flex-row items-center justify-center gap-2 rounded-2xl border border-neutral-700 ${generating ? "bg-neutral-800" : "bg-neutral-900 active:opacity-80"}`}
            >
              {generating ?
                <ActivityIndicator size="small" color="#22c55e" />
              : <Ionicons name="sparkles" size={18} color="white" />}
              <Text className="text-base font-bold text-white">
                {generating ? t.aiReview.generating : t.aiReview.generate}
              </Text>
            </Pressable>
            <Text className="mt-3 text-center text-xs text-neutral-500">
              {generating ? t.aiReview.generatingHint : t.aiReview.limitHint}
            </Text>

            {errorText && (
              <View className="mt-4 rounded-2xl border border-red-600/40 bg-red-600/10 px-4 py-3">
                <Text className="text-sm text-white">{errorText}</Text>
              </View>
            )}
          </View>
        )}

        {/* Sem acesso e sem análises antigas: não mostra histórico vazio */}
        {(inAppEnabled || reviews.length > 0) && (
          <Text className="mb-3 mt-8 text-xl font-bold text-white">
            {t.aiReview.history}
          </Text>
        )}

        {loading ?
          <View className="items-center py-10">
            <ActivityIndicator size="small" color="#22c55e" />
          </View>
        : loadFailed && reviews.length === 0 ?
          <Pressable
            onPress={() => {
              setLoading(true);
              loadReviews();
            }}
            className="rounded-3xl border border-red-600/40 bg-red-600/10 p-5 active:opacity-80"
          >
            <Text className="text-lg font-bold text-white">
              {t.aiReview.loadFailed}
            </Text>
            <Text className="mt-1 text-sm text-neutral-400">
              {t.common.loadFailedTap}
            </Text>
          </Pressable>
        : reviews.length === 0 ?
          inAppEnabled && (
            <Text className="text-sm text-neutral-500">
              {t.aiReview.historyEmpty}
            </Text>
          )
        : reviews.map((review, index) => {
            const open = review.id === openId;
            return (
              <View
                key={review.id}
                className="mb-3 rounded-3xl border border-neutral-800 bg-[#151515]"
              >
                <Pressable
                  onPress={() => setOpenId(open ? null : review.id)}
                  className="flex-row items-center px-5 py-4 active:opacity-80"
                >
                  <View className="flex-1">
                    <Text className="text-base font-semibold text-white">
                      {formatSessionDate(review.createdAt)}
                    </Text>
                    <Text className="mt-0.5 text-xs text-neutral-500">
                      {t.aiReview.lastDays(review.periodDays)}
                      {review.includedPhotos && ` · ${t.aiReview.withPhotos}`}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => confirmDelete(review.id)}
                    hitSlop={10}
                    className="mr-3 h-9 w-9 items-center justify-center rounded-full active:bg-neutral-800"
                  >
                    <Ionicons name="trash-outline" size={18} color="#a3a3a3" />
                  </Pressable>
                  <Ionicons
                    name={open ? "chevron-up" : "chevron-down"}
                    size={18}
                    color="#a3a3a3"
                  />
                </Pressable>
                {open && (
                  <View className="border-t border-neutral-800 px-5 pb-5 pt-1">
                    {review.structured ?
                      <StructuredReview
                        review={review.structured}
                        previousScore={reviews[index + 1]?.structured?.score}
                      />
                    : <Markdown content={review.content} />}
                    <Text className="mt-4 text-xs text-neutral-500">
                      {t.aiReview.disclaimer}
                    </Text>
                    <View className="mt-2">
                      <ReportAiButton
                        kind="review"
                        content={
                          review.structured ?
                            JSON.stringify(review.structured)
                          : review.content
                        }
                      />
                    </View>
                    <ReviewChat reviewId={review.id} />
                  </View>
                )}
              </View>
            );
          })
        }
        {/* Padrão e grátis: o usuário manda o relatório ao Claude pelo próprio plano */}
        <View className="mt-8 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <Text className="text-lg font-bold text-white">
            {t.aiReview.ownPlanTitle}
          </Text>
          <Text className="mt-1 text-sm leading-5 text-neutral-400">
            {t.aiReview.ownPlanText}
          </Text>
          <Pressable
            onPress={() => start("share")}
            disabled={reporting !== null}
            className={`mt-5 h-14 flex-row items-center justify-center gap-2 rounded-2xl ${reporting ? "bg-neutral-800" : "bg-green-600 active:opacity-80"}`}
          >
            {reporting === "share" ?
              <ActivityIndicator size="small" color="#22c55e" />
            : <Ionicons name="share-outline" size={18} color="white" />}
            <Text className="text-base font-bold text-white">
              {reporting === "share" ?
                t.aiReview.preparing
              : t.aiReview.shareReport}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => runReport("copy")}
            disabled={reporting !== null}
            className="mt-2 h-11 flex-row items-center justify-center gap-2 rounded-2xl active:bg-neutral-800"
          >
            {reporting === "copy" ?
              <ActivityIndicator size="small" color="#a3a3a3" />
            : <Ionicons name="copy-outline" size={16} color="#a3a3a3" />}
            <Text className="text-sm font-semibold text-neutral-300">
              {t.aiReview.copyReport}
            </Text>
          </Pressable>
          {reportMessage && (
            <View
              className={`mt-3 rounded-2xl border px-4 py-3 ${reportMessage.ok ? "border-green-600/40 bg-green-600/10" : "border-red-600/40 bg-red-600/10"}`}
            >
              <Text className="text-sm text-white">{reportMessage.text}</Text>
            </View>
          )}
        </View>
      </ScrollView>
      {picking && (
        <PhotoPickerModal
          visible
          initial={photoIds}
          onConfirm={confirmPhotos}
          onClose={() => setPicking(null)}
        />
      )}
    </View>
  );
}
