import { ASSET_MANIFEST } from '../data/assetManifest';

class PixelAssetCache {
  private images = new Map<string, HTMLImageElement>();
  private loading = new Set<string>();
  private failed = new Set<string>();
  private preload?: Promise<void>;
  public readyCount = 0;
  public totalCount = 0;

  public get(src: string): HTMLImageElement | null {
    if (!src) return null;
    const cached = this.images.get(src);
    if (cached && cached.complete && cached.naturalWidth > 0) {
      return cached;
    }
    if (!cached && !this.failed.has(src) && !this.loading.has(src)) {
      this.loadOne(src);
    }
    return null;
  }

  private loadOne(src: string): Promise<void> {
    if (this.images.has(src) || this.loading.has(src)) return Promise.resolve();
    this.loading.add(src);
    this.totalCount++;
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        this.images.set(src, img);
        this.loading.delete(src);
        this.readyCount++;
        resolve();
      };
      img.onerror = () => {
        this.failed.add(src);
        this.loading.delete(src);
        this.readyCount++;
        resolve();
      };
      img.src = src;
    });
  }

  public async preloadCore(): Promise<void> {
    if (this.preload) return this.preload;
    const urls = new Set<string>(['/assets/embers/effects.png','/assets/embers/grove.png']);
    Object.values(ASSET_MANIFEST.heroes).forEach((h) => urls.add(h.sheet));
    Object.values(ASSET_MANIFEST.animMonsters).forEach((m) => urls.add(m.sheet));
    Object.values(ASSET_MANIFEST.staticMonsters).forEach((u) => urls.add(u));
    urls.add(ASSET_MANIFEST.props.torch.sheet);
    urls.add(ASSET_MANIFEST.props.treasurechest.sheet);
    urls.add(ASSET_MANIFEST.props.vase.sheet);
    urls.add(ASSET_MANIFEST.props.crate.img);
    urls.add(ASSET_MANIFEST.props.cauldron.img);
    ASSET_MANIFEST.altars.forEach((u) => urls.add(u));
    ASSET_MANIFEST.portals.forEach((u) => urls.add(u));
    ASSET_MANIFEST.props.shops.forEach((u) => urls.add(u));
    ASSET_MANIFEST.props.traps.forEach((u) => urls.add(u));

    Object.values(ASSET_MANIFEST.biomes).forEach((b) => {
      b.floors.forEach((u) => urls.add(u));
      b.walls.forEach((u) => urls.add(u));
      b.decals.forEach((u) => urls.add(u));
    });

    Object.values(ASSET_MANIFEST.skills).forEach((u) => urls.add(u));
    Object.values(ASSET_MANIFEST.items).forEach((arr) => arr.forEach((u) => urls.add(u)));

    this.preload = Promise.all(Array.from(urls).map(u => this.loadOne(u))).then(() => undefined);
    return this.preload;
  }
}

export const assetCache = new PixelAssetCache();
