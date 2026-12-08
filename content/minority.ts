/**
 * 소수파 밸런스게임 문항(A6). 투표가 문항 id로 저장되므로 게시 후에는 id를 바꾸지 않고,
 * 뜻이 달라지게 고칠 때는 새 id를 쓴다(이전 표와 섞이지 않게).
 */
export interface BalanceQuestion {
  /** 저장 키. 소문자·숫자·하이픈 */
  id: string;
  text: string;
  options: readonly [string, string];
}

export const MINORITY_QUESTIONS: readonly BalanceQuestion[] = [
  { id: "tangsuyuk", text: "탕수육 앞에서 나는", options: ["부어 먹어야 탕수육", "찍어 먹어야 탕수육"] },
  { id: "mintchoco", text: "민트초코, 솔직히", options: ["맛있는 아이스크림", "차가운 치약"] },
  { id: "reply", text: "친구의 메시지를 봤다. 급한 건 아니다", options: ["보자마자 답장", "마음 내킬 때 몰아서"] },
  { id: "alarm", text: "아침 알람은", options: ["한 번에 일어난다", "5분 간격으로 여러 개"] },
  { id: "weekend", text: "완벽한 주말은", options: ["약속으로 꽉 찬 하루", "현관문 한 번 안 여는 하루"] },
  { id: "travel", text: "여행 가기 전의 나", options: ["분 단위 계획표", "비행기표만 있으면 됨"] },
  { id: "spoiler", text: "보고 싶던 드라마의 결말", options: ["미리 알고 봐도 괜찮다", "스포하면 절교"] },
  { id: "battery", text: "휴대폰 배터리가 30%", options: ["불안해서 바로 충전", "아직 넉넉한데?"] },
  { id: "photo", text: "음식이 나왔다", options: ["일단 사진부터", "일단 한 입부터"] },
  { id: "call", text: "배달 앱에 없는 가게에 주문해야 한다", options: ["그냥 전화하면 됨", "전화할 바엔 안 먹음"] },
];
