/** 펼침 표시. 가까운 `group`의 details가 열리면 위를 본다. */
export const Chevron = () => (
  <svg
    viewBox="0 0 20 20"
    aria-hidden="true"
    className="size-[1em] flex-none fill-none stroke-current stroke-[3] [stroke-linecap:round] [stroke-linejoin:round] group-open:rotate-180"
  >
    <path d="M4 7l6 6 6-6" />
  </svg>
);
