/** 브라우저에서 대결 한 장을 그린다. 틀과 글꼴은 보통 저장 이미지(render.ts)와 같다. */
import { renderSheet } from "./render.ts";
import { layoutVersus, type VersusSpec, versusText } from "./versus.ts";

export const renderVersus = (spec: VersusSpec): Promise<HTMLCanvasElement> => renderSheet(versusText(spec), (measure) => layoutVersus(spec, measure));
