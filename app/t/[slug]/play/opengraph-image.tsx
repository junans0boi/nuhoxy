/**
 * 소개 화면과 같은 그림. page.tsx가 openGraph를 새로 쓰면 상위 폴더의 그림이 지워져서 여기에 다시 둔다.
 * 둘 중 하나(pick)의 문제 링크는 이 주소라, 대화방 미리보기에 그림이 있어야 한다.
 */
export { alt, contentType, default, generateStaticParams, size } from "../opengraph-image";
export const dynamicParams = false;
