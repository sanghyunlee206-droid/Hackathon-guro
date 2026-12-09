// 자막 PPT 생성 (브라우저 전용). 원본 아티팩트의 exportPPT와 같은 배치·글꼴·색을 쓴다.
import { yymmdd } from "./dates";
import { lyricSlides } from "./lyrics";
import { songTitle, type SongCatalog, type WorshipSetData } from "./types";

export interface SubtitleSettings {
  /** "lower" = 하단 자막(크로마키), "full" = 전체 화면 */
  layout: "lower" | "full";
  chroma: string;
  titleFont: string;
  titleSize: number;
  font: string;
  size: number;
  bold: boolean;
  text: string;
  bg: string;
  secBg: string;
  secText: string;
  secSize: number;
  lines: number;
  includeReserve: boolean;
  secShowKey: boolean;
}

export const DEFAULT_SUBTITLE_SETTINGS: SubtitleSettings = {
  layout: "lower",
  chroma: "#00B050",
  titleFont: "Pretendard SemiBold",
  titleSize: 28,
  font: "Pretendard",
  size: 38,
  bold: true,
  text: "#002060",
  bg: "#FFFFFF",
  secBg: "#1E4632",
  secText: "#FFFFFF",
  secSize: 44,
  lines: 2,
  includeReserve: false,
  secShowKey: false,
};

/** YYMMDD_구분_찬양자막.pptx (구분의 공백 제거) */
export function subtitleFileName(set: Pick<WorshipSetData, "date" | "type">): string {
  return `${yymmdd(set.date)}_${(set.type || "예배").replace(/\s+/g, "")}_찬양자막.pptx`;
}

export interface SubtitleResult {
  blob: Blob;
  fileName: string;
  /** 가사가 없어 제목 + ○○○만 들어간 곡 */
  missing: string[];
}

const hex = (c: string) => String(c || "").replace("#", "").toUpperCase();

async function loadBand(): Promise<string | null> {
  try {
    const r = await fetch("/subtitle-band.png");
    if (!r.ok) return null;
    const b = await r.blob();
    return await new Promise<string>((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(String(fr.result));
      fr.onerror = rej;
      fr.readAsDataURL(b);
    });
  } catch {
    return null;
  }
}

export async function buildSubtitlePptx(
  set: WorshipSetData,
  catalog: SongCatalog,
  getLyrics: (songId: string) => Promise<string>,
  settings: SubtitleSettings = DEFAULT_SUBTITLE_SETTINGS,
): Promise<SubtitleResult> {
  const { default: PptxGenJS } = await import("pptxgenjs");
  const st = { ...DEFAULT_SUBTITLE_SETTINGS, ...settings };
  const per = Number(st.lines) || 2;
  const items = set.items.filter((it) => it.group !== "예비곡" || st.includeReserve);
  const pptx = new PptxGenJS();
  const missing: string[] = [];
  const lyricsOf = async (id: string | null) => (id ? await getLyrics(id).catch(() => "") : "");

  if (st.layout !== "full") {
    // 하단 자막(크로마키). 13.333×7.5in
    pptx.layout = "LAYOUT_WIDE";
    const band = await loadBand();
    const green = hex(st.chroma || DEFAULT_SUBTITLE_SETTINGS.chroma);
    const blank = () => {
      pptx.addSlide().background = { color: green };
    };
    const lyricSlide = (title: string, chunk: string) => {
      const sl = pptx.addSlide();
      sl.background = { color: green };
      if (band) sl.addImage({ data: band, x: 0, y: 0, w: 13.333, h: 7.5 });
      else {
        sl.addShape(pptx.ShapeType.rect, { x: 0.389, y: 5.146, w: 5.069, h: 0.62, fill: { color: "1E50C0" }, line: { color: "1E50C0" } });
        sl.addShape(pptx.ShapeType.rect, { x: 0.389, y: 5.766, w: 12.358, h: 1.52, fill: { color: "F8F8F6" }, line: { color: "F8F8F6" } });
      }
      sl.addText(title, {
        x: 0.451, y: 5.128, w: 4.575, h: 0.611, align: "left", valign: "middle",
        fontFace: st.titleFont || DEFAULT_SUBTITLE_SETTINGS.titleFont, fontSize: Number(st.titleSize) || 28,
        bold: true, color: "FFFFFF", margin: 4.8, wrap: false,
      });
      sl.addText(chunk, {
        x: 0.451, y: 5.743, w: 12.293, h: 1.531, align: "left", valign: "middle",
        fontFace: st.font, fontSize: Number(st.size) || 38, bold: !!st.bold, color: hex(st.text),
        margin: 4.8, lineSpacingMultiple: 1.1,
      });
    };
    blank();
    for (const it of items) {
      const title = songTitle(catalog, it.songId, it.title);
      const text = await lyricsOf(it.songId);
      if (!text.trim()) {
        missing.push(title);
        lyricSlide(title, "○○○");
        blank();
        continue;
      }
      for (const chunk of lyricSlides(text, it.chorus, per)) lyricSlide(title, chunk);
      blank();
    }
  } else {
    // 전체 화면: 짙은 초록 섹션 구분 + 흰 배경 가사
    pptx.layout = "LAYOUT_16x9";
    for (const it of items) {
      const title = songTitle(catalog, it.songId, it.title);
      const sec = pptx.addSlide();
      sec.background = { color: hex(st.secBg) };
      sec.addText(title + (st.secShowKey && it.key ? `  (${it.key})` : ""), {
        x: 0.5, y: 0.5, w: 9, h: 4.625, align: "center", valign: "middle",
        fontFace: st.font, fontSize: Number(st.secSize) || 44, bold: true, color: hex(st.secText),
      });
      const text = await lyricsOf(it.songId);
      if (!text.trim()) {
        missing.push(title);
        continue;
      }
      for (const chunk of lyricSlides(text, it.chorus, per)) {
        const sl = pptx.addSlide();
        sl.background = { color: hex(st.bg) };
        sl.addText(chunk, {
          x: 0.4, y: 0.4, w: 9.2, h: 4.825, align: "center", valign: "middle",
          fontFace: st.font, fontSize: Number(st.size) || 38, bold: !!st.bold, color: hex(st.text), lineSpacingMultiple: 1.3,
        });
      }
    }
  }

  const blob = (await pptx.write({ outputType: "blob" })) as Blob;
  return { blob, fileName: subtitleFileName(set), missing };
}
