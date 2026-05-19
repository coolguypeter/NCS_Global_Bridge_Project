import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Lock, ShieldCheck, AlertCircle, Loader2, CheckCircle2, Check } from "lucide-react";
import { supabase } from "../lib/supabase";

const ResetPasswordPage: React.FC = () => {
  const { t } = useTranslation();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // 비밀번호 규칙 검사
  const passwordRules = {
    length: password.length >= 8,
    specialChar: /[!@#$%^&*(),.?":{}|<>]/.test(password),
  };

  useEffect(() => {
    // 세션 확인 (비밀번호 재설정 링크를 통해 들어왔는지)
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setError(t("auth.resetPassword.errors.invalidSession"));
      }
    };
    checkSession();
  }, [t]);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError(t("auth.resetPassword.errors.passwordMismatch"));
      return;
    }

    if (!passwordRules.length || !passwordRules.specialChar) {
      setError(t("auth.resetPassword.errors.passwordRule"));
      return;
    }

    setLoading(true);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: password,
      });

      if (updateError) throw updateError;

      setSuccess(true);
      // 자동 로그아웃 (비밀번호 변경 후 다시 로그인 유도)
      await supabase.auth.signOut();
    } catch (err: any) {
      setError(err.message || t("auth.resetPassword.errors.updateFailed"));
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
          <h2 className="text-2xl font-bold text-gray-900 mb-4">{t("auth.resetPassword.success.title")}</h2>
          <p className="text-gray-600 mb-8 leading-relaxed">
            {t("auth.resetPassword.success.line1")} <br />
            {t("auth.resetPassword.success.line2")}
          </p>
          <Link
            to="/login"
            className="block w-full bg-primary hover:bg-primary-dark text-white font-bold py-4 rounded-xl shadow-lg shadow-primary/20 transition-all text-center"
          >
            {t("auth.resetPassword.success.loginLink")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl shadow-slate-200/60 p-10 border border-slate-100">
        <h2 className="text-3xl font-extrabold text-gray-900 mb-2 tracking-tight">
          {t("auth.resetPassword.title")}
        </h2>
        <p className="text-gray-500 mb-8 leading-relaxed">
          {t("auth.resetPassword.description")}
        </p>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 text-red-600 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleResetPassword} className="space-y-6">
          <div className="space-y-1.5">
            <label className="block text-sm font-bold text-gray-700 mb-1.5 ml-1">
              {t("auth.resetPassword.passwordLabel")}
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
              <input
                type="password"
                placeholder={t("auth.resetPassword.passwordPlaceholder")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                required
              />
            </div>
            {/* 비밀번호 규칙 안내 */}
            <div className="flex flex-col gap-1 mt-2 ml-1">
              <div className={`flex items-center gap-1.5 text-xs ${passwordRules.length ? 'text-green-600 font-bold' : 'text-gray-400'}`}>
                {passwordRules.length ? <Check className="w-3 h-3" /> : <div className="w-3 h-3 border border-gray-300 rounded-full" />}
                {t("auth.resetPassword.passwordRules.length")}
              </div>
              <div className={`flex items-center gap-1.5 text-xs ${passwordRules.specialChar ? 'text-green-600 font-bold' : 'text-gray-400'}`}>
                {passwordRules.specialChar ? <Check className="w-3 h-3" /> : <div className="w-3 h-3 border border-gray-300 rounded-full" />}
                {t("auth.resetPassword.passwordRules.special")}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5 ml-1">
              {t("auth.resetPassword.confirmPasswordLabel")}
            </label>
            <div className="relative">
              <ShieldCheck className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
              <input
                type="password"
                placeholder={t("auth.resetPassword.confirmPasswordPlaceholder")}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-4 rounded-xl shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed active:scale-[0.98]"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              t("auth.resetPassword.submit")
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
