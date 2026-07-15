/**
 * Parses a message text to extract fanart metadata.
 * 
 * @param {string} text
 * @returns {{ author_name: string|null, instagram: string|null, twitter_x: string|null }}
 */
export function parseMetadata(text) {
  const result = {
    author_name: null,
    instagram: null,
    twitter_x: null
  };

  if (!text || typeof text !== 'string') {
    return result;
  }

  const trimmedText = text.trim();
  if (!trimmedText) {
    return result;
  }

  // Regex patterns to capture values up to a comma, a new line, or another label
  const authorRegex = /(?:Autor|Artista|Por|Name)\s*:\s*(.*?)(?=\s*(?:,|\b(?:IG|Instagram|Insta|X|Twitter|Autor|Artista|Por|Name)\b\s*:|\r?\n|$))/i;
  const instagramRegex = /(?:IG|Instagram|Insta)\s*:\s*(.*?)(?=\s*(?:,|\b(?:X|Twitter|Autor|Artista|Por|Name|IG|Instagram|Insta)\b\s*:|\r?\n|$))/i;
  const twitterRegex = /(?:X|Twitter)\s*:\s*(.*?)(?=\s*(?:,|\b(?:IG|Instagram|Insta|Autor|Artista|Por|Name|X|Twitter)\b\s*:|\r?\n|$))/i;

  // 1. Parse using explicit labels
  const authorMatch = trimmedText.match(authorRegex);
  if (authorMatch) {
    result.author_name = authorMatch[1].trim();
  }

  const instagramMatch = trimmedText.match(instagramRegex);
  if (instagramMatch) {
    result.instagram = instagramMatch[1].trim();
  }

  const twitterMatch = trimmedText.match(twitterRegex);
  if (twitterMatch) {
    result.twitter_x = twitterMatch[1].trim();
  }

  // 2. Parse handles if labels are not present or didn't capture them
  // We extract all @handles in the text
  const handleRegex = /@[\w\.\-]+/g;
  const handles = trimmedText.match(handleRegex) || [];

  // If instagram is not set, use the first handle as fallback
  if (!result.instagram && handles.length > 0) {
    result.instagram = handles[0];
  }

  // If twitter_x is not set, use the second handle as fallback (if it's different from the first one)
  if (!result.twitter_x) {
    if (result.instagram && handles.length > 1 && result.instagram === handles[0]) {
      result.twitter_x = handles[1];
    } else if (!result.instagram && handles.length > 1) {
      result.twitter_x = handles[1];
    } else if (result.instagram && handles.length > 0 && result.instagram !== handles[0]) {
      // Instagram was set via label (e.g. IG: @my_ig), and there is another @ handle in the text
      const otherHandles = handles.filter(h => h !== result.instagram);
      if (otherHandles.length > 0) {
        result.twitter_x = otherHandles[0];
      }
    }
  }

  // 3. Fallback for author_name
  // "si la primera línea no es una URL ni un `@`, tómala como el nombre del autor por defecto."
  if (!result.author_name) {
    const lines = trimmedText.split(/\r?\n/);
    if (lines.length > 0) {
      const firstLine = lines[0].trim();
      const isUrl = /^(https?:\/\/[^\s]+)/i.test(firstLine);
      const hasAt = firstLine.includes('@');
      const hasLabel = /(?:Autor|Artista|Por|Name|IG|Instagram|Insta|X|Twitter)\s*:/i.test(firstLine);

      if (firstLine && !isUrl && !hasAt && !hasLabel) {
        result.author_name = firstLine;
      }
    }
  }

  // Final cleanup: convert empty strings to null
  if (result.author_name === '') result.author_name = null;
  if (result.instagram === '') result.instagram = null;
  if (result.twitter_x === '') result.twitter_x = null;

  return result;
}
