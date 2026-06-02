import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import {
  Globe,
  Mail,
  Lock,
  User,
  Hash,
  BookOpen,
  Flag,
  ShieldCheck,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Info,
  Check,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import {
  CUSTOM_DEPARTMENT_VALUE,
  DEPARTMENT_OPTIONS,
  DEPARTMENTS,
} from "../data/departments";
import { NATIONALITIES } from "../data/nationalities";

const SignupPage: React.FC = () => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    name: "",
    student_id: "",
    department: "",
    nationality: "",
    role: "korean",
  });
  const [isCustomDepartmentSelected, setIsCustomDepartmentSelected] =
    useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successStatus, setSuccessStatus] = useState<
    "none" | "pending_email" | "complete"
  >("none");
  const navigate = useNavigate();

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleDepartmentChange = (
    e: React.ChangeEvent<HTMLSelectElement>,
  ) => {
    const { value } = e.target;

    if (value === CUSTOM_DEPARTMENT_VALUE) {
      setIsCustomDepartmentSelected(true);
      setFormData((prev) => ({ ...prev, department: "" }));
      return;
    }

    setIsCustomDepartmentSelected(false);
    setFormData((prev) => ({ ...prev, department: value }));
  };

  const handleCustomDepartmentChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setFormData((prev) => ({ ...prev, department: e.target.value }));
  };

  const passwordRules = {
    length: formData.password.length >= 8,
    specialChar: /[!@#$%^&*(),.?":{}|<>]/.test(formData.password),
  };

  const validate = () => {
    if (!formData.email.includes("@")) {
      setError(t("auth.signup.errors.invalidEmail"));
      return false;
    }
    if (!passwordRules.length) {
      setError(t("auth.signup.errors.passwordLength"));
      return false;
    }
    if (!passwordRules.specialChar) {
      setError(t("auth.signup.errors.passwordSpecial"));
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      setError(t("auth.signup.errors.passwordMismatch"));
      return false;
    }
    const department = formData.department.trim();

    if (
      !formData.name ||
      !formData.student_id ||
      !department ||
      department === CUSTOM_DEPARTMENT_VALUE ||
      !formData.nationality
    ) {
      setError(t("auth.signup.errors.required"));
      return false;
    }
    return true;
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setError(null);
    setSuccessStatus("none");

    if (!validate()) return;

    setLoading(true);
    const department = formData.department.trim();

    try {
      const { data, error: signupError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            name: formData.name,
            student_id: formData.student_id,
            department,
            nationality: formData.nationality,
            role: formData.role,
          },
          emailRedirectTo: window.location.origin + "/auth/callback",
        },
      });

      if (signupError) {
        if (
          signupError.status === 429 ||
          signupError.message.includes("rate limit")
        ) {
          setError(
            t("auth.signup.errors.rateLimit"),
          );
        } else if (signupError.message.includes("User already registered")) {
          setError(
            t("auth.signup.errors.alreadyRegistered"),
          );
        } else {
          setError(t("auth.signup.errors.signupFailed", { message: signupError.message }));
        }
        return;
      }

      if (!data.user) {
        throw new Error(t("auth.signup.errors.createUserFailed"));
      }

      const isNewUser = data.user.identities && data.user.identities.length > 0;

      if (!isNewUser) {
        setError(
          t("auth.signup.errors.pendingAccount"),
        );
        return;
      }

      if (data.session) {
        setSuccessStatus("complete");
        setTimeout(() => {
          navigate("/", { replace: true });
        }, 1000);
      } else {
        setSuccessStatus("pending_email");
      }
    } catch (err: any) {
      setError(err.message || t("auth.signup.errors.unknown"));
    } finally {
      setLoading(false);
    }
  };

  if (successStatus !== "none") {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl shadow-slate-200/60 p-10 border border-slate-100 text-center">
          <div className="flex justify-center mb-6">
            <div
              className={`p-4 rounded-full ${
                successStatus === "complete"
                  ? "bg-green-100 text-green-600"
                  : "bg-blue-100 text-blue-600"
              }`}
            >
              {successStatus === "complete" ? (
                <CheckCircle2 className="w-12 h-12" />
              ) : (
                <Mail className="w-12 h-12" />
              )}
            </div>
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            {successStatus === "complete"
              ? t("auth.signup.success.completeTitle")
              : t("auth.signup.success.pendingTitle")}
          </h2>

          <div className="space-y-4">
            <p className="text-gray-600 leading-relaxed">
              <strong>{formData.email}</strong>
              <br />
              {t("auth.signup.success.emailInstruction")}
            </p>
            <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl text-sm text-blue-700 flex items-start gap-3 text-left">
              <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <p>
                {t("auth.signup.success.info")}
              </p>
            </div>
          </div>

          <div className="mt-8">
            <Link to="/login" className="btn-primary w-full py-4">
              {t("auth.signup.success.loginLink")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const hasCustomDepartmentValue =
    formData.department !== "" && !DEPARTMENTS.includes(formData.department);
  const selectedDepartmentValue =
    isCustomDepartmentSelected || hasCustomDepartmentValue
      ? CUSTOM_DEPARTMENT_VALUE
      : formData.department || "";
  const isCustomDepartment =
    selectedDepartmentValue === CUSTOM_DEPARTMENT_VALUE;

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center px-4 py-12">
      <div className="max-w-2xl w-full bg-white rounded-3xl shadow-xl shadow-slate-200/60 p-10 border border-slate-100">
        <div className="flex justify-center mb-6">
          <div className="bg-blue-600 p-3 rounded-2xl shadow-lg shadow-blue-200">
            <Globe className="text-white w-8 h-8" />
          </div>
        </div>

        <h2 className="text-3xl font-extrabold text-gray-900 mb-2 tracking-tight text-center">
          Hanshin Global Bridge
        </h2>
        <p className="text-gray-500 mb-10 text-center">
          {t("auth.signup.description")}
        </p>

        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 text-red-600 text-sm animate-shake">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p className="font-medium">{error}</p>
          </div>
        )}

        <form onSubmit={handleSignup} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-gray-700 ml-1">
                {t("auth.signup.fields.email")} *
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="email"
                  name="email"
                  placeholder={t("auth.signup.placeholders.email")}
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-gray-700 ml-1">
                {t("auth.signup.fields.name")} *
              </label>
              <div className="relative">
                <User className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  name="name"
                  placeholder={t("auth.signup.placeholders.name")}
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-gray-700 ml-1">
                {t("auth.signup.fields.password")} *
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="password"
                  name="password"
                  placeholder={t("auth.signup.placeholders.password")}
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>

              <div className="flex flex-col gap-1 mt-2 ml-1">
                <div
                  className={`flex items-center gap-1.5 text-xs ${
                    passwordRules.length
                      ? "text-green-600 font-bold"
                      : "text-gray-400"
                  }`}
                >
                  {passwordRules.length ? (
                    <Check className="w-3 h-3" />
                  ) : (
                    <div className="w-3 h-3 border border-gray-300 rounded-full" />
                  )}
                  {t("auth.signup.passwordRules.length")}
                </div>
                <div
                  className={`flex items-center gap-1.5 text-xs ${
                    passwordRules.specialChar
                      ? "text-green-600 font-bold"
                      : "text-gray-400"
                  }`}
                >
                  {passwordRules.specialChar ? (
                    <Check className="w-3 h-3" />
                  ) : (
                    <div className="w-3 h-3 border border-gray-300 rounded-full" />
                  )}
                  {t("auth.signup.passwordRules.special")}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-gray-700 ml-1">
                {t("auth.signup.fields.confirmPassword")} *
              </label>
              <div className="relative">
                <ShieldCheck className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="password"
                  name="confirmPassword"
                  placeholder={t("auth.signup.placeholders.confirmPassword")}
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-gray-700 ml-1">
                {t("auth.signup.fields.studentId")} *
              </label>
              <div className="relative">
                <Hash className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  name="student_id"
                  placeholder={t("auth.signup.placeholders.studentId")}
                  value={formData.student_id}
                  onChange={handleChange}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-gray-700 ml-1">
                {t("auth.signup.fields.department")} *
              </label>
              <div className="relative">
                <BookOpen className="absolute left-4 top-3.5 w-5 h-5 text-gray-400 z-10" />
                <select
                  name="department"
                  value={selectedDepartmentValue}
                  onChange={handleDepartmentChange}
                  className="w-full pl-12 pr-10 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all appearance-none bg-white"
                  required
                >
                  <option value="">{t("auth.signup.placeholders.department")}</option>
                  {DEPARTMENT_OPTIONS.map((department) => (
                    <option key={department.value} value={department.value}>
                      {t(department.labelKey)}
                    </option>
                  ))}
                </select>
              </div>
              {isCustomDepartment && (
                <input
                  type="text"
                  value={formData.department}
                  onChange={handleCustomDepartmentChange}
                  placeholder={t("options.departments.customPlaceholder")}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-gray-700 ml-1">
                {t("auth.signup.fields.nationality")} *
              </label>
              <div className="relative">
                <Flag className="absolute left-4 top-3.5 w-5 h-5 text-gray-400 z-10" />
                <select
                  name="nationality"
                  value={formData.nationality}
                  onChange={handleChange}
                  className="w-full pl-12 pr-10 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all appearance-none bg-white"
                  required
                >
                  <option value="">{t("auth.signup.placeholders.nationality")}</option>
                  {NATIONALITIES.map((nat) => (
                    <option key={nat.value} value={nat.value}>
                      {t(nat.labelKey)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-gray-700 ml-1">
                {t("auth.signup.fields.role")} *
              </label>
              <div className="relative">
                <User className="absolute left-4 top-3.5 w-5 h-5 text-gray-400 z-10" />
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all appearance-none bg-white"
                  required
                >
                  <option value="korean">{t("auth.signup.roles.korean")}</option>
                  <option value="international">
                    {t("auth.signup.roles.international")}
                  </option>
                </select>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-4 mt-4 rounded-xl shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed active:scale-[0.98]"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>{t("auth.signup.processing")}</span>
              </>
            ) : (
              t("auth.signup.submit")
            )}
          </button>
        </form>

        <div className="mt-8 text-center pt-6 border-t border-gray-50">
          <p className="text-sm text-gray-500">
            {t("auth.signup.hasAccount")}{" "}
            <Link
              to="/login"
              className="text-primary font-bold hover:underline"
            >
              {t("auth.signup.loginLink")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignupPage;
