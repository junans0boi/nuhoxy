/** 문항 진행 상태. index가 문항 수와 같으면 끝난 것이다. */
export interface Progress {
  index: number;
  answers: number[];
}

export const START: Progress = { index: 0, answers: [] };

/** 지금 문항에 대한 답만 받는다. 연타로 지난 문항의 답이 다시 들어오면 무시한다. */
export function answer(state: Progress, questionIndex: number, choice: number): Progress {
  if (questionIndex !== state.index) return state;
  const answers = [...state.answers];
  answers[questionIndex] = choice;
  return { index: state.index + 1, answers };
}

/** 이전 문항으로. 고른 답은 남겨 둔다. */
export function back(state: Progress): Progress {
  return state.index > 0 ? { ...state, index: state.index - 1 } : state;
}
