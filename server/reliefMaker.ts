import type { ReliefImages } from '../src/core/online/protocol.ts';
import type { WorldMap } from '../src/core/world/worldMap.ts';
import { reliefDigest, reliefSteps } from '../src/core/world/worldRelief.ts';
import { pngDataUrl } from './pngImage.ts';

interface ReliefMaker {
  imagesFor(world: WorldMap): Promise<ReliefImages>;
}

export function reliefMaker(): ReliefMaker {
  let made: ReliefImages | null = null;
  let making: { readonly digest: string; readonly images: Promise<ReliefImages> } | null = null;
  const make = (world: WorldMap) =>
    new Promise<ReliefImages>((resolve, reject) => {
      const steps = reliefSteps(world);
      const next = () => {
        try {
          const step = steps.next();
          if (!step.done) {
            setImmediate(next);
            return;
          }
          const relief = step.value;
          resolve({
            digest: relief.digest,
            width: relief.width,
            height: relief.height,
            under: pngDataUrl(relief.width, relief.height, relief.under),
            surface: pngDataUrl(relief.surfaceWidth, relief.surfaceHeight, relief.surface),
            top: pngDataUrl(relief.width, relief.height, relief.top),
            shores: relief.shores,
          });
        } catch (error) {
          reject(error);
        }
      };
      setImmediate(next);
    });
  return {
    imagesFor(world) {
      const digest = reliefDigest(world);
      if (made?.digest === digest) {
        return Promise.resolve(made);
      }
      if (making?.digest !== digest) {
        const images = make(world).then((done) => {
          made = done;
          return done;
        });
        making = { digest, images };
      }
      return making.images;
    },
  };
}
