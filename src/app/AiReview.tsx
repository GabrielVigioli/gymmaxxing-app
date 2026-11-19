import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useI18n } from "@/i18n";
import {
  AiReview,
  AiReviewError,
  copyClaudeReport,
  deleteAiReview,
  fetchAiReviews,
  generateAiReview,
  shareClaudeReport,
} from "@/lib/aiReview";
import { MdSpan, parseMarkdown } from "@/utils/markdown";
import { formatCardDate, formatSessionDate } from "@/utils/formatSessionDate";

// Data com hora ("Fri, 2 Oct, 14:05"), para quando a próxima análise libera
const formatDateTime = (iso: string) => {
  const date = new Date(iso);
  return `${formatCardDate(iso)}, ${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
};

function Spans({ spans }: { spans: MdSpan[] }) {
  return spans.map((span, index) =>
    span.bold ?
      <Text key={index} className="font-bold text-white">
        {span.text}
      </Text>
    : span.text,
  );
}

// Renderiza o markdown simples que a função pede ao modelo
function Markdown({ content }: { content: string }) {
  return (
    <View>
      {parseMarkdown(content).map((block, index) => {
        if (block.type === "heading") {
          return (
            <Text
              key={index}
              className={`mb-2 mt-5 font-bold text-white ${block.level <= 2 ? "text-xl" : "text-lg"}`}
            >
              <Spans spans={block.spans} />
            </Text>
          );
        }
        if (block.type === "paragraph") {
          return (
            <Text key={index} className="mb-3 text-base leading-6 text-neutral-300">
              <Spans spans={block.spans} />
            </Text>
          );
        }
        return (
          <View
            key={index}
            className="mb-2 flex-row pr-2"
            style={{ paddingLeft: block.indent * 16 }}
          >
            <Text className="w-6 text-base leading-6 text-green-500">
              {block.type === "numbered" ? `${block.number}.` : "•"}
            </Text>
            <Text className="flex-1 text-base leading-6 text-neutral-300">
              <Spans spans={block.spans} />
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export default function AiReviewScreen() {
  const { t, language } = useI18n();
  const [reviews, setReviews] = useState<AiReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [includePhotos, setIncludePhotos] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<{ kind: AiReviewError; retryAt?: string } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  // Caminho grátis (plano do próprio usuário): ocupado e mensagem de resultado
  const [reporting, setReporting] = useState<"share" | "copy" | null>(null);
  const [reportMessage, setReportMessage] = useState<{ text: string; ok: boolean } | null>(
    null,
  );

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

  const generate = async () => {
    setError(null);
    setGenerating(true);
    const result = await generateAiReview(language, includePhotos);
    setGenerating(false);
    if ("review" in result) {
      setReviews((current) => [result.review, ...current]);
      setOpenId(result.review.id);
    } else {
      setError({ kind: result.error, retryAt: result.retryAt });
    }
  };

  const runReport = async (kind: "share" | "copy") => {
    setReportMessage(null);
    setReporting(kind);
    try {
      const result =
        kind === "share" ?
          await shareClaudeReport(language, t.aiReview.report, includePhotos)
        : await copyClaudeReport(language, t.aiReview.report);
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

  const confirmDelete = (id: string) =>
    Alert.alert(t.aiReview.deleteTitle, t.aiReview.deleteText, [
      { text: t.common.cancel, style: "cancel" },
      {
        text: t.common.delete,
        style: "destructive",
        onPress: async () => {
          if (await deleteAiReview(id)) {
            setReviews((current) => current.filter((review) => review.id !== id));
          } else {
            Alert.alert(t.aiReview.deleteFailed);
          }
        },
      },
    ]);

  const errorText =
    error?.kind === "rate_limited" ?
      t.aiReview.errors.rate_limited(error.retryAt ? formatDateTime(error.retryAt) : "")
    : error ? t.aiReview.errors[error.kind]
    : null;

  return (
    <View className="flex-1 bg-[#0A0A0A] pt-16">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pb-10"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => router.back()}
          className="mb-6 h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
        >
          <Text className="text-lg font-bold text-white">‹</Text>
        </Pressable>

        <Text className="text-3xl font-bold text-white">{t.aiReview.title}</Text>
        <Text className="mt-2 text-base text-neutral-400">{t.aiReview.subtitle}</Text>

        {/* Consentimento das fotos: vale para o relatório e para a análise no app */}
        <View className="mt-6 flex-row items-center rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <View className="flex-1 pr-4">
            <Text className="text-base font-semibold text-white">{t.aiReview.photosTitle}</Text>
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

        {/* Padrão e grátis: o usuário manda o relatório ao Claude pelo próprio plano */}
        <View className="mt-4 rounded-3xl border border-green-600/40 bg-[#151515] p-5">
          <Text className="text-lg font-bold text-white">{t.aiReview.ownPlanTitle}</Text>
          <Text className="mt-1 text-sm leading-5 text-neutral-400">
            {t.aiReview.ownPlanText}
          </Text>
          <Pressable
            onPress={() => runReport("share")}
            disabled={reporting !== null}
            className={`mt-5 h-14 flex-row items-center justify-center gap-2 rounded-2xl ${reporting ? "bg-neutral-800" : "bg-green-600 active:opacity-80"}`}
          >
            {reporting === "share" ?
              <ActivityIndicator size="small" color="#22c55e" />
            : <Ionicons name="share-outline" size={18} color="white" />}
            <Text className="text-base font-bold text-white">
              {reporting === "share" ? t.aiReview.preparing : t.aiReview.shareReport}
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
            <Text className="text-sm font-semibold text-neutral-300">{t.aiReview.copyReport}</Text>
          </Pressable>
          {reportMessage && (
            <View
              className={`mt-3 rounded-2xl border px-4 py-3 ${reportMessage.ok ? "border-green-600/40 bg-green-600/10" : "border-red-600/40 bg-red-600/10"}`}
            >
              <Text className="text-sm text-white">{reportMessage.text}</Text>
            </View>
          )}
        </View>

        {/* Análise no app (Edge Function, paga pelo app): opção premium no futuro */}
        <View className="mt-4 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <Text className="text-lg font-bold text-white">{t.aiReview.inAppTitle}</Text>
          <Text className="mt-1 text-sm leading-5 text-neutral-400">{t.aiReview.inAppText}</Text>

          <Pressable
            onPress={generate}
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

        <Text className="mb-3 mt-8 text-xl font-bold text-white">{t.aiReview.history}</Text>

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
            <Text className="text-lg font-bold text-white">{t.aiReview.loadFailed}</Text>
            <Text className="mt-1 text-sm text-neutral-400">{t.common.loadFailedTap}</Text>
          </Pressable>
        : reviews.length === 0 ?
          <Text className="text-sm text-neutral-500">{t.aiReview.historyEmpty}</Text>
        : reviews.map((review) => {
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
                    {review.includedPhotos && (
                      <Text className="mt-0.5 text-xs text-neutral-500">
                        {t.aiReview.withPhotos}
                      </Text>
                    )}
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
                    <Markdown content={review.content} />
                    <Text className="mt-4 text-xs text-neutral-500">
                      {t.aiReview.disclaimer}
                    </Text>
                  </View>
                )}
              </View>
            );
          })
        }
      </ScrollView>
    </View>
  );
}
