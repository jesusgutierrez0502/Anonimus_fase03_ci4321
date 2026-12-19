import { mat3, mat4 } from 'gl-matrix';
import { LIGHTING, TEXTURE_2D, type FixedFunction } from './vendor/ff/ff';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  FONT_ATLAS,
  FORCE_LEVELS,
  HUD,
  WHITE,
} from './constants';
import { TextLabel } from './font';
import type { MeshSet } from './mesh';
import { SceneNode } from './scene-node';
import type { TextureSet } from './texture';

const IDENTITY4 = mat4.create();
const IDENTITY3 = mat3.create();

export class Hud {
  readonly root = new SceneNode();

  private readonly projection = mat4.ortho(mat4.create(), 0, CANVAS_WIDTH, CANVAS_HEIGHT, 0, -1, 1);
  private readonly cameraText: TextLabel;
  private readonly scoreText: TextLabel;
  private readonly scorePanelWidth = 216;
  private readonly forceBars: SceneNode[] = [];
  private readonly crosshair: SceneNode;

  constructor(meshes: MeshSet, textures: TextureSet) {
    const textY = Math.floor((HUD.panelHeight - FONT_ATLAS.cellH * HUD.textScale) / 2);

    const cameraPanel = this.root.add(
      new SceneNode({
        mesh: meshes.uiQuad,
        color: HUD.panelColor,
        position: [HUD.margin, HUD.margin, 0],
        size: [302, HUD.panelHeight, 1],
      }),
    );
    this.cameraText = new TextLabel(
      meshes.uiQuad,
      textures.font,
      16,
      HUD.textScale,
      HUD.textColor,
      [HUD.panelPadX, textY, 0],
    );
    cameraPanel.add(this.cameraText.node);

    const scorePanelX = Math.round((CANVAS_WIDTH - this.scorePanelWidth) / 2);
    const scorePanel = this.root.add(
      new SceneNode({
        mesh: meshes.uiQuad,
        color: HUD.panelColor,
        position: [scorePanelX, HUD.margin, 0],
        size: [this.scorePanelWidth, HUD.panelHeight, 1],
      }),
    );
    this.scoreText = new TextLabel(
      meshes.uiQuad,
      textures.font,
      12,
      HUD.textScale,
      HUD.accentColor,
      [HUD.panelPadX, textY, 0],
    );
    scorePanel.add(this.scoreText.node);

    const forcePanelWidth = 212;
    const forcePanel = this.root.add(
      new SceneNode({
        mesh: meshes.uiQuad,
        color: HUD.panelColor,
        position: [CANVAS_WIDTH - HUD.margin - forcePanelWidth, HUD.margin, 0],
        size: [forcePanelWidth, HUD.panelHeight, 1],
      }),
    );
    const forceText = new TextLabel(
      meshes.uiQuad,
      textures.font,
      6,
      HUD.textScale,
      HUD.textColor,
      [HUD.panelPadX, textY, 0],
    );
    forceText.setText('POWER');
    forcePanel.add(forceText.node);

    const barStartX = HUD.panelPadX + forceText.width + 14;
    const barY = Math.floor((HUD.panelHeight - HUD.barHeight) / 2);
    for (let i = 0; i < FORCE_LEVELS; i++) {
      this.forceBars.push(
        forcePanel.add(
          new SceneNode({
            mesh: meshes.uiQuad,
            color: HUD.barOff,
            position: [barStartX + i * (HUD.barWidth + HUD.barGap), barY, 0],
            size: [HUD.barWidth, HUD.barHeight, 1],
          }),
        ),
      );
    }

    const crosshairOffset = Math.round(HUD.crosshairSize / 2);
    this.crosshair = this.root.add(
      new SceneNode({
        mesh: meshes.uiQuad,
        texture: textures.crosshair,
        color: WHITE,
        position: [
          Math.round(CANVAS_WIDTH / 2) - crosshairOffset,
          Math.round(CANVAS_HEIGHT / 2) - crosshairOffset,
          0,
        ],
        size: [HUD.crosshairSize, HUD.crosshairSize, 1],
      }),
    );
    this.crosshair.visible = false;
  }

  update(cameraLabel: string, score: number, forceLevel: number, showCrosshair: boolean): void {
    this.cameraText.setText(`CAM: ${cameraLabel}`);
    this.scoreText.setText(`SCORE: ${score}`);
    this.scoreText.node.position[0] = Math.round((this.scorePanelWidth - this.scoreText.width) / 2);

    this.forceBars.forEach((bar, i) => {
      bar.color = i < forceLevel ? HUD.barColors[i] : HUD.barOff;
    });

    this.crosshair.visible = showCrosshair;
    this.root.updateWorld(null);
  }

  draw(gl: WebGL2RenderingContext, ff: FixedFunction): void {
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    ff.disable(LIGHTING);
    ff.setProjectionMatrix(this.projection);
    ff.setViewMatrix(IDENTITY4);

    this.root.draw(gl, ff, false);

    ff.setTextureMatrix(IDENTITY3);
    ff.setColor(WHITE);
    ff.disable(TEXTURE_2D);
    ff.enable(LIGHTING);

    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
  }
}
