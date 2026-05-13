import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';

const AuthCallback: React.FC = () => {
  const { t } = useTranslation();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState(() => t('auth.callback.checking'));
  const navigate = useNavigate();

  useEffect(() => {
    const handleAuthCallback = async () => {
      // URL에서 에러 정보 확인 (Supabase는 에러 시 해시나 쿼리에 에러를 포함함)
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const error = hashParams.get('error');
      const errorCode = hashParams.get('error_code');
      const errorDescription = hashParams.get('error_description');

      if (error || errorCode) {
        setStatus('error');
        setMessage(errorDescription || t('auth.callback.errors.failed'));
        return;
      }

      // 세션 확인
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        setStatus('error');
        setMessage(sessionError.message);
        return;
      }

      if (session) {
        setStatus('success');
        setMessage(t('auth.callback.success.emailVerified'));
        setTimeout(() => {
          navigate('/', { replace: true });
        }, 3000);
      } else {
        // 세션은 없지만 에러도 없는 경우 (이미 인증되었거나 다른 페이지에서 처리됨)
        // 일단 로그인 페이지로 유도
        setStatus('success');
        setMessage(t('auth.callback.success.goToLogin'));
        setTimeout(() => {
          navigate('/login', { replace: true });
        }, 3000);
      }
    };

    handleAuthCallback();
  }, [navigate]);

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-10 border border-slate-100 text-center">
        <div className="flex justify-center mb-6">
          {status === 'loading' && <Loader2 className="w-12 h-12 text-primary animate-spin" />}
          {status === 'success' && <CheckCircle2 className="w-12 h-12 text-green-500" />}
          {status === 'error' && <XCircle className="w-12 h-12 text-red-500" />}
        </div>
        
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          {status === 'loading' && t('auth.callback.status.loading')}
          {status === 'success' && t('auth.callback.status.success')}
          {status === 'error' && t('auth.callback.status.error')}
        </h2>
        
        <p className="text-gray-600 leading-relaxed">
          {message}
        </p>

        {(status === 'success' || status === 'error') && (
          <button 
            onClick={() => navigate('/login')}
            className="mt-8 btn-primary w-full py-4"
          >
            {t('auth.callback.loginButton')}
          </button>
        )}
      </div>
    </div>
  );
};

export default AuthCallback;
