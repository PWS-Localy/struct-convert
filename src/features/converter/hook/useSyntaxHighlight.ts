
import { useEffect, useState } from "react";
import { createHighlighter, type Highlighter } from "shiki";

type SupportedLanguage = "go" | "json";

let highlighterPromise: Promise<Highlighter> | null = null;

async function getHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ["night-owl"],
      langs: ["go", "json"],
    });
  }

  return highlighterPromise;
}

export function useSyntaxHighlight(
  code: string,
  language: SupportedLanguage,
) {
  const [html, setHtml] = useState("");
  const [isHighlighting, setIsHighlighting] = useState(false);
  const [highlightError, setHighlightError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    if (!code) {
      setHtml("");
      setIsHighlighting(false);
      setHighlightError(false);
      return;
    }

    const highlight = async () => {
      setIsHighlighting(true);

      try {
        const highlighter = await getHighlighter();

        const result = highlighter.codeToHtml(code, {
          lang: language,
          theme: "night-owl",
        });

        if (!cancelled) {
          setHtml(result);
          setHighlightError(false);
        }
      } catch (error) {
        console.error("Syntax highlighting error:", error);

        if (!cancelled) {
          setHtml("");
          setHighlightError(true);
        }
      } finally {
        if (!cancelled) {
          setIsHighlighting(false);
        }
      }
    };

    highlight();

    return () => {
      cancelled = true;
    };
  }, [code, language]);

  return { html, isHighlighting, highlightError };
}
