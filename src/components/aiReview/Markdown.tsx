import { Text, View } from "react-native";
import { MdSpan, parseMarkdown } from "@/utils/markdown";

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
export default function Markdown({ content }: { content: string }) {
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
