export type CopyActionId = 'copy-links' | 'copy-plain-text';

export interface CopyResult {
  ok: boolean;
  text?: string;
  message: string;
}

export interface CopyAction {
  id: CopyActionId;
  title: string;
  execute(selection: Selection, baseURI: string): CopyResult;
}
