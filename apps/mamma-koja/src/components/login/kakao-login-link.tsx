/** 다른 사이트로 넘어가는 주소라 미리 불러오지 않도록 `Link` 를 쓰지 않는다. */
export function KakaoLoginLink({ invite }: { invite?: string }) {
  const query = invite ? `?${new URLSearchParams({ invite })}` : "";
  return (
    <a
      href={`/api/auth/kakao${query}`}
      className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-kakao font-bold text-on-kakao"
    >
      <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
        <path
          d="M12 3.5c-5.2 0-9.4 3.3-9.4 7.4 0 2.6 1.8 5 4.4 6.3l-.9 3.4c-.1.4.3.6.6.4l4-2.7 1.3.1c5.2 0 9.4-3.3 9.4-7.5S17.200 3.500 12 3.500Z"
          fill="currentColor"
        />
      </svg>
      카카오로 로그인
    </a>
  );
}
