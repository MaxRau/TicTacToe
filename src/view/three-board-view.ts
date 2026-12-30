import {
  AmbientLight,
  BackSide,
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  PerspectiveCamera,
  Quaternion,
  Raycaster,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { type BoardSpec, geometryOf, toCoordinates } from "../game/board.ts";
import type { GameState, Player } from "../game/game.ts";
import { type BoardView, GraphicsUnavailable } from "./board-view.ts";
import { Gestures } from "./gestures.ts";

const COLORS = { first: 0xffa51f, second: 0x4cc3ff, cell: 0x8fa9bd, hover: 0xffffff } as const;
const FIELD_OF_VIEW = 35;
const MIN_ZOOM = 0.6;
const MAX_ZOOM = 2.5;
const RADIANS_PER_PIXEL = 0.008;
const FADED = 0.12;
const UP = new Vector3(0, 1, 0);
const RIGHT = new Vector3(1, 0, 0);

/** Draws the board with WebGL. Draws a frame only when something has changed. */
export class ThreeBoardView implements BoardView {
  private readonly container: HTMLElement;
  private readonly spec: BoardSpec;
  private readonly isCube: boolean;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 200);
  /** Holds everything that turns with the board. */
  private readonly board = new Group();
  private readonly extras = new Group();
  private readonly cells: Mesh[] = [];
  private readonly stones = new Map<number, { shape: Object3D; player: Player }>();
  private readonly gestures: Gestures;
  private readonly resizeObserver: ResizeObserver;
  private readonly disposables = new Set<{ dispose(): void }>();
  private readonly cellMaterials: Record<"normal" | "faded" | "hover", Material>;
  private readonly stoneMaterials: Record<Player, { solid: Material; faded: Material }>;

  private state: GameState | null = null;
  private isInteractive = false;
  private layer: number | null = null;
  private hovered: number | null = null;
  private highlighted: number | null = null;
  private zoom = 1;
  private frame = 0;

  constructor(container: HTMLElement, spec: BoardSpec, onSelect: (cell: number) => void) {
    this.container = container;
    this.spec = spec;
    this.isCube = spec.dimensions === 3;
    try {
      this.renderer = new WebGLRenderer({ antialias: true, alpha: true });
    } catch (error) {
      throw new GraphicsUnavailable("WebGL is not available", { cause: error });
    }
    const canvas = this.renderer.domElement;
    // The cell grid offers the same information to assistive technology.
    canvas.setAttribute("aria-hidden", "true");
    container.append(canvas);

    this.cellMaterials = {
      normal: this.cellMaterial(COLORS.cell, this.isCube ? 0.2 : 0.28),
      faded: this.cellMaterial(COLORS.cell, 0.035),
      hover: this.cellMaterial(COLORS.hover, 0.65),
    };
    this.stoneMaterials = {
      0: this.stoneMaterial({ color: COLORS.first }),
      1: this.isCube
        ? this.stoneMaterial({ map: this.track(bandedTexture()) })
        : this.stoneMaterial({ color: COLORS.second }),
    };

    this.addLights();
    this.addCells();
    this.board.add(this.extras);
    this.scene.add(this.board);
    this.resetView();

    this.gestures = new Gestures(canvas, {
      onClick: (x, y) => {
        const cell = this.cellAt(x, y);
        if (cell !== null) onSelect(cell);
      },
      onHover: (point) => this.setHovered(point && this.cellAt(point.x, point.y)),
      onDrag: (dx, dy) => this.rotate(dx, dy),
      onZoom: (factor) => {
        if (this.isCube) this.setZoom(this.zoom * factor);
      },
    });
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
  }

  update(state: GameState, isInteractive: boolean): void {
    this.state = state;
    this.isInteractive = isInteractive;
    state.cells.forEach((player, cell) => {
      if (player !== null && !this.stones.has(cell)) this.addStone(cell, player);
    });
    if (this.hovered !== null && !this.canPick(this.hovered)) this.hovered = null;
    this.refresh();
  }

  isolateLayer(layer: number | null): void {
    this.layer = layer;
    this.hovered = null;
    this.refresh();
  }

  highlight(cell: number | null): void {
    this.highlighted = cell;
    this.refresh();
  }

  resetView(): void {
    this.board.quaternion.identity();
    if (this.isCube) {
      this.board.quaternion
        .setFromAxisAngle(RIGHT, 0.6)
        .multiply(new Quaternion().setFromAxisAngle(UP, -0.5));
    }
    this.setZoom(1);
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.gestures.dispose();
    this.resizeObserver.disconnect();
    for (const item of this.disposables) item.dispose();
    this.renderer.dispose();
    // Browsers allow only a few contexts, so give this one back at once.
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }

  private track<T extends { dispose(): void }>(item: T): T {
    this.disposables.add(item);
    return item;
  }

  private cellMaterial(color: number, opacity: number): Material {
    return this.track(
      new MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false }),
    );
  }

  private stoneMaterial(look: { color?: number; map?: CanvasTexture }) {
    const shared = { ...look, roughness: 0.35, metalness: 0.05 };
    return {
      solid: this.track(new MeshStandardMaterial(shared)),
      faded: this.track(
        new MeshStandardMaterial({
          ...shared,
          transparent: true,
          opacity: FADED,
          depthWrite: false,
        }),
      ),
    };
  }

  private addLights(): void {
    const key = new DirectionalLight(0xffffff, 2.6);
    key.position.set(3, 5, 6);
    const fill = new DirectionalLight(0xffffff, 0.8);
    fill.position.set(-4, -2, 3);
    this.scene.add(new AmbientLight(0xffffff, 1.1), key, fill);
  }

  private addCells(): void {
    const shape = this.track(
      this.isCube ? new BoxGeometry(0.52, 0.52, 0.52) : new BoxGeometry(0.92, 0.92, 0.06),
    );
    for (let cell = 0; cell < geometryOf(this.spec).cellCount; cell++) {
      const mesh = new Mesh(shape, this.cellMaterials.normal);
      mesh.position.copy(this.positionOf(cell));
      mesh.userData.cell = cell;
      this.cells.push(mesh);
      this.board.add(mesh);
    }
  }

  /** Layers of a cube are stacked from top to bottom, with row 1 at the back. */
  private positionOf(cell: number): Vector3 {
    const { column, row, layer } = toCoordinates(this.spec, cell);
    const middle = (this.spec.size - 1) / 2;
    return this.isCube
      ? new Vector3(column - middle, middle - layer, row - middle)
      : new Vector3(column - middle, middle - row, 0);
  }

  private addStone(cell: number, player: Player): void {
    const stone = this.isCube ? this.sphere(0.34) : this.flatMark(player);
    stone.position.copy(this.positionOf(cell));
    if (!this.isCube) stone.position.z = 0.12;
    this.stones.set(cell, { shape: stone, player });
    this.board.add(stone);
  }

  private sphere(radius: number): Mesh {
    return new Mesh(this.track(new SphereGeometry(radius, 32, 24)));
  }

  /** A cross for the first player and a ring for the second. */
  private flatMark(player: Player): Object3D {
    if (player === 1) return new Mesh(this.track(new TorusGeometry(0.25, 0.075, 16, 48)));
    const cross = new Group();
    const bar: BufferGeometry = this.track(new BoxGeometry(0.78, 0.15, 0.14));
    for (const angle of [Math.PI / 4, -Math.PI / 4]) {
      const mesh = new Mesh(bar);
      mesh.rotation.z = angle;
      cross.add(mesh);
    }
    return cross;
  }

  /** Brings materials and markers in line with the current state. */
  private refresh(): void {
    this.cells.forEach((mesh, cell) => {
      const isPointedOut = cell === this.hovered || cell === this.highlighted;
      mesh.material = isPointedOut
        ? this.cellMaterials.hover
        : this.isInLayer(cell)
          ? this.cellMaterials.normal
          : this.cellMaterials.faded;
      // A stone on a cube hides its cell, unless a keyboard player is on it.
      mesh.visible = !this.isCube || !this.stones.has(cell) || isPointedOut;
    });

    const winners = new Set(this.winningLines().flat());
    for (const [cell, { shape, player }] of this.stones) {
      const { solid, faded } = this.stoneMaterials[player];
      const material = this.isInLayer(cell) || winners.has(cell) ? solid : faded;
      shape.traverse((part) => {
        if (part instanceof Mesh) part.material = material;
      });
      shape.scale.setScalar(winners.has(cell) ? 1.2 : 1);
    }

    this.drawExtras();
    this.renderer.domElement.style.cursor = this.hovered === null ? "" : "pointer";
    this.requestFrame();
  }

  private winningLines(): readonly (readonly number[])[] {
    return this.state?.result.kind === "win" ? this.state.result.lines : [];
  }

  /** Draws the marker on the latest stone and a rod through every winning line. */
  private drawExtras(): void {
    for (const part of [...this.extras.children] as Mesh<BufferGeometry, Material>[]) {
      part.geometry.dispose();
      part.material.dispose();
      this.extras.remove(part);
    }
    const last = this.state?.moves.at(-1);
    if (last !== undefined) {
      const marker = this.isCube
        ? new Mesh(
            new SphereGeometry(0.4, 32, 24),
            // Seen from inside, a larger sphere looks like an outline.
            new MeshBasicMaterial({
              color: 0xffffff,
              side: BackSide,
              transparent: true,
              opacity: this.isInLayer(last) ? 1 : FADED,
              depthWrite: false,
            }),
          )
        : new Mesh(
            new TorusGeometry(0.62, 0.025, 4, 4),
            new MeshBasicMaterial({ color: 0xffffff }),
          );
      marker.position.copy(this.positionOf(last));
      if (!this.isCube) {
        marker.rotation.z = Math.PI / 4;
        marker.position.z = 0.06;
      }
      this.extras.add(marker);
    }
    for (const line of this.winningLines()) {
      const from = this.positionOf(line[0]);
      const to = this.positionOf(line[line.length - 1]);
      const direction = to.clone().sub(from);
      const rod = new Mesh(
        new CylinderGeometry(0.06, 0.06, direction.length() + 0.9, 12),
        new MeshBasicMaterial({ color: 0xffffff }),
      );
      rod.position.copy(from).add(to).multiplyScalar(0.5);
      if (!this.isCube) rod.position.z = 0.26;
      rod.quaternion.setFromUnitVectors(UP, direction.normalize());
      this.extras.add(rod);
    }
  }

  private isInLayer(cell: number): boolean {
    return this.layer === null || toCoordinates(this.spec, cell).layer === this.layer;
  }

  private canPick(cell: number): boolean {
    return this.isInteractive && this.isInLayer(cell) && this.state?.cells[cell] === null;
  }

  private cellAt(clientX: number, clientY: number): number | null {
    const box = this.renderer.domElement.getBoundingClientRect();
    const point = new Vector2(
      ((clientX - box.left) / box.width) * 2 - 1,
      1 - ((clientY - box.top) / box.height) * 2,
    );
    const ray = new Raycaster();
    this.board.updateMatrixWorld();
    ray.setFromCamera(point, this.camera);
    // Occupied cells take part, so that a click on a stone does not pass through it.
    const targets = this.cells.filter((_, cell) => this.isInLayer(cell));
    const cell: number | undefined = ray.intersectObjects(targets, false)[0]?.object.userData.cell;
    return cell !== undefined && this.canPick(cell) ? cell : null;
  }

  private setHovered(cell: number | null): void {
    if (cell === this.hovered) return;
    this.hovered = cell;
    this.refresh();
  }

  private rotate(dx: number, dy: number): void {
    if (!this.isCube) return;
    const turn = new Quaternion()
      .setFromAxisAngle(UP, dx * RADIANS_PER_PIXEL)
      .multiply(new Quaternion().setFromAxisAngle(RIGHT, dy * RADIANS_PER_PIXEL));
    this.board.quaternion.premultiply(turn).normalize();
    this.requestFrame();
  }

  private setZoom(zoom: number): void {
    this.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
    this.placeCamera();
  }

  private placeCamera(): void {
    const { size } = this.spec;
    // A cube must fit at any angle, so allow for its corner-to-corner length.
    const radius = this.isCube ? ((size - 1) / 2) * Math.sqrt(3) + 0.4 : size / 2 + 0.1;
    const halfAngle = ((FIELD_OF_VIEW / 2) * Math.PI) / 180;
    const narrowest = Math.min(1, this.camera.aspect);
    const distance = this.isCube
      ? radius / Math.sin(Math.atan(Math.tan(halfAngle) * narrowest))
      : radius / (Math.tan(halfAngle) * narrowest);
    this.camera.position.set(0, 0, distance / this.zoom);
    this.requestFrame();
  }

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.container;
    if (width === 0 || height === 0) return;
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.placeCamera();
  }

  private requestFrame(): void {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => this.renderer.render(this.scene, this.camera));
  }
}

/** Blue with dark bands, so the stones differ by more than colour. */
function bandedTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const context = canvas.getContext("2d") as CanvasRenderingContext2D;
  context.fillStyle = `#${COLORS.second.toString(16).padStart(6, "0")}`;
  context.fillRect(0, 0, 256, 128);
  context.fillStyle = "#06283d";
  for (const y of [30, 58, 86]) context.fillRect(0, y, 256, 12);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
