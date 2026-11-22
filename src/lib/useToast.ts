"use client";

import { useCallback } from "react";
import toast from "react-hot-toast";

/**
 * Drop-in replacement for `const [error, setError] = useState("")`.
 * Calling setError("message") shows an error toast; empty values are ignored.
 */
export function useToastError(): [string, (message: string) => void] {
  const setError = useCallback((message: string) => {
    if (message) toast.error(message);
  }, []);
  return ["", setError];
}

/**
 * Drop-in replacement for `const [success, setSuccess] = useState(false)`.
 * Calling setSuccess(true) shows a success toast with the given message.
 */
export function useToastSuccess(
  message: string
): [boolean, (value: boolean) => void] {
  const setSuccess = useCallback(
    (value: boolean) => {
      if (value) toast.success(message);
    },
    [message]
  );
  return [false, setSuccess];
}

