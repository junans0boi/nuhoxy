/**
 * content/items/*.ts를 번들러가 모은다. 파일을 추가하면 저절로 들어온다. 손으로 고칠 것이 없다.
 * 이 자리에 있어야 한다: import.meta.glob은 위 폴더로 올라가는 패턴("../")을 조용히 빈 목록으로 만든다.
 */
export const itemModules: Record<string, unknown> = import.meta.glob("./items/*.ts", { eager: true, import: "default" });
