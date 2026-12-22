import type { FortuneItem } from "@/lib/content/types";
import { BirthForm } from "./BirthForm";
import { formProps } from "./formProps";

/** 소개 화면에서 바로 생일을 넣는다. */
export function Start({ item }: { item: FortuneItem }) {
  return <BirthForm {...formProps(item)} />;
}
