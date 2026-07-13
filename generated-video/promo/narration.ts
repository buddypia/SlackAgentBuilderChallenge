// 나レーション台本（SSOT）= 字幕テキスト。supertonic で音声化し、字幕もこの text を使う。
// Slack Chiebukuro Agent (知恵袋) 의 한국어 스크립트 반영
export type NarrationSeg = {
  id: string;
  scene: "intro" | "demo" | "outro";
  voice: string; // supertonic built-in voice: F1..F5 / M1..M5
  lang: string; // "ko"
  text: string;
};

export const VOICE = "M1";

export const NARRATION: NarrationSeg[] = [
  {
    id: "01-intro",
    scene: "intro",
    voice: VOICE,
    lang: "ko",
    text: "슬랙 지에부쿠로 에이전트. 흩어진 사내 대화 맥락을 하나로 연결하는 자율형 슬랙 에이전트입니다.",
  },
  {
    id: "02-demo",
    scene: "demo",
    voice: VOICE,
    lang: "ko",
    text: "사용자가 질문하면, 슬랙의 실시간 검색 API를 통해 관련 대화 맥락을 즉시 확보합니다.",
  },
  {
    id: "03-demo",
    scene: "demo",
    voice: VOICE,
    lang: "ko",
    text: "이때 개인정보 보호를 위해, 수집된 대화 데이터는 5분 뒤 휘발성 메모리에서 자동 파기됩니다.",
  },
  {
    id: "04-demo",
    scene: "demo",
    voice: VOICE,
    lang: "ko",
    text: "동시에 MCP를 통해 Neo4j 데이터베이스를 조회하여, 인물과 결정 사항의 관계를 시각화해 줍니다.",
  },
  {
    id: "05-demo",
    scene: "demo",
    voice: VOICE,
    lang: "ko",
    text: "저장 승인 버튼을 누르면, 핵심 지식을 위키 문서로 요약 및 영구 기록합니다.",
  },
  {
    id: "06-outro",
    scene: "outro",
    voice: VOICE,
    lang: "ko",
    text: "조직의 지식을 안전하고 스마트하게 연결합니다. 슬랙 지에부쿠로 에이전트.",
  },
];
