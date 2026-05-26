import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Mail, AlertCircle, Loader2, CheckCircle2, ArrowLeft } from "lucide-react";
import { supabase } from "../lib/supabase";

const COOLDOWN_STORAGE_KEY = "forgot-password-cooldown-until";
const DEFAULT_RETRY_AFTER_MS = 60_000;

type AuthErrorLike = {
  message?: string;
  status?: number;
};

const readStoredCooldownUntil = () => {
  if (typeof window === "undefined") {
    return 0;
  }

  const storedValue = Number(window.localStorage.getItem(COOLDOWN_STORAGE_KEY));

  if (!Number.isFinite(storedValue) || storedValue <= Date.now()) {
    window.localStorage.removeItem(COOLDOWN_STORAGE_KEY);
    return 0;
  }

  return storedValue;
};

const getRetryAfterMs = (message: string) => {
  const minuteMatch = message.match(/(\d+)\s*minutes?/i);
  if (minuteMatch) {
    return Number(minuteMatch[1]) * 60_000;
  }

  const secondMatch = message.match(/(\d+)\s*seconds?/i);
  if (secondMatch) {
    return Number(secondMatch[1]) * 1_000;
  }

  return DEFAULT_RETRY_AFTER_MS;
};

const ForgotPasswordPage: React.FC = () => {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState(() => readStoredCooldownUntil());
  const [now, setNow] = useState(() => Date.now());

  const cooldownSeconds = Math.max(0, Math.ceil((cooldownUntil - now) / 1_000));
  const isCooldownActive = cooldownSeconds > 0;

  const formatCooldown = (seconds: number) => {
    if (seconds >= 60) {
      const minutes = Math.floor(seconds / 60);
      const remainingSeconds = seconds % 60;

      if (remainingSeconds === 0) {
        return t("auth.forgotPassword.cooldown.minutes", {
          minutes,
          defaultValue: "약 {{minutes}}분",
        });
      }

      return t("auth.forgotPassword.cooldown.minutesAndSeconds", {
        minutes,
        seconds: remainingSeconds,
        defaultValue: "약 {{minutes}}분 {{seconds}}초",
      });
    }

    return t("auth.forgotPassword.cooldown.seconds", {
      seconds,
      defaultValue: "{{seconds}}초",
    });
  };

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    if (!cooldownUntil) {
      window.localStorage.removeItem(COOLDOWN_STORAGE_KEY);
      return;
    }

    window.localStorage.setItem(COOLDOWN_STORAGE_KEY, String(cooldownUntil));
    setNow(Date.now());

    const timerId = window.setInterval(() => {
      const currentTime = Date.now();
      setNow(currentTime);

      if (currentTime >= cooldownUntil) {
        window.localStorage.removeItem(COOLDOWN_STORAGE_KEY);
        setCooldownUntil(0);
      }
    }, 1_000);

    return () => window.clearInterval(timerId);
  }, [cooldownUntil]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isCooldownActive) {
      setError(
        t("auth.forgotPassword.errors.cooldownActive", {
          duration: formatCooldown(cooldownSeconds),
          defaultValue:
            "비밀번호 재설정 요청이 일시적으로 제한되었습니다. {{duration}} 후 다시 시도해 주세요.",
        })
      );
      return;
    }

    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      setError(
        t("auth.forgotPassword.errors.emailRequired", {
          defaultValue: "이메일 주소를 입력해 주세요.",
        })
      );
      return;
    }

    setLoading(true);

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (resetError) {
        throw resetError;
      }

      setEmail(normalizedEmail);
      setCooldownUntil(Date.now() + DEFAULT_RETRY_AFTER_MS);
      setSuccess(true);
    } catch (err: unknown) {
      const authError = (err ?? {}) as AuthErrorLike;
      const errorMessage =
        typeof authError.message === "string" ? authError.message : "";
      const status =
        typeof authError.status === "number" ? authError.status : undefined;

      if (status === 429) {
        const retryAfterMs = getRetryAfterMs(errorMessage);
        const nextCooldownUntil = Date.now() + retryAfterMs;
        const retryAfterSeconds = Math.ceil(retryAfterMs / 1_000);

        setCooldownUntil(nextCooldownUntil);
        setNow(Date.now());
        setError(
          t("auth.forgotPassword.errors.tooManyRequests", {
            duration: formatCooldown(retryAfterSeconds),
            defaultValue:
              "요청이 너무 많습니다. Supabase 보안 제한으로 인해 {{duration}} 후 다시 시도해 주세요.",
          })
        );
        return;
      }

      setError(errorMessage || t("auth.forgotPassword.errors.sendFailed"));
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl shadow-slate-200/60 p-10 border border-slate-100 text-center">
          <div className="flex justify-center mb-6">
            <div className="bg-green-100 p-4 rounded-full text-green-600">
              <CheckCircle2 className="w-12 h-12" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            {t("auth.forgotPassword.success.title")}
          </h2>
          <p className="text-gray-600 mb-4 leading-relaxed">
            <strong>{email}</strong>
            {t("auth.forgotPassword.success.sentSuffix")}
            <br />
            {t("auth.forgotPassword.success.instruction")}
          </p>
          <p className="text-sm text-gray-500 mb-8">
            {t("auth.forgotPassword.success.waitNotice", {
              defaultValue:
                "반복 요청은 일시적으로 차단될 수 있으니 메일이 도착할 때까지 잠시 기다려 주세요.",
            })}
          </p>
          <Link
            to="/login"
            className="block w-full bg-primary hover:bg-primary-dark text-white font-bold py-4 rounded-xl shadow-lg shadow-primary/20 transition-all text-center"
          >
            {t("auth.forgotPassword.success.backToLogin")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl shadow-slate-200/60 p-10 border border-slate-100">
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-primary transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          {t("auth.forgotPassword.backToLogin")}
        </Link>

        <h2 className="text-3xl font-extrabold text-gray-900 mb-2 tracking-tight">
          {t("auth.forgotPassword.title")}
        </h2>
        <p className="text-gray-500 mb-8 leading-relaxed">
          {t("auth.forgotPassword.descriptionLine1")} <br />
          {t("auth.forgotPassword.descriptionLine2")}
        </p>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 text-red-600 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        {isCooldownActive && !error && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-100 rounded-xl text-amber-700 text-sm">
            {t("auth.forgotPassword.cooldown.activeNotice", {
              duration: formatCooldown(cooldownSeconds),
              defaultValue:
                "현재 반복 요청이 제한된 상태입니다. {{duration}} 후 다시 시도해 주세요.",
            })}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5 ml-1">
              {t("auth.forgotPassword.emailLabel")}
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
              <input
                type="email"
                placeholder={t("auth.forgotPassword.emailPlaceholder")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || isCooldownActive}
            className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-4 rounded-xl shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed active:scale-[0.98]"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isCooldownActive ? (
              t("auth.forgotPassword.cooldown.retryButton", {
                duration: formatCooldown(cooldownSeconds),
                defaultValue: "{{duration}} 후 재시도",
              })
            ) : (
              t("auth.forgotPassword.submit")
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
