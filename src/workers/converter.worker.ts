import {
  krutiDevToUnicode,
  unicodeToKrutiDevDetailed,
  type LegacySegment,
} from '../utils/converter';

export interface ConvertWorkerRequest {
  id: number;
  direction: 'toUnicode' | 'toKrutiDev';
  text: string;
}

export interface ConvertWorkerResponse {
  id: number;
  direction: 'toUnicode' | 'toKrutiDev';
  result: string;
  segments?: readonly LegacySegment[];
}

self.onmessage = (event: MessageEvent<ConvertWorkerRequest>) => {
  const { id, direction, text } = event.data;

  if (direction === 'toUnicode') {
    const response: ConvertWorkerResponse = {
      id,
      direction,
      result: krutiDevToUnicode(text),
    };
    self.postMessage(response);
    return;
  }

  const detailed = unicodeToKrutiDevDetailed(text);
  const response: ConvertWorkerResponse = {
    id,
    direction,
    result: detailed.text,
    segments: detailed.segments,
  };
  self.postMessage(response);
};
