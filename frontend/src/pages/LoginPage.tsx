import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Globe, Mail, Lock, AlertCircle, Loader2, Info } from "lucide-react";
import { supabase } from "../lib/supabase";

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);

    try {
      const { data, error: loginError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (loginError) {
        // 특정 에러 메시지에 따라 더 친절한 안내 제공
        if (loginError.message.includes("Email not confirmed")) {
          setInfo("이메일 인증이 완료되지 않았습니다. 메일함을 확인해주세요.");
          setLoading(false);
          return;
        }
        if (loginError.message.includes("Invalid login credentials")) {
          throw new Error("이메일 또는 비밀번호가 일치하지 않습니다.");
        }
        throw loginError;
      }

      console.log("Login Success:", data);
      window.location.replace("/");
    } catch (err: any) {
      setError(err.message || "로그인 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl shadow-slate-200/60 p-10 border border-slate-100">
        <div className="flex justify-center mb-6">
          <div className="bg-blue-600 p-3 rounded-2xl shadow-lg shadow-blue-200">
            <Globe className="text-white w-8 h-8" />
          </div>
        </div>

        <h2 className="text-3xl font-extrabold text-gray-900 mb-2 tracking-tight text-center">
          Hanshin Global Bridge
        </h2>
        <p className="text-gray-500 mb-8 leading-relaxed text-center">
          교내 국제교류 플랫폼에 <br />
          로그인하고 시작해보세요.
        </p>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 text-red-600 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        {info && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-100 rounded-xl flex items-start gap-3 text-blue-600 text-sm">
            <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p>{info}</p>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5 ml-1">
              이메일
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
              <input
                type="email"
                placeholder="email@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                required
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5 ml-1">
              <label className="block text-sm font-bold text-gray-700">
                비밀번호
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-bold text-primary hover:underline"
              >
                비밀번호를 잊으셨나요?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
              "로그인"
            )}
          </button>
        </form>

        <div className="mt-8 text-center space-y-3">
          <p className="text-sm text-gray-500">
            계정이 없으신가요?{" "}
            <Link
              to="/signup"
              className="text-primary font-bold hover:underline"
            >
              회원가입
            </Link>
          </p>
          <div className="pt-6 border-t border-gray-50 text-xs text-gray-400">
            <p>한신대학교 이메일(@hs.ac.kr) 사용을 권장합니다.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
