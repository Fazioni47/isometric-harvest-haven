import { describe, expect, it } from "vitest";
import { animalSample, isMusicOn, setMusicOn, sfx, startSoundtrack } from "@/game/audio";
import { existsSync } from "node:fs";
import { join } from "node:path";

describe("sons do Sítio", () => {
  it("cada bicho acha a sua gravação", () => {
    expect(animalSample("galinha")).toBe("galinha");
    expect(animalSample("galinheiro")).toBe("galinha");
    expect(animalSample("pato")).toBe("pato");
    expect(animalSample("vaca_leiteira")).toBe("vaca");
    expect(animalSample("cabra")).toBe("ovelha");
    expect(animalSample("potrinho")).toBe("cavalo");
    expect(animalSample("colmeia")).toBe("abelhas");
    expect(animalSample("corvo")).toBe("corvo");
    expect(animalSample("coelho")).toBeNull();
  });

  it("tocar sem placa de som não quebra o jogo", () => {
    expect(() => {
      sfx.click();
      sfx.open();
      sfx.harvest(3);
      sfx.animal("vaca");
      sfx.levelUp();
    }).not.toThrow();
  });

  it("a música começa ligada e o botão fica guardado", () => {
    expect(isMusicOn()).toBe(true);
    const stop = startSoundtrack();
    setMusicOn(false);
    expect(isMusicOn()).toBe(false);
    expect(localStorage.getItem("sitio-musica")).toBe("0");
    setMusicOn(true);
    stop();
  });

  it("os arquivos de som estão na pasta pública", () => {
    const dir = join(process.cwd(), "public/sitio-arte/sons");
    const files = ["musica-1", "musica-2", "ambiente-1", "clique-1", "moeda-1", "corvo-1"];
    const viola = ["viola-nivel", "viola-missao", "viola-dourada", "viola-toada"];
    const ponteios = ["viola-ponteio-1", "viola-ponteio-2", "viola-ponteio-3"];
    for (const f of [...files, ...viola, ...ponteios]) {
      expect(existsSync(join(dir, `${f}.mp3`))).toBe(true);
    }
  });
});
