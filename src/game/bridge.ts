/**
 * Tiny typed event bus between the React UI and the Phaser scene.
 * React -> Phaser commands only. Phaser -> React communication goes through the game store.
 */
interface Commands {
  'use-healing': undefined
  'use-stamina': undefined
}

type Handler<K extends keyof Commands> = (payload: Commands[K]) => void

const handlers = new Map<keyof Commands, Set<(payload: never) => void>>()

export const gameBridge = {
  on<K extends keyof Commands>(event: K, handler: Handler<K>) {
    const set = handlers.get(event) ?? new Set<(payload: never) => void>()
    set.add(handler)
    handlers.set(event, set)
    return () => {
      set.delete(handler)
    }
  },
  emit<K extends keyof Commands>(event: K, payload: Commands[K]) {
    handlers.get(event)?.forEach((h) => (h as Handler<K>)(payload))
  },
}
