import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Globe, Mail, Lock, User, Hash, BookOpen, Flag, ShieldCheck, AlertCircle, Loader2, CheckCircle2, Info, Check } from "lucide-react";
import { supabase } from "../lib/supabase";

const SignupPage: React.FC = () => {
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

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successStatus, setSuccessStatus] = useState<'none' | 'pending_email' | 'complete'>('none');
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const passwordRules = {
    length: formData.password.length >= 8,
    specialChar: /[!@#$%^&*(),.?":{}|<>]/.test(formData.password),
  };

  const validate = () => {
    if (!formData.email.includes("@")) {
      setError("유효한 이메일 주소를 입력해주세요.");
      return false;
    }
    if (!passwordRules.length) {
      setError("비밀번호는 8자 이상이어야 합니다.");
      return false;
    }
    if (!passwordRules.specialChar) {
      setError("비밀번호에는 특수문자가 최소 1개 이상 포함되어야 합니다.");
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      setError("비밀번호 확인이 일치하지 않습니다.");
      return false;
    }
    if (!formData.name || !formData.student_id || !formData.department || !formData.nationality) {
      setError("모든 필수 항목을 입력해주세요.");
      return false;
    }
    return true;
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return; // 중복 클릭 방지

    setError(null);
    setSuccessStatus('none');

    if (!validate()) return;

    setLoading(true);

    try {
      console.log("Signup attempting for:", formData.email);
      const { data, error: signupError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            name: formData.name,
            student_id: formData.student_id,
            department: formData.department,
            nationality: formData.nationality,
            role: formData.role,
          },
          emailRedirectTo: window.location.origin + '/auth/callback',
        },
      });

      if (signupError) {
        console.error("Signup Error Status:", signupError.status);
        console.error("Signup Error Message:", signupError.message);

        // Supabase 에러 메시지/상태 코드별 한국어 처리
        if (signupError.status === 429 || signupError.message.includes("rate limit")) {
          setError("인증 메일 발송 한도에 도달했습니다. 잠시 후(약 1시간 뒤) 다시 시도해주세요.");
        } else if (signupError.message.includes("User already registered")) {
          setError("이미 가입된 이메일입니다. 로그인하거나 비밀번호 찾기를 이용해주세요.");
        } else {
          setError(`회원가입 중 오류가 발생했습니다: ${signupError.message}`);
        }
        return;
      }

      if (!data.user) {
        throw new Error("유저 생성에 실패했습니다.");
      }

      // identities가 비어있으면 이미 존재하는 유저일 가능성 (Supabase 보안 설정에 따라 다름)
      const isNewUser = data.user.identities && data.user.identities.length > 0;
      
      if (!isNewUser) {
        setError("이미 가입된 이메일이거나 처리 중인 계정입니다. 메일함을 확인해주세요.");
        return;
      }

      if (data.session) {
        setSuccessStatus('complete');
        console.log("Signup success! Navigating to home immediately.");
        // 약간의 딜레이(1초)만 주고 바로 이동하여 사용자 혼란 최소화
        setTimeout(() => {
          navigate("/", { replace: true });
        }, 1000);
      } else {
        setSuccessStatus('pending_email');
      }
      
    } catch (err: any) {
      setError(err.message || "알 수 없는 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  if (successStatus !== 'none') {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl shadow-slate-200/60 p-10 border border-slate-100 text-center">
          <div className="flex justify-center mb-6">
            <div className={`p-4 rounded-full ${successStatus === 'complete' ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'}`}>
              {successStatus === 'complete' ? <CheckCircle2 className="w-12 h-12" /> : <Mail className="w-12 h-12" />}
            </div>
          </div>
          
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            {successStatus === 'complete' ? '회원가입 완료!' : '인증 메일을 보냈습니다'}
          </h2>

          <div className="space-y-4">
            <p className="text-gray-600 leading-relaxed">
              <strong>{formData.email}</strong> 주소로 보낸 <br />
              인증 메일을 확인하고 링크를 클릭해주세요.
            </p>
            <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl text-sm text-blue-700 flex items-start gap-3 text-left">
              <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <p>인증이 완료되어야 로그인이 가능합니다. 메일이 오지 않았다면 스팸 메일함을 확인해주세요.</p>
            </div>
          </div>

          <div className="mt-8">
            <Link to="/login" className="btn-primary w-full py-4">
              로그인 페이지로 가기
            </Link>
          </div>
        </div>
      </div>
    );
  }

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
          새로운 계정을 만들고 동료들과 교류하세요.
        </p>

        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 text-red-600 text-sm animate-shake">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p className="font-medium">{error}</p>
          </div>
        )}

        <form onSubmit={handleSignup} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 이메일 */}
            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-gray-700 ml-1">이메일 *</label>
              <div className="relative">
                <Mail className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="email"
                  name="email"
                  placeholder="email@hs.ac.kr"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>
            </div>

            {/* 이름 */}
            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-gray-700 ml-1">이름 *</label>
              <div className="relative">
                <User className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  name="name"
                  placeholder="홍길동"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>
            </div>

            {/* 비밀번호 */}
            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-gray-700 ml-1">비밀번호 *</label>
              <div className="relative">
                <Lock className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="password"
                  name="password"
                  placeholder="8자 이상, 특수문자 포함"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>
              {/* 비밀번호 규칙 안내 */}
              <div className="flex flex-col gap-1 mt-2 ml-1">
                <div className={`flex items-center gap-1.5 text-xs ${passwordRules.length ? 'text-green-600 font-bold' : 'text-gray-400'}`}>
                  {passwordRules.length ? <Check className="w-3 h-3" /> : <div className="w-3 h-3 border border-gray-300 rounded-full" />}
                  8자 이상 입력
                </div>
                <div className={`flex items-center gap-1.5 text-xs ${passwordRules.specialChar ? 'text-green-600 font-bold' : 'text-gray-400'}`}>
                  {passwordRules.specialChar ? <Check className="w-3 h-3" /> : <div className="w-3 h-3 border border-gray-300 rounded-full" />}
                  특수문자 포함 (!@#$%^ 등)
                </div>
              </div>
            </div>

            {/* 비밀번호 확인 */}
            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-gray-700 ml-1">비밀번호 확인 *</label>
              <div className="relative">
                <ShieldCheck className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="password"
                  name="confirmPassword"
                  placeholder="동일하게 입력"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>
            </div>

            {/* 학번 */}
            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-gray-700 ml-1">학번 *</label>
              <div className="relative">
                <Hash className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  name="student_id"
                  placeholder="202600001"
                  value={formData.student_id}
                  onChange={handleChange}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>
            </div>

            {/* 학과 */}
            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-gray-700 ml-1">학과 *</label>
              <div className="relative">
                <BookOpen className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  name="department"
                  placeholder="소프트웨어학과"
                  value={formData.department}
                  onChange={handleChange}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>
            </div>

            {/* 국적 */}
            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-gray-700 ml-1">국적 *</label>
              <div className="relative">
                <Flag className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  name="nationality"
                  placeholder="Korea, USA, etc."
                  value={formData.nationality}
                  onChange={handleChange}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>
            </div>

            {/* 역할 */}
            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-gray-700 ml-1">역할 *</label>
              <div className="relative">
                <User className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all appearance-none"
                  required
                >
                  <option value="korean">한국인 학생 (Korean)</option>
                  <option value="international">외국인 유학생 (International)</option>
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
                <span>처리 중...</span>
              </>
            ) : (
              "계정 만들기"
            )}
          </button>
        </form>

        <div className="mt-8 text-center pt-6 border-t border-gray-50">
          <p className="text-sm text-gray-500">
            이미 계정이 있으신가요?{" "}
            <Link to="/login" className="text-primary font-bold hover:underline">
              로그인하기
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignupPage;
