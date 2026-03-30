import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export const useRequireAuth = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  /**
   * 실행하려는 함수를 감싸서 로그인 여부를 먼저 확인하는 고차 함수
   * @param action 로그인했을 때 실행할 함수
   * @param message 로그인 안내 메시지 (기본값 제공)
   */
  const withAuth = (action: (...args: any[]) => void, message: string = "로그인 후 이용 가능한 기능입니다.\n로그인 페이지로 이동하시겠습니까?") => {
    return (...args: any[]) => {
      if (!user) {
        if (window.confirm(message)) {
          navigate("/login");
        }
        return;
      }
      return action(...args);
    };
  };

  return { withAuth, isLoggedIn: !!user, user };
};
