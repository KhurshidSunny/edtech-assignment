import * as Y from "yjs";

import { RESTORE_ORIGIN } from "@/lib/sync/constants";

const COLLABORATION_FRAGMENT = "default";

export function createSyncUpdateForSnapshot(ydoc: Y.Doc, snapshot: Uint8Array): Uint8Array {
  const restoredDoc = new Y.Doc();
  Y.applyUpdate(restoredDoc, snapshot);

  const stateVector = Y.encodeStateVector(ydoc);
  const update = Y.encodeStateAsUpdate(restoredDoc, stateVector);

  restoredDoc.destroy();
  return update;
}

export function applySnapshotToDocument(ydoc: Y.Doc, snapshot: Uint8Array): void {
  const restoredDoc = new Y.Doc();
  Y.applyUpdate(restoredDoc, snapshot);

  const targetFragment = ydoc.getXmlFragment(COLLABORATION_FRAGMENT);
  const sourceFragment = restoredDoc.getXmlFragment(COLLABORATION_FRAGMENT);

  ydoc.transact(() => {
    if (targetFragment.length > 0) {
      targetFragment.delete(0, targetFragment.length);
    }

    if (sourceFragment.length === 0) {
      return;
    }

    const nodes = [];

    for (let index = 0; index < sourceFragment.length; index += 1) {
      nodes.push(sourceFragment.get(index).clone());
    }

    targetFragment.insert(0, nodes);
  }, RESTORE_ORIGIN);

  restoredDoc.destroy();
}
