import type { PickItem } from "@/lib/content/types";
import { StartButtons } from "./StartButtons";

export const Start = ({ item }: { item: PickItem }) => <StartButtons slug={item.slug} version={item.version} />;
