import { useState } from "react";
import { supabase } from "./lib/supabase";

export default function TestSignup() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setMessage("이메일과 비밀번호를 입력해주세요.");
      return;
    }

    setLoading(true);
    setMessage("회원가입 시도 중...");

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name: "테스트유저",
            student_id: "202600001",
            department: "소프트웨어학과",
            nationality: "Korea",
            role: "korean",
          },
        },
      });

      if (error) {
        setMessage(`에러: ${error.message}`);
        console.error(error);
        return;
      }

      console.log("signup data:", data);
      setMessage("회원가입 요청 완료! 이메일 인증 메일을 확인해줘.");
    } catch (err: any) {
      setMessage(`예상치 못한 에러: ${err.message}`);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "40px", maxWidth: "500px", margin: "0 auto" }}>
      <h1 style={{ fontSize: "24px", fontWeight: "bold", marginBottom: "20px" }}>
        Supabase 회원가입 테스트
      </h1>

      <form onSubmit={handleSignup}>
        <div style={{ marginBottom: "12px" }}>
          <label style={{ display: "block", marginBottom: "4px" }}>이메일</label>
          <input
            type="email"
            placeholder="test@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ width: "100%", padding: "10px", border: "1px solid #ccc", borderRadius: "4px" }}
            required
          />
        </div>

        <div style={{ marginBottom: "20px" }}>
          <label style={{ display: "block", marginBottom: "4px" }}>비밀번호</label>
          <input
            type="password"
            placeholder="비밀번호 (6자 이상)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ width: "100%", padding: "10px", border: "1px solid #ccc", borderRadius: "4px" }}
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: "12px",
            backgroundColor: loading ? "#ccc" : "#4A90E2",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: loading ? "not-allowed" : "pointer",
            fontWeight: "bold"
          }}
        >
          {loading ? "처리 중..." : "회원가입 테스트"}
        </button>
      </form>

      {message && (
        <div
          style={{
            marginTop: "20px",
            padding: "12px",
            backgroundColor: message.includes("에러") ? "#fee2e2" : "#f0fdf4",
            border: `1px solid ${message.includes("에러") ? "#f87171" : "#4ade80"}`,
            borderRadius: "4px",
            color: message.includes("에러") ? "#991b1b" : "#166534"
          }}
        >
          {message}
        </div>
      )}

      <div style={{ marginTop: "30px", fontSize: "14px", color: "#666" }}>
        <p><strong>전송될 메타데이터:</strong></p>
        <ul style={{ marginTop: "8px" }}>
          <li>name: 테스트유저</li>
          <li>student_id: 202600001</li>
          <li>department: 소프트웨어학과</li>
          <li>nationality: Korea</li>
          <li>role: korean</li>
        </ul>
      </div>
    </div>
  );
}
