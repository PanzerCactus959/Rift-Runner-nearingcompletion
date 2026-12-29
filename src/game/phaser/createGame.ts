import * as Phaser from 'phaser'
import { RiftScene, type RiftSceneData } from './RiftScene'

/** Mounts the Rift scene into `parent`. Call `game.destroy(true)` on unmount. */
export function createGame(parent: HTMLElement, data: RiftSceneData): Phaser.Game {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#070a12',
    pixelArt: true,
    antialias: false,
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: parent.clientWidth || 960,
      height: parent.clientHeight || 560,
    },
    physics: { default: 'arcade', arcade: { debug: false } },
    input: { keyboard: true, mouse: true },
    scene: [],
  })
  game.scene.add('RiftScene', RiftScene, true, data)
  return game
}
