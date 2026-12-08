export const deck = {
  name: "AI 질문법 미니 수업",
  label: "AI 활용 실습",
  slides: [
    {
      layout: "cover",
      title: ["질문의 구조가", "답을 바꾼다."],
      description: "AI에게 일을 맡길 때 써먹는 세 가지. 목표, 맥락, 형식입니다.",
      tags: ["목표", "맥락", "형식"]
    },
    {
      layout: "compare",
      title: "같은 부탁, 다른 질문",
      description: "두 질문 중 어떤 것이 내 수업에 바로 쓸 답을 이끌어 낼까요?",
      examples: [
        { label: "한 줄 요청", text: "토론 질문을 만들어 줘." },
        { label: "조건을 담은 요청", text: "고등학교 1학년이 쉬는 시간 스마트폰 사용을 토론할 수 있게 열린 질문 3개를 목록으로 만들어 줘." }
      ]
    },
    {
      layout: "steps",
      title: "세 가지를 먼저 써요",
      description: "한 문장에 다 넣어도 좋고, 항목별로 나눠 적어도 좋습니다.",
      steps: [
        { title: "목표", text: "AI가 해 줬으면 하는 일. 예를 들어 토론 질문을 만든다." },
        { title: "맥락", text: "누가, 언제, 어디에서 쓰는지. 예를 들어 고1 교실에서 10분간 토론한다." },
        { title: "형식", text: "어떤 모양으로 받을지. 예를 들어 열린 질문 3개를 목록으로 받는다." }
      ]
    },
    {
      layout: "activity",
      title: "직접 고쳐 봅시다",
      description: "아래 요청에 목표·맥락·형식을 더해, 수업에 바로 쓸 수 있는 질문으로 바꿔 보세요.",
      question: "“발표 자료를 만들어 줘.” 이 요청을 어떻게 바꿀까요?"
    },
    {
      layout: "closing",
      title: "답을 보고 한 번 더",
      description: "첫 답변에서 원하는 부분은 남기고, 빠진 조건을 다음 요청에 보태세요.",
      steps: [
        { title: "남기기", text: "“예시 두 개는 그대로 써 줘.”" },
        { title: "구체화하기", text: "“고1이 이해할 말로 바꿔 줘.”" },
        { title: "형식 정하기", text: "“항목마다 한 문장으로 요약해 줘.”" }
      ]
    }
  ]
};
