
import { useCallback, useState } from "react";

import {
  convertJsonToGo,
  type ConverterOptions,
  type ConverterResult,
} from "../engine/pipeline";

export function useConverter(initialOptions: ConverterOptions = {}) {
  const [input, setInput] = useState("");
  const [options, setOptions] = useState<ConverterOptions>(initialOptions);

  const [result, setResult] = useState<ConverterResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const convert = useCallback(() => {
    setIsLoading(true);

    try {
      const conversionResult = convertJsonToGo(
        { input },
        options,
      );

      setResult(conversionResult);
      return conversionResult;
    } finally {
      setIsLoading(false);
    }
  }, [input, options]);

  const reset = useCallback(() => {
    setInput("");
    setResult(null);
  }, []);

  const updateOptions = useCallback(
    (newOptions: Partial<ConverterOptions>) => {
      setOptions((current) => ({
        ...current,
        ...newOptions,
      }));
    },
    [],
  );

  return {
    input,
    setInput,

    options,
    setOptions,
    updateOptions,

    result,
    isLoading,

    code: result?.success ? result.data.code : "",
    schema: result?.success ? result.data.schema : null,
    warnings: result?.success ? result.data.warnings : [],
    error: result && !result.success ? result.error : null,

    convert,
    reset,
  };
}
