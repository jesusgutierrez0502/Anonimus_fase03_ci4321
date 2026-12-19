import { FONT_ATLAS } from './constants';
import type { Mesh } from './mesh';
import { SceneNode } from './scene-node';
import type { RGBA } from './vendor/ff/ff';

function glyphUv(code: number): readonly [number, number, number, number] {
  const safeCode = code >= FONT_ATLAS.firstCode && code <= 126 ? code : FONT_ATLAS.firstCode;
  const index = safeCode - FONT_ATLAS.firstCode;
  const col = index % FONT_ATLAS.cols;
  const row = Math.floor(index / FONT_ATLAS.cols);
  const x0 = FONT_ATLAS.border + col * FONT_ATLAS.pitchX;
  const y0 = FONT_ATLAS.border + row * FONT_ATLAS.pitchY;
  const s0 = x0 / FONT_ATLAS.width;
  const t0 = 1 - (y0 + FONT_ATLAS.cellH) / FONT_ATLAS.height;
  const sw = FONT_ATLAS.cellW / FONT_ATLAS.width;
  const sh = FONT_ATLAS.cellH / FONT_ATLAS.height;
  return [s0, t0, sw, sh];
}

export class TextLabel {
  readonly node: SceneNode;
  width = 0;

  private readonly glyphs: SceneNode[] = [];
  private readonly glyphW: number;
  private readonly glyphH: number;
  private readonly advance: number;
  private current = '';

  constructor(
    mesh: Mesh,
    texture: WebGLTexture,
    maxLength: number,
    scale: number,
    color: RGBA,
    position: readonly [number, number, number] = [0, 0, 0],
  ) {
    this.node = new SceneNode({ position });
    this.glyphW = FONT_ATLAS.cellW * scale;
    this.glyphH = FONT_ATLAS.cellH * scale;
    this.advance = (FONT_ATLAS.cellW + FONT_ATLAS.spacing) * scale;

    for (let i = 0; i < maxLength; i++) {
      const glyph = new SceneNode({
        mesh,
        texture,
        color,
        position: [i * this.advance, 0, 0],
        size: [this.glyphW, this.glyphH, 1],
      });
      glyph.visible = false;
      this.node.add(glyph);
      this.glyphs.push(glyph);
    }
  }

  setText(text: string): void {
    const upper = text.toUpperCase();
    if (upper === this.current) return;
    this.current = upper;

    const count = Math.min(upper.length, this.glyphs.length);
    for (let i = 0; i < this.glyphs.length; i++) {
      const glyph = this.glyphs[i];
      if (i < count) {
        const [s0, t0, sw, sh] = glyphUv(upper.charCodeAt(i));
        glyph.uvOffset[0] = s0;
        glyph.uvOffset[1] = t0;
        glyph.uvScale[0] = sw;
        glyph.uvScale[1] = sh;
        glyph.visible = true;
      } else {
        glyph.visible = false;
      }
    }

    this.width = count > 0 ? (count - 1) * this.advance + this.glyphW : 0;
  }
}
